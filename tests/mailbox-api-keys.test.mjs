import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import {
  MAILBOX_KEY_HOURLY_LIMIT,
  createMailboxKey,
  listMailboxKeys,
  revokeMailboxKey,
  useMailboxKey
} from '../functions/_shared/mailbox-keys.js';
import { ensureTempMailTables } from '../functions/_shared/temp-mail.js';
import { onRequestGet, onRequestPost } from '../functions/api/agent/mail.js';
import { makeEnv } from './helpers/connector-env.mjs';

const BOX = 'support@loginscout.com';
const OTHER = 'billing@loginscout.com';
const USER_BOX = 'player123@loginscout.com';
const admin = { email: 'owner@example.com' };

async function setup() {
  const env = makeEnv();
  env.OUTBOUND_EMAIL_TEST_MODE = '1';
  await ensureTempMailTables(env);
  const far = new Date(Date.now() + 86400000 * 365).toISOString();
  const add = env.DB.raw.prepare(
    `INSERT INTO temp_mailboxes (address, user_id, local_part, created_at, expires_at, is_active, kept, label, permanent)
     VALUES (?, ?, ?, ?, ?, 0, 1, ?, ?)`
  );
  add.run(BOX, 'owner@example.com', 'support', new Date().toISOString(), far, 'support', 1);
  add.run(OTHER, 'owner@example.com', 'billing', new Date().toISOString(), far, 'billing', 1);
  add.run(USER_BOX, 'player', 'player123', new Date().toISOString(), far, '', 0);
  return env;
}

function addMail(env, address, id, subject, body, receivedAt = new Date().toISOString()) {
  env.DB.raw
    .prepare(
      `INSERT INTO temp_mail_messages (id, address, user_id, from_addr, subject, body_text, body_html, received_at)
       VALUES (?, ?, 'owner@example.com', 'no-reply@site.example', ?, ?, '', ?)`
    )
    .run(id, address, subject, body, receivedAt);
}

function post(env, key, body, query = '') {
  const request = new Request(`https://loginscout.com/api/agent/mail${query}`, {
    method: 'POST',
    headers: { authorization: `Bearer ${key}`, 'content-type': 'application/json' },
    body: JSON.stringify(body)
  });
  return onRequestPost({ request, env }).then(async (response) => ({ status: response.status, body: await response.json() }));
}

function get(env, query = '', headers = {}) {
  const request = new Request(`https://loginscout.com/api/agent/mail${query}`, { headers });
  return onRequestGet({ request, env }).then(async (response) => ({ status: response.status, headers: response.headers, body: await response.json() }));
}

test('a key reads its mailbox with codes and links, newest first', async () => {
  const env = await setup();
  addMail(env, BOX, 'm1', 'Welcome', 'Thanks for joining.', '2026-12-01T10:00:00.000Z');
  addMail(env, BOX, 'm2', 'Your verification code', 'Your verification code is 482913. Or open https://site.example/verify?t=abc', '2026-12-01T11:00:00.000Z');
  addMail(env, OTHER, 'm3', 'Billing code', 'Your verification code is 538204.');
  const { key, apiKey } = await createMailboxKey(env, admin, { address: BOX, name: 'Signup agent' });
  assert.match(key, /^lsmk_[A-Za-z0-9_-]{40}$/);
  assert.equal(apiKey.address, BOX);

  const res = await get(env, '', { authorization: `Bearer ${key}` });
  assert.equal(res.status, 200);
  assert.equal(res.body.mailbox, BOX);
  assert.deepEqual(res.body.messages.map((m) => m.id), ['m2', 'm1']);
  assert.equal(res.body.messages[0].code, '482913');
  assert.deepEqual(res.body.messages[0].links, ['https://site.example/verify?t=abc']);
  assert.equal(res.headers.get('cache-control'), 'no-store');

  // ?key= works for fetch-only tools, and since filters older mail.
  const since = await get(env, `?key=${key}&since=2026-12-01T10:30:00Z`);
  assert.deepEqual(since.body.messages.map((m) => m.id), ['m2']);

  const [listed] = await listMailboxKeys(env);
  assert.equal(listed.name, 'Signup agent');
  assert.ok(listed.lastUsedAt);
  assert.ok(!('key' in listed) && !('key_hash' in listed));
});

