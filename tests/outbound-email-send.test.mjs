import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import test from 'node:test';
import { onRequestPost } from '../functions/api/mail/temp.js';
import { ensureTempMailTables } from '../functions/_shared/temp-mail.js';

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
    } catch (err) {
      this.database.exec('ROLLBACK');
      throw err;
    }
  }
}

const AUTH_HASH = 'a'.repeat(64);

function testEnv(overrides = {}) {
  const db = new D1TestDatabase();
  db.database.exec(`
    CREATE TABLE vault_users (
      username TEXT PRIMARY KEY,
      auth_hash TEXT NOT NULL
    );
    CREATE TABLE vault_subscriptions (
      user_id TEXT PRIMARY KEY,
      stripe_customer_id TEXT UNIQUE,
      stripe_subscription_id TEXT UNIQUE,
      plan TEXT NOT NULL DEFAULT 'free',
      status TEXT NOT NULL DEFAULT 'inactive',
      current_period_end INTEGER,
      cancel_at_period_end INTEGER NOT NULL DEFAULT 0,
      updated_at TEXT NOT NULL
    );
    CREATE TABLE temp_mailboxes (
      address TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      local_part TEXT NOT NULL,
      created_at TEXT NOT NULL,
      expires_at TEXT NOT NULL,
      is_active INTEGER NOT NULL DEFAULT 0,
      kept INTEGER NOT NULL DEFAULT 0,
      label TEXT NOT NULL DEFAULT '',
      permanent INTEGER NOT NULL DEFAULT 0,
      pinned INTEGER NOT NULL DEFAULT 0
    );
    CREATE TABLE temp_mail_messages (
      id TEXT PRIMARY KEY,
      address TEXT NOT NULL,
      user_id TEXT NOT NULL,
      from_addr TEXT NOT NULL,
      subject TEXT NOT NULL,
      body_text TEXT NOT NULL,
      body_html TEXT NOT NULL DEFAULT '',
      code TEXT,
      received_at TEXT NOT NULL,
      read_at TEXT,
      attachments_json TEXT NOT NULL DEFAULT ''
    );
    CREATE TABLE temp_mail_sent (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      from_addr TEXT NOT NULL,
      to_addrs TEXT NOT NULL,
      cc_addrs TEXT NOT NULL DEFAULT '',
      bcc_addrs TEXT NOT NULL DEFAULT '',
      subject TEXT NOT NULL,
      body_text TEXT NOT NULL,
      body_html TEXT NOT NULL DEFAULT '',
      attachments_json TEXT NOT NULL DEFAULT '[]',
      status TEXT NOT NULL DEFAULT 'sent',
      provider TEXT NOT NULL DEFAULT '',
      provider_id TEXT NOT NULL DEFAULT '',
      sent_at TEXT NOT NULL
    );
    INSERT INTO vault_users (username, auth_hash) VALUES ('alice@loginscout.com', '${AUTH_HASH}');
    INSERT INTO vault_users (username, auth_hash) VALUES ('bob@loginscout.com', '${AUTH_HASH}');
  `);
  return {
    DB: db,
    TEMP_MAIL_DOMAIN: 'loginscout.com',
    OUTBOUND_EMAIL_TEST_MODE: '1',
    ...overrides
  };
}

async function request(env, body, userEmail = 'alice@loginscout.com') {
  const req = new Request('https://loginscout.com/api/mail/temp', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({
      username: userEmail,
      authHash: AUTH_HASH,
      ...body
    })
  });
  return onRequestPost({ request: req, env });
}

function insertMailbox(env, { address, userId, kept = 1 }) {
  env.DB.database
    .prepare(
      `INSERT INTO temp_mailboxes (address, user_id, local_part, created_at, expires_at, is_active, kept, label)
       VALUES (?, ?, ?, ?, ?, 1, ?, ?)`
    )
    .run(
      address,
      userId,
      address.split('@')[0],
      new Date().toISOString(),
      new Date(Date.now() + 86400000).toISOString(),
      kept,
      ''
    );
}

function grantPremium(env, userId) {
  env.DB.database
    .prepare(
      `INSERT INTO vault_subscriptions (user_id, plan, status, current_period_end, cancel_at_period_end, updated_at)
       VALUES (?, 'premium', 'active', ?, 0, ?)`
    )
    .run(userId, Math.floor(Date.now() / 1000) + 86400, new Date().toISOString());
}

