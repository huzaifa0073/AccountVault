import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import test from 'node:test';
import { createSessionCookie } from '../functions/_shared/auth.js';
import {
  parseByteRange,
  resetSupportTablesCache,
  safeFileName,
  sniffAttachment,
  SUPPORT_CHUNK_BYTES
} from '../functions/_shared/support.js';
import { onRequestPost as adminPost } from '../functions/api/admin.js';
import { onRequestGet as fileGet } from '../functions/api/support/file.js';
import { onRequestPost as supportPost } from '../functions/api/support/index.js';
import { onRequestPost as uploadPost } from '../functions/api/support/upload.js';
import { buildSupportDraft, isSupportIntent } from '../src/lib/redesign/chat/support-draft.js';
import { awaitingSupportReply } from '../src/lib/support-shared.js';

class D1TestDatabase {
  constructor() {
    this.database = new DatabaseSync(':memory:');
  }

  prepare(sql) {
    const database = this.database;
    let values = [];
    return {
      bind(...nextValues) {
        values = nextValues;
        return this;
      },
      async first() {
        return database.prepare(sql).get(...values) || null;
      },
      async all() {
        return { results: database.prepare(sql).all(...values) };
      },
      async run() {
        const result = database.prepare(sql).run(...values);
        return { meta: { changes: Number(result.changes || 0) } };
      }
    };
  }

  async batch(statements) {
    this.database.exec('BEGIN');
    try {
      const results = [];
      for (const statement of statements) results.push(await statement.run());
      this.database.exec('COMMIT');
      return results;
    } catch (error) {
      this.database.exec('ROLLBACK');
      throw error;
    }
  }
}

const HASH_A = 'a'.repeat(64);
const HASH_B = 'b'.repeat(64);
const PNG = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 1, 2, 3, 4]);

function setup() {
  resetSupportTablesCache();
  const DB = new D1TestDatabase();
  DB.database.exec(`CREATE TABLE vault_users (username TEXT PRIMARY KEY, auth_hash TEXT NOT NULL, vault_json TEXT NOT NULL DEFAULT '{}', created_at TEXT NOT NULL DEFAULT '', updated_at TEXT NOT NULL DEFAULT '')`);
  DB.database.exec(`INSERT INTO vault_users (username, auth_hash) VALUES ('alice', '${HASH_A}'), ('bob', '${HASH_B}')`);
  return { DB, SESSION_SECRET: 'test-secret', ADMIN_EMAILS: 'admin@example.com' };
}

const alice = { username: 'alice', authHash: HASH_A };
const bob = { username: 'bob', authHash: HASH_B };

async function call(env, payload, creds = alice) {
  const response = await supportPost({
    env,
    request: new Request('https://loginscout.com/api/support', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ ...creds, ...payload })
    })
  });
  return { status: response.status, data: await response.json() };
}

async function upload(env, bytes, name, creds = alice) {
  const response = await uploadPost({
    env,
    request: new Request('https://loginscout.com/api/support/upload', {
      method: 'POST',
      headers: {
        'content-type': 'application/octet-stream',
        'x-file-name': encodeURIComponent(name),
        'x-support-user': creds.username,
        'x-support-auth': creds.authHash
      },
      body: bytes
    })
  });
  return { status: response.status, data: await response.json() };
}

async function adminCall(env, payload, email = 'admin@example.com') {
  const cookie = await createSessionCookie(email, env.SESSION_SECRET);
  const response = await adminPost({
    env,
    request: new Request('https://loginscout.com/api/admin', {
      method: 'POST',
      headers: { 'content-type': 'application/json', cookie: `av_session=${encodeURIComponent(cookie)}` },
      body: JSON.stringify(payload)
    })
  });
  return { status: response.status, data: await response.json() };
}

