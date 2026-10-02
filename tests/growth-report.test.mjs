import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import test from 'node:test';
import { createSessionCookie } from '../functions/_shared/auth.js';
import { growthReport, recordSignupSource } from '../functions/_shared/signup-sources.js';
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
    const results = [];
    for (const statement of statements) results.push(await statement.run());
    return results;
  }
}

const NOW = Date.parse('2026-10-02T15:00:00.000Z');
const daysAgo = (n, hour = 12) => new Date(Date.parse(`2026-10-02T${String(hour).padStart(2, '0')}:00:00.000Z`) - n * 86_400_000).toISOString();

async function setup() {
  const env = { DB: new D1TestDatabase(), SESSION_SECRET: 'test-secret', ADMIN_EMAILS: 'admin@example.com' };
  const db = env.DB.database;
  db.exec(`CREATE TABLE vault_users (username TEXT PRIMARY KEY, auth_hash TEXT NOT NULL, vault_json TEXT NOT NULL DEFAULT '{}', created_at TEXT NOT NULL, updated_at TEXT NOT NULL DEFAULT '')`);
  db.exec(`CREATE TABLE vault_subscriptions (user_id TEXT PRIMARY KEY, stripe_customer_id TEXT, stripe_subscription_id TEXT, plan TEXT NOT NULL DEFAULT 'free', status TEXT NOT NULL DEFAULT 'inactive', current_period_end INTEGER, cancel_at_period_end INTEGER NOT NULL DEFAULT 0, updated_at TEXT NOT NULL DEFAULT '')`);
  const user = (name, created) => db.prepare('INSERT INTO vault_users (username, auth_hash, created_at) VALUES (?, ?, ?)').run(name, 'x', created);
  const paid = (name, status = 'active') => db.prepare(`INSERT INTO vault_subscriptions (user_id, plan, status) VALUES (?, 'premium', ?)`).run(name, status);

  // This period (last 7 days, Sep 26 – Oct 2)
  user('tt1', daysAgo(0)); await recordSignupSource(env, 'tt1', { source: 'tiktok', medium: 'video', campaign: 'alt37' }, { now: daysAgo(0) });
  user('tt2', daysAgo(1)); await recordSignupSource(env, 'tt2', { source: 'tiktok', medium: 'video', campaign: 'alt37' }, { now: daysAgo(1) });
  user('rd1', daysAgo(1)); await recordSignupSource(env, 'rd1', { referrer: 'www.reddit.com' }, { now: daysAgo(1) });
  user('dir1', daysAgo(3)); await recordSignupSource(env, 'dir1', {}, { now: daysAgo(3) });
  user('old-untracked', daysAgo(6));
  paid('tt1');
  paid('rd1', 'canceled');
  // Previous period (8–14 days ago) and older
  user('prev1', daysAgo(8)); user('prev2', daysAgo(13));
  user('ancient', daysAgo(40));
  return env;
}

test('signups per day cover every day of the period, including empty days', async () => {
  const env = await setup();
  const report = await growthReport(env, { days: 7, now: NOW });
  assert.equal(report.days, 7);
  assert.equal(report.byDay.length, 7);
  assert.equal(report.byDay[0].day, '2026-09-26');
  assert.equal(report.byDay[6].day, '2026-10-02');
  assert.deepEqual(report.byDay.map((d) => d.signups), [1, 0, 0, 1, 0, 2, 1]);
  assert.equal(report.total, 5);
  assert.equal(report.previous, 2, 'the 7 days before the period');
});

test('channels count signups and current Premium users, and untracked signups add up', async () => {
  const env = await setup();
  const report = await growthReport(env, { days: 7, now: NOW });
  assert.deepEqual(report.channels, [
    { channel: 'tiktok / video', signups: 2, premium: 1 },
    { channel: 'direct', signups: 1, premium: 0 },
    { channel: 'www.reddit.com (referral)', signups: 1, premium: 0 }
  ]);
  assert.equal(report.premium, 1, 'a canceled subscription does not count');
  assert.equal(report.untracked, 1, 'the signup from before tracking');
  assert.deepEqual(report.campaigns, [{ source: 'tiktok', medium: 'video', campaign: 'alt37', signups: 2, premium: 1 }]);
});

test('only 7, 30 and 90 day periods are allowed', async () => {
  const env = await setup();
  assert.equal((await growthReport(env, { days: 30, now: NOW })).byDay.length, 30);
  assert.equal((await growthReport(env, { days: 90, now: NOW })).total, 8);
  assert.equal((await growthReport(env, { days: 9999, now: NOW })).days, 30);
  assert.equal((await growthReport(env, { days: 'x', now: NOW })).days, 30);
});

test('date filters use indexes instead of scanning whole tables', async () => {
  const env = await setup();
  await growthReport(env, { days: 7, now: NOW });
  const plan = (sql) =>
    env.DB.database.prepare(`EXPLAIN QUERY PLAN ${sql}`).all('2026-09-26T00:00:00.000Z').map((row) => row.detail).join(' | ');
  assert.match(plan('SELECT COUNT(*) FROM vault_users WHERE created_at >= ?'), /USING COVERING INDEX idx_vault_users_created/);
  assert.match(plan('SELECT COUNT(*) FROM signup_sources WHERE created_at >= ?'), /USING COVERING INDEX idx_signup_sources_created/);
});

test('the growth report is admin-only', async () => {
  const env = await setup();
  const call = async (email) => {
    const headers = { 'content-type': 'application/json' };
    if (email) headers.cookie = `av_session=${encodeURIComponent(await createSessionCookie(email, env.SESSION_SECRET))}`;
    const response = await adminPost({
      env,
      request: new Request('https://loginscout.com/api/admin', { method: 'POST', headers, body: JSON.stringify({ action: 'growth', days: 7 }) })
    });
    return { status: response.status, data: await response.json() };
  };
  assert.equal((await call('')).status, 401);
  assert.equal((await call('someone@example.com')).status, 403);
  const ok = await call('admin@example.com');
  assert.equal(ok.status, 200);
  assert.equal(ok.data.ok, true);
  assert.equal(ok.data.days, 7);
  assert.equal(ok.data.byDay.length, 7);
});
