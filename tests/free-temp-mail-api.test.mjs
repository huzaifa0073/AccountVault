import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import test from 'node:test';
import { onRequestPost as freeMail } from '../functions/api/mail/free.js';
import { onRequestPost as ingest } from '../functions/api/mail/ingest.js';

/** Minimal D1 stand-in backed by node:sqlite. */
function d1() {
  const db = new DatabaseSync(':memory:');
  const statement = (sql, args = []) => ({
    bind: (...next) => statement(sql, next),
    first: async () => db.prepare(sql).get(...args) ?? null,
    all: async () => ({ results: db.prepare(sql).all(...args) }),
    run: async () => {
      const info = db.prepare(sql).run(...args);
      return { meta: { changes: info.changes } };
    }
  });
  return {
    raw: db,
    prepare: (sql) => statement(sql),
    batch: async (stmts) => Promise.all(stmts.map((stmt) => stmt.run()))
  };
}

const AUTH_HASH = 'a'.repeat(64);

function makeEnv(extra = {}) {
  const DB = d1();
  DB.raw.exec('CREATE TABLE vault_users (username TEXT PRIMARY KEY, auth_hash TEXT NOT NULL)');
  DB.raw.prepare('INSERT INTO vault_users VALUES (?, ?)').run('paiduser', AUTH_HASH);
  DB.raw.prepare('INSERT INTO vault_users VALUES (?, ?)').run('freeuser', AUTH_HASH);
  return { DB, SESSION_SECRET: 'test', MAIL_INGEST_SECRET: 'ingest', FREE_PREMIUM_ALLOWLIST: 'paiduser', ...extra };
}

async function call(env, body, ip = '203.0.113.7') {
  const response = await freeMail({
    request: new Request('https://loginscout.com/api/mail/free', {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'cf-connecting-ip': ip },
      body: JSON.stringify(body)
    }),
    env
  });
  return { status: response.status, data: await response.json() };
}

async function deliver(env, to, from, subject, text) {
  const response = await ingest({
    request: new Request('https://loginscout.com/api/mail/ingest', {
      method: 'POST',
      headers: { 'content-type': 'application/json', authorization: 'Bearer ingest' },
      body: JSON.stringify({ to, from, subject, text })
    }),
    env
  });
  return response.status;
}

test('free inbox: create, receive, lock later mail, and enforce one per IP per day', async () => {
  const env = makeEnv();
  const created = await call(env, { action: 'create' });
  assert.equal(created.status, 200);
  const { token, mailbox } = created.data;
  assert.match(mailbox.address, /^scout-[a-z2-9]{8}@loginscout\.com$/);
  assert.equal(mailbox.messages.length, 0);

  assert.equal(await deliver(env, mailbox.address, 'noreply@epicgames.com', 'Your code', 'Code 482913'), 200);
  assert.equal(await deliver(env, mailbox.address, 'hello@riotgames.com', 'Welcome', 'Top secret body'), 200);

  const status = await call(env, { action: 'status', token });
  assert.equal(status.data.mailbox.messages[0].code, '482913');
  assert.equal(status.data.mailbox.lockedCount, 1);
  assert.equal(status.data.mailbox.messages[1].fromDomain, 'riotgames.com');
  assert.ok(!JSON.stringify(status.data).includes('Top secret body'));

  // Same token: same inbox, no new claim.
  const again = await call(env, { action: 'create', token });
  assert.equal(again.data.mailbox.address, mailbox.address);

  // New browser, same IP: blocked.
  const blocked = await call(env, { action: 'create' });
  assert.equal(blocked.status, 429);
  assert.equal(blocked.data.code, 'free_daily_limit');

  // Different IP: allowed.
  assert.equal((await call(env, { action: 'create' }, '198.51.100.9')).status, 200);
});

test('free inbox: global daily cap and pause switch', async () => {
  const capped = makeEnv({ FREE_TEMP_MAIL_DAILY_CAP: '1' });
  assert.equal((await call(capped, { action: 'create' }, '10.0.0.1')).status, 200);
  const soldOut = await call(capped, { action: 'create' }, '10.0.0.2');
  assert.equal(soldOut.data.code, 'free_sold_out');

  const paused = makeEnv({ FREE_TEMP_MAIL_DAILY_CAP: '0' });
  assert.equal((await call(paused, { action: 'create' })).data.code, 'free_paused');
});

test('free inbox: expired inbox stops receiving but stays adoptable', async () => {
  const env = makeEnv();
  const { token, mailbox } = (await call(env, { action: 'create' })).data;
  env.DB.raw
    .prepare('UPDATE temp_mailboxes SET expires_at = ? WHERE address = ?')
    .run(new Date(Date.now() - 60_000).toISOString(), mailbox.address);

  assert.equal(await deliver(env, mailbox.address, 'a@b.com', 'Late', 'late'), 410);
  const status = await call(env, { action: 'status', token });
  assert.equal(status.data.mailbox.expired, true);

  const adopted = await call(env, { action: 'adopt', token, username: 'paiduser', authHash: AUTH_HASH });
  assert.equal(adopted.status, 200);
  assert.equal(adopted.data.address, mailbox.address);

  const row = env.DB.raw.prepare('SELECT user_id, kept FROM temp_mailboxes WHERE address = ?').get(mailbox.address);
  assert.equal(row.user_id, 'paiduser');
  assert.equal(row.kept, 1);
  assert.equal(await deliver(env, mailbox.address, 'a@b.com', 'Kept', 'now it works'), 200);
});

test('free inbox: adopt requires a signed-in Premium vault and a valid token', async () => {
  const env = makeEnv();
  const { token } = (await call(env, { action: 'create' })).data;
  assert.equal((await call(env, { action: 'adopt', token })).status, 401);
  const notPaid = await call(env, { action: 'adopt', token, username: 'freeuser', authHash: AUTH_HASH });
  assert.equal(notPaid.status, 403);
  assert.equal(notPaid.data.code, 'premium_required');
  assert.equal((await call(env, { action: 'adopt', token: 'bad' })).status, 400);
  const stranger = await call(env, { action: 'adopt', token: 'f'.repeat(48), username: 'paiduser', authHash: AUTH_HASH });
  assert.equal(stranger.status, 410);
});