test('sniffs attachments by content, not by name', () => {
  assert.equal(sniffAttachment(PNG, 'x.png').mime, 'image/png');
  assert.equal(sniffAttachment(new Uint8Array([0xff, 0xd8, 0xff, 0xe0]), 'a.jpg').kind, 'image');
  const mp4 = new Uint8Array([0, 0, 0, 0x18, ...Buffer.from('ftypisom')]);
  assert.equal(sniffAttachment(mp4, 'clip.mp4').mime, 'video/mp4');
  assert.equal(sniffAttachment(new Uint8Array([0x1a, 0x45, 0xdf, 0xa3, 1]), 'c.webm').mime, 'video/webm');
  assert.equal(sniffAttachment(new TextEncoder().encode('<html><script>alert(1)</script>'), 'evil.png'), null);
  assert.equal(sniffAttachment(new TextEncoder().encode('<svg onload=alert(1)>'), 'x.svg'), null);
  assert.equal(sniffAttachment(new TextEncoder().encode('error at line 4'), 'app.log').mime, 'text/plain');
  assert.equal(sniffAttachment(new Uint8Array([1, 0, 2]), 'bin.log'), null);
  assert.equal(safeFileName('../../etc/pass wd.exe', 'png'), 'pass wd.png');
  assert.equal(safeFileName('<script>.jpg', 'jpg'), 'script.jpg');
});

test('parses byte ranges and caps them', () => {
  assert.deepEqual(parseByteRange('bytes=0-9', 100), { start: 0, end: 9 });
  assert.deepEqual(parseByteRange('bytes=-10', 100), { start: 90, end: 99 });
  assert.deepEqual(parseByteRange('bytes=200-', 100), { invalid: true });
  assert.equal(parseByteRange('bytes=0-', 50 * 1024 * 1024).end, 4 * 1024 * 1024 - 1);
});

test('users create tickets with attachments and cannot see each other', async () => {
  const env = setup();
  assert.equal((await call(env, { action: 'list' }, { username: 'alice', authHash: HASH_B })).status, 401);

  const uploaded = await upload(env, PNG, 'screen.png');
  assert.equal(uploaded.status, 200);
  const attachmentId = uploaded.data.attachment.id;

  const rejected = await upload(env, new TextEncoder().encode('<html>'), 'fake.png');
  assert.equal(rejected.status, 415);

  // Bob cannot claim Alice's upload.
  const stolen = await call(env, { action: 'create', category: 'bug', subject: 'Help', description: 'Using another file', attachmentIds: [attachmentId] }, bob);
  assert.equal(stolen.status, 400);

  const created = await call(env, {
    action: 'create',
    category: 'bug',
    subject: 'Burner Number not receiving SMS',
    description: 'No SMS arrives after 5 minutes.',
    attachmentIds: [attachmentId]
  });
  assert.equal(created.status, 200);
  const ticket = created.data.ticket;
  assert.equal(ticket.id, 1001);
  assert.equal(ticket.status, 'open');
  assert.equal(ticket.messages[0].attachments[0].kind, 'image');
  assert.match(ticket.messages[0].attachments[0].url, /^\/api\/support\/file\?id=[a-f0-9]{32}&exp=\d+&sig=/);
  assert.equal(ticket.userId, undefined);

  const second = await call(env, { action: 'create', category: 'billing', subject: 'Billing question', description: 'Was I charged twice?' });
  assert.equal(second.data.ticket.id, 1002);

  assert.equal((await call(env, { action: 'get', ticketId: 1001 }, bob)).status, 404);
  assert.equal((await call(env, { action: 'reply', ticketId: 1001, body: 'hi' }, bob)).status, 404);
  assert.equal((await call(env, { action: 'list' }, bob)).data.tickets.length, 0);
  assert.equal((await call(env, { action: 'list' })).data.tickets.length, 2);

  // Signed file URL serves the bytes; a tampered one does not.
  const url = new URL(ticket.messages[0].attachments[0].url, 'https://loginscout.com');
  const file = await fileGet({ env, request: new Request(url) });
  assert.equal(file.status, 200);
  assert.equal(file.headers.get('content-type'), 'image/png');
  assert.equal(file.headers.get('x-content-type-options'), 'nosniff');
  assert.deepEqual(new Uint8Array(await file.arrayBuffer()), PNG);
  const ranged = await fileGet({ env, request: new Request(url, { headers: { range: 'bytes=2-5' } }) });
  assert.equal(ranged.status, 206);
  assert.deepEqual([...new Uint8Array(await ranged.arrayBuffer())], [0x4e, 0x47, 0x0d, 0x0a]);
  url.searchParams.set('sig', 'x'.repeat(43));
  assert.equal((await fileGet({ env, request: new Request(url) })).status, 404);
});

