import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import test from 'node:test';
import { resolveBillingUser } from '../functions/_shared/billing.js';
import {
  lockDurationMs,
  PIN_LIMITS,
  PIN_MAX_LOCK_MS,
  sameVerifier,
  verifyPinAttempt
} from '../functions/_shared/pin-guard.js';
import { onRequestPost as vaultPost } from '../functions/api/vault.js';

const GOOD = 'a'.repeat(64);
const BAD = 'b'.repeat(64);
const MIN = 60_000;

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
    const results = [];
    for (const statement of statements) results.push(await statement.run());
    return results;
  }
}

function setup() {
  const DB = new D1TestDatabase();
  DB.database.exec(`CREATE TABLE vault_users (username TEXT PRIMARY KEY, auth_hash TEXT NOT NULL, vault_json TEXT NOT NULL DEFAULT '{}', created_at TEXT NOT NULL DEFAULT '', updated_at TEXT NOT NULL DEFAULT '')`);
  DB.database
    .prepare(`INSERT INTO vault_users (username, auth_hash, vault_json, updated_at) VALUES (?, ?, ?, 'rev-1')`)
    .run('alice', GOOD, JSON.stringify({ salt: 'c2FsdA==', iv: 'aXY=', ciphertext: 'YWxpY2U=' }));
  return { DB, SESSION_SECRET: 'test-secret' };
}

const fromIp = (ip) => ({ headers: new Headers(ip ? { 'cf-connecting-ip': ip } : {}) });

async function login(env, authHash, ip = '203.0.113.7', username = 'alice') {
  const response = await vaultPost({
    env,
    request: new Request('https://loginscout.com/api/vault', {
      method: 'POST',
      headers: { 'content-type': 'application/json', origin: 'https://loginscout.com', 'cf-connecting-ip': ip },
      body: JSON.stringify({ action: 'login', username, authHash })
    })
  });
  return { status: response.status, retryAfter: response.headers.get('retry-after'), body: await response.json() };
}

const attempt = (env, ip, authHash, now, username = 'alice', exists = true) =>
  verifyPinAttempt(env, fromIp(ip), { username, authHash, storedHash: exists ? GOOD : null, exists, now });

test('lock durations start at 1 minute, double, and cap at 60 minutes', () => {
  assert.equal(lockDurationMs(4, 5), 0);
  assert.equal(lockDurationMs(5, 5), MIN);
  assert.equal(lockDurationMs(6, 5), 2 * MIN);
  assert.equal(lockDurationMs(8, 5), 8 * MIN);
  assert.equal(lockDurationMs(11, 5), PIN_MAX_LOCK_MS);
  assert.equal(lockDurationMs(500, 5), PIN_MAX_LOCK_MS);
});

test('verifier comparison is exact', () => {
  assert.equal(sameVerifier(GOOD, GOOD), true);
  assert.equal(sameVerifier(GOOD, BAD), false);
  assert.equal(sameVerifier(GOOD, GOOD.slice(1)), false);
  assert.equal(sameVerifier(null, GOOD), false);
});

test('sign-in locks after 5 wrong PINs and then refuses even the right one', async () => {
  const env = setup();
  for (let i = 0; i < 4; i += 1) assert.equal((await login(env, BAD)).status, 401);
  assert.equal((await login(env, GOOD)).status, 200, 'a correct PIN before the limit still works and clears failures');

  for (let i = 0; i < PIN_LIMITS.pair - 1; i += 1) assert.equal((await login(env, BAD)).status, 401);
  const fifth = await login(env, BAD);
  assert.equal(fifth.status, 429);
  assert.equal(fifth.body.code, 'pin_locked');
  assert.match(fifth.body.error, /Try again in 1 minute/);
  assert.equal(fifth.retryAfter, '60');

  const correctWhileLocked = await login(env, GOOD);
  assert.equal(correctWhileLocked.status, 429, 'no guessing through the lock');
  assert.equal(correctWhileLocked.body.vault, undefined);

  assert.equal((await login(env, GOOD, '198.51.100.9')).status, 200, 'the owner on another network is not locked out');
});

test('locks expire, grow on further failures, and failures are forgotten after 24 quiet hours', async () => {
  const env = setup();
  let now = 1_000_000_000_000;
  for (let i = 0; i < PIN_LIMITS.pair; i += 1) await attempt(env, '1.1.1.1', BAD, now);
  assert.deepEqual(await attempt(env, '1.1.1.1', GOOD, now + 59_000), { ok: false, locked: true, retryAfterSeconds: 1 });

  now += MIN + 1;
  const sixth = await attempt(env, '1.1.1.1', BAD, now);
  assert.equal(sixth.locked, true);
  assert.equal(sixth.retryAfterSeconds, 120);

  now += 24 * 60 * MIN + 1;
  const fresh = await attempt(env, '1.1.1.1', BAD, now);
  assert.deepEqual(fresh, { ok: false, locked: false, retryAfterSeconds: 0 }, 'old failures no longer count');
  assert.deepEqual(await attempt(env, '1.1.1.1', GOOD, now + 1), { ok: true });
});

test('a username locks after 20 failures even when they come from many addresses', async () => {
  const env = setup();
  const now = 2_000_000_000_000;
  for (let i = 0; i < PIN_LIMITS.user; i += 1) await attempt(env, `10.0.0.${i}`, BAD, now);
  const result = await attempt(env, '10.9.9.9', GOOD, now + 1);
  assert.equal(result.ok, false);
  assert.equal(result.locked, true);
});

test('one address is limited across usernames, and unknown usernames count only against it', async () => {
  const env = setup();
  const now = 3_000_000_000_000;
  for (let i = 0; i < PIN_LIMITS.ip; i += 1) await attempt(env, '9.9.9.9', BAD, now, `nobody${i}`, false);
  const keys = env.DB.database.prepare('SELECT key FROM pin_attempts').all().map((row) => row.key);
  assert.deepEqual(keys, ['ip:9.9.9.9'], 'no rows are created for made-up usernames');

  const result = await attempt(env, '9.9.9.9', GOOD, now + 1);
  assert.equal(result.locked, true, 'a real account cannot be tried from a spraying address');
  assert.deepEqual(await attempt(env, '8.8.8.8', GOOD, now + 1), { ok: true });
  assert.equal((await login(env, BAD, '9.9.9.9', 'someone-new')).status, 429);
});

test('other features use the same limit through resolveBillingUser', async () => {
  const env = setup();
  const request = () => new Request('https://loginscout.com/api/x', { headers: { 'cf-connecting-ip': '7.7.7.7' } });
  assert.equal((await resolveBillingUser(request(), env, { username: 'alice', authHash: GOOD })).userId, 'alice');
  for (let i = 0; i < PIN_LIMITS.pair; i += 1) {
    assert.equal(await resolveBillingUser(request(), env, { username: 'alice', authHash: BAD }), null);
  }
  assert.equal(await resolveBillingUser(request(), env, { username: 'alice', authHash: GOOD }), null, 'locked');
  assert.equal((await login(env, GOOD, '7.7.7.7')).status, 429, 'the lock is shared with vault sign-in');
});

test('successful checks with no failures on record do not write to the database', async () => {
  const env = setup();
  for (let i = 0; i < 3; i += 1) assert.equal((await login(env, GOOD)).status, 200);
  assert.equal(env.DB.database.prepare('SELECT COUNT(*) AS n FROM pin_attempts').get().n, 0);
});