test('missing, wrong and revoked keys are refused', async () => {
  const env = await setup();
  const { key, apiKey } = await createMailboxKey(env, admin, { address: BOX });
  assert.equal((await get(env)).status, 401);
  assert.equal((await get(env, '', { authorization: 'Bearer lsmk_wrongwrongwrong' })).status, 401);
  assert.equal((await get(env, '', { authorization: `Bearer ${key}` })).status, 200);
  await revokeMailboxKey(env, apiKey.id);
  const revoked = await get(env, '', { authorization: `Bearer ${key}` });
  assert.equal(revoked.status, 401);
  assert.equal(revoked.body.code, 'unauthorized');
  assert.equal((await listMailboxKeys(env)).length, 0);
});

test('keys are only made for permanent admin mailboxes', async () => {
  const env = await setup();
  await assert.rejects(createMailboxKey(env, admin, { address: USER_BOX }), /Mailbox not found/);
  await assert.rejects(createMailboxKey(env, admin, { address: 'nope@loginscout.com' }), /Mailbox not found/);
});

test('a key stops working when its mailbox is deleted', async () => {
  const env = await setup();
  const { key } = await createMailboxKey(env, admin, { address: BOX });
  env.DB.raw.prepare('DELETE FROM temp_mailboxes WHERE address = ?').run(BOX);
  const res = await get(env, '', { authorization: `Bearer ${key}` });
  assert.equal(res.status, 404);
});

test('each key has an hourly limit that resets', async () => {
  const env = await setup();
  const { key } = await createMailboxKey(env, admin, { address: BOX });
  const start = Date.now();
  for (let i = 0; i < MAILBOX_KEY_HOURLY_LIMIT; i += 1) await useMailboxKey(env, key, { now: start + i });
  await assert.rejects(useMailboxKey(env, key, { now: start + MAILBOX_KEY_HOURLY_LIMIT }), (error) => error.status === 429 && error.retryAfter > 0);
  await useMailboxKey(env, key, { now: start + 60 * 60 * 1000 + 1 });
});

test('a waiting read returns mail that arrives mid-call and stops when revoked', async () => {
  const env = await setup();
  const { key, apiKey } = await createMailboxKey(env, admin, { address: BOX });
  const pending = get(env, '?wait=10', { authorization: `Bearer ${key}` });
  setTimeout(() => addMail(env, BOX, 'late', 'Steam Guard code', 'Your Steam Guard code is 4KX7Q'), 300);
  const res = await pending;
  assert.equal(res.status, 200);
  assert.equal(res.body.messages[0].id, 'late');

  const waiting = get(env, `?wait=10&since=${encodeURIComponent(new Date().toISOString())}`, { authorization: `Bearer ${key}` });
  setTimeout(() => void revokeMailboxKey(env, apiKey.id), 300);
  const stopped = await waiting;
  assert.equal(stopped.status, 401);
  assert.equal(stopped.body.error, 'This API key was revoked.');
});

