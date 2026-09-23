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
    text: 'Thanks for the chat today.'
  });

  assert.equal(res.status, 200);
  const data = await res.json();
  assert.equal(data.ok, true);
  assert.equal(data.message, 'Message sent');

  // Verify saved in temp_mail_sent
  const sentRes = await request(env, { action: 'sent' });
  assert.equal(sentRes.status, 200);
  const sentData = await sentRes.json();
  assert.equal(sentData.sent.length, 1);
  assert.equal(sentData.sent[0].subject, 'Meeting follow-up');
  assert.equal(sentData.sent[0].to, 'friend@gmail.com');
  assert.match(sentData.sent[0].body, /Sent with LoginScout secure email/);
});

test('outbound-status returns provider status and reason if unconfigured', async () => {
  const unconfiguredEnv = testEnv({ OUTBOUND_EMAIL_TEST_MODE: '0' });
  const res = await request(unconfiguredEnv, { action: 'outbound-status' });
  assert.equal(res.status, 200);
  const data = await res.json();
  assert.equal(data.outbound.ready, false);
  assert.match(data.outbound.reason, /Outbound email sending requires provider configuration/);
});