test('multi-chunk uploads stream back intact', async () => {
  const env = setup();
  const big = new Uint8Array(SUPPORT_CHUNK_BYTES * 2 + 123);
  big.set([0, 0, 0, 0x18, ...Buffer.from('ftypisom')]);
  for (let i = 12; i < big.length; i += 1) big[i] = i % 251;
  const uploaded = await upload(env, big, 'clip.mp4');
  assert.equal(uploaded.data.attachment.kind, 'video');
  const created = await call(env, { action: 'create', category: 'bug', subject: 'Video', description: 'See clip attached', attachmentIds: [uploaded.data.attachment.id] });
  const url = new URL(created.data.ticket.messages[0].attachments[0].url, 'https://loginscout.com');
  const whole = new Uint8Array(await (await fileGet({ env, request: new Request(url) })).arrayBuffer());
  assert.equal(whole.length, big.length);
  assert.deepEqual(whole.subarray(-50), big.subarray(-50));
  const start = SUPPORT_CHUNK_BYTES - 3;
  const part = await fileGet({ env, request: new Request(url, { headers: { range: `bytes=${start}-${start + 5}` } }) });
  assert.deepEqual(new Uint8Array(await part.arrayBuffer()), big.subarray(start, start + 6));
});

test('admin replies, status changes, and unread counters', async () => {
  const env = setup();
  const created = await call(env, { action: 'create', category: 'account', subject: 'Cannot sign in', description: 'Google sign-in loops.' });
  const id = created.data.ticket.id;

  assert.equal((await adminCall(env, { action: 'supportTickets' }, 'someone@example.com')).status, 403);

  const listing = await adminCall(env, { action: 'supportTickets' });
  assert.equal(listing.data.unreadCount, 1);
  assert.equal(listing.data.tickets[0].userId, 'alice');

  const opened = await adminCall(env, { action: 'supportTicket', ticketId: id });
  assert.equal(opened.data.ticket.messages.length, 1);
  assert.equal((await adminCall(env, { action: 'supportUnread' })).data.unreadCount, 0);

  const replied = await adminCall(env, { action: 'supportReply', ticketId: id, body: 'Try clearing cookies.' });
  assert.equal(replied.data.ticket.status, 'waiting_customer');

  const unread = await call(env, { action: 'unread' });
  assert.deepEqual(unread.data, { ok: true, unreadCount: 1, latestTicketId: id });

  const userView = await call(env, { action: 'get', ticketId: id });
  assert.equal(userView.data.ticket.messages[1].author, 'LoginScout Support');
  assert.equal((await call(env, { action: 'unread' })).data.unreadCount, 0);

  const userReply = await call(env, { action: 'reply', ticketId: id, body: 'Still broken.' });
  assert.equal(userReply.data.ticket.status, 'open');
  assert.equal((await adminCall(env, { action: 'supportUnread' })).data.unreadCount, 1);

  const resolved = await adminCall(env, { action: 'supportStatus', ticketId: id, status: 'resolved' });
  assert.equal(resolved.data.ticket.status, 'resolved');
  assert.equal(resolved.data.ticket.messages.at(-1).role, 'system');

  await adminCall(env, { action: 'supportStatus', ticketId: id, status: 'closed' });
  const closedReply = await call(env, { action: 'reply', ticketId: id, body: 'One more thing' });
  assert.equal(closedReply.status, 409);
});

test('customers see the reply-time notice only while support owes them a reply', async () => {
  const env = setup();
  const view = async (id) => (await call(env, { action: 'get', ticketId: id })).data.ticket;
  const created = await call(env, { action: 'create', category: 'billing', subject: 'Refund', description: 'I forgot to cancel my trial.' });
  const id = created.data.ticket.id;
  assert.equal(awaitingSupportReply(created.data.ticket), true);

  await adminCall(env, { action: 'supportReply', ticketId: id, body: 'Refund issued.' });
  assert.equal(awaitingSupportReply(await view(id)), false);

  const followUp = await call(env, { action: 'reply', ticketId: id, body: 'Thanks, one more question.' });
  assert.equal(awaitingSupportReply(followUp.data.ticket), true);

  // Status changes add a system message; the customer's message is still the last real one.
  await adminCall(env, { action: 'supportStatus', ticketId: id, status: 'in_progress' });
  assert.equal(awaitingSupportReply(await view(id)), true);

  // Support replied but kept the ticket in the queue: nothing is owed to the customer.
  await adminCall(env, { action: 'supportReply', ticketId: id, body: 'Looking into it.', status: 'in_progress' });
  assert.equal(awaitingSupportReply(await view(id)), false);

  await adminCall(env, { action: 'supportStatus', ticketId: id, status: 'resolved' });
  assert.equal(awaitingSupportReply(await view(id)), false);

  assert.equal(awaitingSupportReply(null), false);
});