test('admin API keeps key management to Google admins and the panel shows the section', () => {
  const admin = readFileSync(new URL('../functions/api/admin.js', import.meta.url), 'utf8');
  assert.match(admin, /MAILBOX_KEY_ACTIONS\.has\(action\)\) \{\s*if \(!canManageAdminLogins\(admin\)\)/);
  const screen = readFileSync(new URL('../src/lib/redesign/screens/AdminScreen.svelte', import.meta.url), 'utf8');
  assert.match(screen, /\{#if !adminDelegated\}\s*<AdminMailboxApiKeys/);
});

test('read-only keys cannot change mail', async () => {
  const env = await setup();
  addMail(env, BOX, 'm1', 'Hi', 'Hello');
  const { key } = await createMailboxKey(env, admin, { address: BOX });
  const res = await post(env, key, { action: 'delete', id: 'm1' });
  assert.equal(res.status, 403);
  assert.equal(env.DB.raw.prepare('SELECT COUNT(*) AS n FROM temp_mail_messages').get().n, 1);
  await assert.rejects(createMailboxKey(env, admin, { address: BOX, access: 'admin' }), /read-only or full/);
});

test('full-access keys send, reply, mark, delete and manage sent mail in their mailbox only', async () => {
  const env = await setup();
  addMail(env, BOX, 'm1', 'Question', 'Can you help?');
  addMail(env, OTHER, 'o1', 'Other', 'Not yours');
  const { key, apiKey } = await createMailboxKey(env, admin, { address: BOX, access: 'full' });
  assert.equal(apiKey.access, 'full');

  const sent = await post(env, key, { action: 'send', to: 'friend@example.com', subject: 'Hello', text: 'Hi there' });
  assert.equal(sent.status, 200, JSON.stringify(sent.body));
  const reply = await post(env, key, { action: 'reply', id: 'm1', text: 'Sure.' });
  assert.equal(reply.status, 200, JSON.stringify(reply.body));
  assert.equal(reply.body.sent.subject, 'Re: Question');
  assert.deepEqual(reply.body.sent.to, ['no-reply@site.example']);

  const sentList = await get(env, '?folder=sent', { authorization: `Bearer ${key}` });
  assert.equal(sentList.body.sent.length, 2);
  assert.ok(sentList.body.sent.every((row) => row.from === BOX && row.sentBy === `api-key:${apiKey.id}`));

  assert.equal((await post(env, key, { action: 'markRead', id: 'm1' })).status, 200);
  let one = await get(env, '?id=m1', { authorization: `Bearer ${key}` });
  assert.equal(one.body.message.read, true);
  assert.equal(one.body.message.body, 'Can you help?');
  assert.equal((await post(env, key, { action: 'markUnread', id: 'm1' })).status, 200);
  const unread = await get(env, '?unread=1', { authorization: `Bearer ${key}` });
  assert.deepEqual(unread.body.messages.map((m) => m.id), ['m1']);

  // Another mailbox's message is out of reach, by id or by naming the mailbox.
  assert.equal((await post(env, key, { action: 'delete', id: 'o1' })).status, 404);
  assert.equal((await post(env, key, { action: 'delete', id: 'o1', mailbox: OTHER })).status, 403);
  assert.equal((await post(env, key, { action: 'delete', id: 'm1' })).status, 200);
  assert.equal(env.DB.raw.prepare('SELECT COUNT(*) AS n FROM temp_mail_messages WHERE address = ?').get(OTHER).n, 1);

  assert.equal((await post(env, key, { action: 'deleteSent', id: sent.body.sent.id })).status, 200);
  assert.equal((await post(env, key, { action: 'nope' })).status, 400);
});

test('an all-mailboxes key lists mailboxes and needs mailbox= on each request', async () => {
  const env = await setup();
  addMail(env, OTHER, 'o1', 'Your sign-in code', 'Your verification code is 538204.');
  const { key, apiKey } = await createMailboxKey(env, admin, { address: '*', access: 'full' });
  assert.equal(apiKey.allMailboxes, true);
  const boxes = await get(env, '?mailboxes=1', { authorization: `Bearer ${key}` });
  assert.deepEqual(boxes.body.mailboxes.map((b) => b.address).sort(), [OTHER, BOX].sort());
  assert.ok(!boxes.body.mailboxes.some((b) => b.address === USER_BOX));
  assert.equal((await get(env, '', { authorization: `Bearer ${key}` })).status, 400);
  const read = await get(env, `?mailbox=${OTHER}`, { authorization: `Bearer ${key}` });
  assert.equal(read.body.messages[0].code, '538204');
  // A user's own temp inbox is never reachable.
  assert.equal((await get(env, `?mailbox=${USER_BOX}`, { authorization: `Bearer ${key}` })).status, 404);
  assert.equal((await post(env, key, { action: 'markRead', all: true, mailbox: OTHER })).status, 200);
});