test('send requires an authenticated user with a paid or complimentary plan', async () => {
  const env = testEnv();
  const res = await request(env, {
    action: 'send',
    from: 'alice-1@loginscout.com',
    to: 'target@example.com',
    subject: 'Hi',
    text: 'Test message'
  });

  assert.equal(res.status, 403);
  const data = await res.json();
  assert.equal(data.code, 'premium_required');
});

test('send verifies the sender owns the From address in temp_mailboxes', async () => {
  const env = testEnv();
  grantPremium(env, 'alice@loginscout.com');

  // Alice does NOT own bob-1@loginscout.com
  insertMailbox(env, { address: 'bob-1@loginscout.com', userId: 'bob@loginscout.com' });

  const res = await request(env, {
    action: 'send',
    from: 'bob-1@loginscout.com',
    to: 'target@example.com',
    subject: 'Impersonation attempt',
    text: 'Hello'
  });

  assert.equal(res.status, 403);
  const data = await res.json();
  assert.match(data.error, /only send from an email address you own/i);
});

test('send validates recipient email formats', async () => {
  const env = testEnv();
  grantPremium(env, 'alice@loginscout.com');
  insertMailbox(env, { address: 'alice-1@loginscout.com', userId: 'alice@loginscout.com' });

  const res = await request(env, {
    action: 'send',
    from: 'alice-1@loginscout.com',
    to: 'not-an-email',
    subject: 'Invalid to',
    text: 'Hello'
  });

  assert.equal(res.status, 400);
  const data = await res.json();
  assert.match(data.error, /Invalid email address/i);
});

test('send rejects executable or script attachments', async () => {
  const env = testEnv();
  grantPremium(env, 'alice@loginscout.com');
  insertMailbox(env, { address: 'alice-1@loginscout.com', userId: 'alice@loginscout.com' });

  const res = await request(env, {
    action: 'send',
    from: 'alice-1@loginscout.com',
    to: 'recipient@example.com',
    subject: 'Malware test',
    text: 'Check attachment',
    attachments: [
      { name: 'payload.exe', size: 1024, dataUrl: 'data:application/octet-stream;base64,AAAA' }
    ]
  });

  assert.equal(res.status, 400);
  const data = await res.json();
  assert.match(data.error, /Executable or script attachments are not permitted/i);
});

test('send delivers email, appends LoginScout footer, and records sent history', async () => {
  const env = testEnv();
  grantPremium(env, 'alice@loginscout.com');
  insertMailbox(env, { address: 'alice-1@loginscout.com', userId: 'alice@loginscout.com' });

  const res = await request(env, {
    action: 'send',
    from: 'alice-1@loginscout.com',
    to: 'friend@gmail.com',
    subject: 'Meeting follow-up',
    text: 'Thanks for the chat today.',
    attachments: [{ name: 'agenda.txt', size: 12, mime: 'text/plain', dataUrl: 'data:text/plain;base64,SGVsbG8gd29ybGQ=' }]
  });

  assert.equal(res.status, 200);
  const data = await res.json();
  assert.equal(data.ok, true);
  assert.equal(data.message, 'Message sent');

  // Verify saved in temp_mail_sent
  const sentRes = await request(env, { action: 'sent', address: 'alice-1@loginscout.com' });
  assert.equal(sentRes.status, 200);
  const sentData = await sentRes.json();
  assert.equal(sentData.sent.length, 1);
  assert.equal(sentData.sent[0].subject, 'Meeting follow-up');
  assert.equal(sentData.sent[0].to, 'friend@gmail.com');
  assert.match(sentData.sent[0].body, /Sent with LoginScout secure email/);
  assert.match(sentData.sent[0].body, /https:\/\/loginscout\.com/);
  assert.doesNotMatch(sentData.sent[0].body, /login-scout-mark|<img/i);
  assert.match(sentData.sent[0].html, /Thanks for the chat today\./);
  assert.match(sentData.sent[0].html, /src="https:\/\/loginscout\.com\/login-scout-mark\.png"/);
  assert.match(sentData.sent[0].html, /alt="LoginScout"/);
  assert.match(sentData.sent[0].html, /href="https:\/\/loginscout\.com"/);
  assert.deepEqual(sentData.sent[0].attachments, [{ name: 'agenda.txt', size: 12, mime: 'text/plain' }]);
});