test('Lilly recognizes support requests and prefills a draft', () => {
  assert.equal(isSupportIntent('I need support'), true);
  assert.equal(isSupportIntent('report a bug'), true);
  assert.equal(isSupportIntent('something is broken'), true);
  assert.equal(isSupportIntent('I want to contact someone'), true);
  assert.equal(isSupportIntent('create a ticket'), true);
  assert.equal(isSupportIntent("Burner numbers aren't receiving SMS."), true);
  assert.equal(isSupportIntent('how much is premium'), false);

  const generic = buildSupportDraft('create a ticket');
  assert.equal(generic.needsDetails, true);

  const draft = buildSupportDraft("Burner numbers aren't receiving SMS.");
  assert.equal(draft.needsDetails, false);
  assert.equal(draft.category, 'bug');
  assert.equal(draft.subject, "Burner numbers aren't receiving SMS");
  assert.equal(draft.description, "Burner numbers aren't receiving SMS.");

  assert.equal(buildSupportDraft('I was charged twice for my subscription').category, 'billing');
  assert.equal(buildSupportDraft('Feature request: please add dark mode for notes').category, 'feature');
});

test('support team is emailed about new tickets and throttled replies', async () => {
  const { buildSupportEmail, notifySupportTeam } = await import('../functions/_shared/support-notify.js');
  const email = buildSupportEmail({
    ticket: { id: 1003, subject: '<b>Hack</b>', category: 'billing' },
    kind: 'new',
    message: { body: '<script>x</script>', attachments: [{}, {}] },
    customer: 'a@b.com'
  });
  assert.match(email.subject, /^\[Ticket #1003\] New: /);
  assert.ok(!email.html.includes('<script>') && !email.html.includes('<b>Hack'));
  assert.match(email.html, /https:\/\/loginscout\.com\/admin\/support\?ticket=1003/);
  assert.match(email.text, /2 attachments/);

  const env = { ...setup(), RESEND_API_KEY: 're_test' };
  const sent = [];
  const realFetch = globalThis.fetch;
  globalThis.fetch = async (url, init) => {
    sent.push({ url, body: JSON.parse(init.body) });
    return new Response('{"id":"x"}', { status: 200 });
  };
  try {
    const ticket = { id: 1001, subject: 'Help', category: 'bug' };
    assert.equal((await notifySupportTeam(env, { ticket, kind: 'new', message: { body: 'hi' }, customer: 'a@b.com' })).sent, true);
    assert.equal((await notifySupportTeam(env, { ticket, kind: 'reply', message: { body: 'more' }, customer: 'a@b.com' })).sent, false);
    assert.equal(sent.length, 1);
    assert.equal(sent[0].url, 'https://api.resend.com/emails');
    assert.deepEqual(sent[0].body.to, ['loginscout3@gmail.com']);
    assert.equal((await notifySupportTeam({ ...env, RESEND_API_KEY: '' }, { ticket, kind: 'new', message: {} })).sent, false);
  } finally {
    globalThis.fetch = realFetch;
  }
});

test('admin list reports totals and per-status counts', async () => {
  const env = setup();
  await call(env, { action: 'create', category: 'bug', subject: 'One', description: 'First ticket here' });
  await call(env, { action: 'create', category: 'bug', subject: 'Two', description: 'Second ticket here' });
  await adminCall(env, { action: 'supportStatus', ticketId: 1002, status: 'closed' });
  const all = await adminCall(env, { action: 'supportTickets', status: '', limit: 1 });
  assert.equal(all.data.tickets.length, 1);
  assert.equal(all.data.total, 2);
  assert.deepEqual({ open: all.data.counts.open, closed: all.data.counts.closed, active: all.data.counts.active, all: all.data.counts.all }, { open: 1, closed: 1, active: 1, all: 2 });
  const page2 = await adminCall(env, { action: 'supportTickets', status: '', limit: 1, offset: 1 });
  assert.notEqual(page2.data.tickets[0].id, all.data.tickets[0].id);
});
