import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import test from 'node:test';
import { createSessionCookie } from '../functions/_shared/auth.js';
import { ADMIN_HOURLY_SEND_LIMIT, permanentSenderHeader } from '../functions/_shared/outbound-mail.js';
import { ensureTempMailTables } from '../functions/_shared/temp-mail.js';
import { onRequestPost as adminPost } from '../functions/api/admin.js';

class D1TestDatabase {
  constructor() { this.database = new DatabaseSync(':memory:'); }
  prepare(sql) {
    const database = this.database;
    let values = [];
    return {
      bind(...next) { values = next; return this; },
      async first() { return database.prepare(sql).get(...values) || null; },
      async all() { return { results: database.prepare(sql).all(...values) }; },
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

async function fixture(extra = {}) {
  const env = {
    DB: new D1TestDatabase(),
    SESSION_SECRET: 'test-secret',
    ADMIN_EMAILS: 'admin@example.com,second@example.com',
    OUTBOUND_EMAIL_TEST_MODE: '1',
    ...extra
  };
  env.DB.database.exec(`CREATE TABLE vault_users (username TEXT PRIMARY KEY, auth_hash TEXT NOT NULL, vault_json TEXT NOT NULL DEFAULT '{}', created_at TEXT NOT NULL DEFAULT '', updated_at TEXT NOT NULL DEFAULT '')`);
  env.DB.database.exec(`INSERT INTO vault_users (username, auth_hash) VALUES ('owner', '${'a'.repeat(64)}')`);
  await ensureTempMailTables(env);
  const now = new Date().toISOString();
  const later = new Date(Date.now() + 86400000).toISOString();
  const insert = env.DB.database.prepare(
    'INSERT INTO temp_mailboxes (address,user_id,local_part,created_at,expires_at,is_active,kept,label,permanent) VALUES (?,?,?,?,?,0,1,?,?)'
  );
  insert.run('main@loginscout.com', 'owner', 'main', now, later, 'Main Desk', 1);
  insert.run('support@loginscout.com', 'owner', 'support', now, later, 'support', 1);
  insert.run('ha-1@loginscout.com', 'owner', 'ha-1', now, later, 'Temp', 0);
  return env;
}

async function adminCall(env, payload, email = 'admin@example.com') {
  const headers = { 'content-type': 'application/json' };
  if (email) {
    const cookie = await createSessionCookie(email, env.SESSION_SECRET);
    headers.cookie = `av_session=${encodeURIComponent(cookie)}`;
  }
  const response = await adminPost({
    env,
    request: new Request('https://loginscout.com/api/admin', { method: 'POST', headers, body: JSON.stringify(payload) })
  });
  return { status: response.status, data: await response.json() };
}

const message = { from: 'main@loginscout.com', to: 'customer@example.com', subject: 'Your refund', text: 'Refund issued.' };

test('mail actions reject anyone who is not a signed-in admin', async () => {
  const env = await fixture();
  for (const email of ['', 'someone@example.com']) {
    for (const action of ['sendPermanentMail', 'permanentSent', 'deletePermanentSent', 'outboundStatus']) {
      const { status } = await adminCall(env, { action, ...message, address: 'main@loginscout.com', messageId: 'x' }, email);
      assert.ok(status === 401 || status === 403, `${action} as "${email}" returned ${status}`);
    }
  }
  const sent = env.DB.database.prepare("SELECT COUNT(*) AS n FROM sqlite_master WHERE name = 'temp_mail_sent'").get().n
    ? env.DB.database.prepare('SELECT COUNT(*) AS n FROM temp_mail_sent').get().n
    : 0;
  assert.equal(sent, 0);
});

test('admins send from a permanent mailbox and it lands in that Sent folder', async () => {
  const env = await fixture();
  const sent = await adminCall(env, { action: 'sendPermanentMail', ...message, cc: 'boss@example.com' });
  assert.equal(sent.status, 200);
  assert.equal(sent.data.ok, true);
  assert.equal(sent.data.from, 'main@loginscout.com');
  assert.deepEqual(sent.data.to, ['customer@example.com']);

  const listed = await adminCall(env, { action: 'permanentSent', address: 'main@loginscout.com' }, 'second@example.com');
  assert.equal(listed.status, 200);
  assert.equal(listed.data.sent.length, 1, 'every admin sees the mailbox Sent folder');
  const [row] = listed.data.sent;
  assert.equal(row.subject, 'Your refund');
  assert.equal(row.to, 'customer@example.com');
  assert.equal(row.cc, 'boss@example.com');
  assert.equal(row.sentBy, 'admin@example.com');
  assert.match(row.body, /Refund issued\./);
  assert.match(row.body, /Sent with LoginScout secure email/);

  const other = await adminCall(env, { action: 'permanentSent', address: 'support@loginscout.com' });
  assert.deepEqual(other.data.sent, []);
});

test('only permanent mailboxes can be used, and bad input is rejected', async () => {
  const env = await fixture();
  for (const from of ['ha-1@loginscout.com', 'nobody@loginscout.com', 'someone@gmail.com']) {
    const res = await adminCall(env, { action: 'sendPermanentMail', ...message, from });
    assert.equal(res.status, 404, from);
  }
  assert.equal((await adminCall(env, { action: 'permanentSent', address: 'ha-1@loginscout.com' })).status, 404);
  assert.equal((await adminCall(env, { action: 'sendPermanentMail', ...message, to: 'not-an-email' })).status, 400);
  assert.equal((await adminCall(env, { action: 'sendPermanentMail', ...message, text: '   ' })).status, 400);
  assert.equal(
    (await adminCall(env, { action: 'sendPermanentMail', ...message, attachments: [{ name: 'run.exe', size: 10, dataUrl: 'data:,x' }] })).status,
    400
  );
  assert.equal(env.DB.database.prepare('SELECT COUNT(*) AS n FROM temp_mail_sent').get().n, 0);
});

test('deleting from Sent is scoped to the mailbox it was sent from', async () => {
  const env = await fixture();
  const { data } = await adminCall(env, { action: 'sendPermanentMail', ...message });
  const wrongBox = await adminCall(env, { action: 'deletePermanentSent', address: 'support@loginscout.com', messageId: data.id });
  assert.equal(wrongBox.status, 404);
  const removed = await adminCall(env, { action: 'deletePermanentSent', address: 'main@loginscout.com', messageId: data.id });
  assert.equal(removed.status, 200);
  assert.equal(removed.data.deleted, true);
  assert.deepEqual((await adminCall(env, { action: 'permanentSent', address: 'main@loginscout.com' })).data.sent, []);
});

test('each admin has an hourly send limit', async () => {
  const env = await fixture();
  const now = new Date().toISOString();
  await adminCall(env, { action: 'permanentSent', address: 'main@loginscout.com' }); // creates temp_mail_sent
  const insert = env.DB.database.prepare(
    "INSERT INTO temp_mail_sent (id,user_id,from_addr,to_addrs,subject,body_text,sent_at) VALUES (?,?,?,?,?,?,?)"
  );
  for (let i = 0; i < ADMIN_HOURLY_SEND_LIMIT; i += 1) {
    insert.run(`seed-${i}`, 'admin@example.com', 'main@loginscout.com', 'x@example.com', 's', 'b', now);
  }
  const limited = await adminCall(env, { action: 'sendPermanentMail', ...message });
  assert.equal(limited.status, 429);
  assert.equal(limited.data.code, 'rate_limit_exceeded');
  assert.equal((await adminCall(env, { action: 'sendPermanentMail', ...message }, 'second@example.com')).status, 200);
});

test('Resend gets a sanitized display name in the From header', async () => {
  assert.equal(permanentSenderHeader({ address: 'support@loginscout.com', local_part: 'support', label: 'support' }), 'support@loginscout.com');
  assert.equal(permanentSenderHeader({ address: 'main@loginscout.com', local_part: 'main', label: '' }), 'main@loginscout.com');
  assert.equal(
    permanentSenderHeader({ address: 'main@loginscout.com', local_part: 'main', label: 'Evil"\r\nBcc: x@evil.test <a>' }),
    '"Evil Bcc: x@evil.test a" <main@loginscout.com>'
  );

  const env = await fixture({ OUTBOUND_EMAIL_TEST_MODE: '', RESEND_API_KEY: 'test-key' });
  const realFetch = globalThis.fetch;
  const calls = [];
  globalThis.fetch = async (url, init) => {
    calls.push({ url: String(url), body: JSON.parse(init.body) });
    return new Response(JSON.stringify({ id: 'resend-1' }), { status: 200, headers: { 'content-type': 'application/json' } });
  };
  try {
    const res = await adminCall(env, { action: 'sendPermanentMail', ...message });
    assert.equal(res.status, 200);
  } finally {
    globalThis.fetch = realFetch;
  }
  assert.equal(calls.length, 1);
  assert.equal(calls[0].url, 'https://api.resend.com/emails');
  assert.equal(calls[0].body.from, '"Main Desk" <main@loginscout.com>');
  assert.deepEqual(calls[0].body.to, ['customer@example.com']);
});

test('provider failures surface as errors and are not recorded as sent', async () => {
  const env = await fixture({ OUTBOUND_EMAIL_TEST_MODE: '', RESEND_API_KEY: '' });
  const res = await adminCall(env, { action: 'sendPermanentMail', ...message });
  assert.equal(res.status, 503);
  assert.equal(res.data.code, 'outbound_not_configured');
  assert.equal((await adminCall(env, { action: 'outboundStatus' })).data.outbound.ready, false);
  assert.deepEqual((await adminCall(env, { action: 'permanentSent', address: 'main@loginscout.com' })).data.sent, []);
});