test('sent history is scoped to the selected mailbox and delete only removes that history row', async () => {
  const env = testEnv();
  grantPremium(env, 'alice@loginscout.com');
  insertMailbox(env, { address: 'alice-1@loginscout.com', userId: 'alice@loginscout.com' });
  insertMailbox(env, { address: 'alice-2@loginscout.com', userId: 'alice@loginscout.com' });

  for (const [from, to, subject] of [
    ['alice-1@loginscout.com', 'one@example.com', 'First mailbox'],
    ['alice-1@loginscout.com', 'three@example.com', 'Another message'],
    ['alice-2@loginscout.com', 'two@example.com', 'Second mailbox']
  ]) {
    const response = await request(env, { action: 'send', from, to, subject, text: `Sent from ${from}` });
    assert.equal(response.status, 200);
  }

  const firstList = await request(env, { action: 'sent', address: 'alice-1@loginscout.com' });
  const firstData = await firstList.json();
  assert.equal(firstData.sent.length, 2);
  assert.equal(firstData.sent[0].from, 'alice-1@loginscout.com');
  assert.equal(firstData.sent[0].status, 'sent');
  const olderPage = await request(env, { action: 'sent', address: 'alice-1@loginscout.com', limit: 1, offset: 1 });
  const olderData = await olderPage.json();
  assert.equal(olderData.sent.length, 1);
  assert.notEqual(olderData.sent[0].id, firstData.sent[0].id);

  const forbiddenAddress = await request(env, { action: 'delete-sent', address: 'alice-2@loginscout.com', messageId: firstData.sent[0].id });
  assert.equal(forbiddenAddress.status, 404);
  const retained = await request(env, { action: 'sent', address: 'alice-1@loginscout.com' });
  assert.equal((await retained.json()).sent.length, 2);

  const deleted = await request(env, { action: 'delete-sent', address: 'alice-1@loginscout.com', messageId: firstData.sent[0].id });
  assert.equal(deleted.status, 200);
  assert.equal((await deleted.json()).deleted, true);
  assert.equal((await (await request(env, { action: 'sent', address: 'alice-1@loginscout.com' })).json()).sent.length, 1);
  assert.equal((await (await request(env, { action: 'sent', address: 'alice-2@loginscout.com' })).json()).sent.length, 1);
});

test('sent history and deletion reject mailboxes owned by another user', async () => {
  const env = testEnv();
  grantPremium(env, 'alice@loginscout.com');
  grantPremium(env, 'bob@loginscout.com');
  insertMailbox(env, { address: 'alice-1@loginscout.com', userId: 'alice@loginscout.com' });
  const sent = await request(env, {
    action: 'send', from: 'alice-1@loginscout.com', to: 'friend@example.com', subject: 'Private', text: 'Alice message'
  });
  assert.equal(sent.status, 200);
  const aliceMessage = (await (await request(env, { action: 'sent', address: 'alice-1@loginscout.com' })).json()).sent[0];

  const read = await request(env, { action: 'sent', address: 'alice-1@loginscout.com' }, 'bob@loginscout.com');
  assert.equal(read.status, 404);
  const deletion = await request(env, {
    action: 'delete-sent', address: 'alice-1@loginscout.com', messageId: aliceMessage.id
  }, 'bob@loginscout.com');
  assert.equal(deletion.status, 404);
  assert.equal(env.DB.database.prepare('SELECT COUNT(*) AS count FROM temp_mail_sent WHERE id = ?').get(aliceMessage.id).count, 1);
});

test('sent actions require a mailbox address and message ID for deletion', async () => {
  const env = testEnv();
  assert.equal((await request(env, { action: 'sent' })).status, 400);
  assert.equal((await request(env, { action: 'delete-sent', address: 'alice-1@loginscout.com' })).status, 400);
});

test('outbound-status returns provider status and reason if unconfigured', async () => {
  const unconfiguredEnv = testEnv({ OUTBOUND_EMAIL_TEST_MODE: '0' });
  const res = await request(unconfiguredEnv, { action: 'outbound-status' });
  assert.equal(res.status, 200);
  const data = await res.json();
  assert.equal(data.outbound.ready, false);
  assert.match(data.outbound.reason, /Outbound email sending requires provider configuration/);
});
