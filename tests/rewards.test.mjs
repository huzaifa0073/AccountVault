import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import test from 'node:test';
import { getEntitlement } from '../functions/_shared/billing.js';
import {
  FOUNDING_SPOTS,
  REFERRER_MAX_REWARDS,
  activeGrant,
  applyReferralAtSignup,
  cleanFoundingFeedback,
  foundingFeedbackTicket,
  grantPremium,
  maybeRewardReferrer,
  normalizeReferralCode,
  referralCodeFor,
  rewardsStatus
} from '../functions/_shared/rewards.js';
import { onRequestPost as rewardsEndpoint } from '../functions/api/rewards.js';
import { captureReferral, clearReferral, readReferral, referralCodeFromHref } from '../src/lib/referral.js';

const read = (path) => readFileSync(new URL(path, import.meta.url), 'utf8');
const DAY = 86_400_000;
const NOW = Date.parse('2026-10-05T12:00:00Z');
const HASH = 'c'.repeat(64);

function d1(db) {
  const statement = (sql, args = []) => ({
    bind: (...next) => statement(sql, next),
    async first() {
      return db.prepare(sql).get(...args) ?? null;
    },
    async all() {
      return { results: db.prepare(sql).all(...args) };
    },
    async run() {
      const info = db.prepare(sql).run(...args);
      return { meta: { changes: Number(info.changes) } };
    }
  });
  return {
    prepare: (sql) => statement(sql),
    async batch(statements) {
      db.exec('BEGIN');
      try {
        const results = [];
        for (const item of statements) results.push(await item.run());
        db.exec('COMMIT');
        return results;
      } catch (error) {
        db.exec('ROLLBACK');
        throw error;
      }
    }
  };
}

function fixture(users = ['alice', 'bob', 'carol']) {
  const db = new DatabaseSync(':memory:');
  db.exec(`CREATE TABLE vault_users (username TEXT PRIMARY KEY, auth_hash TEXT NOT NULL, vault_json TEXT NOT NULL, created_at TEXT, updated_at TEXT)`);
  for (const user of users) db.prepare('INSERT INTO vault_users VALUES (?, ?, ?, ?, ?)').run(user, HASH, '{}', 'x', 'x');
  return { db, env: { DB: d1(db) } };
}

test('invite codes are random, stable per user, and never contain the username', async () => {
  const { env } = fixture();
  const code = await referralCodeFor(env, 'alice', NOW);
  assert.match(code, /^[A-Z2-9]{8}$/);
  assert.equal(await referralCodeFor(env, 'alice', NOW), code, 'same code every time');
  assert.notEqual(await referralCodeFor(env, 'bob', NOW), code);
  assert.doesNotMatch(code, /ALICE/);
  assert.equal(normalizeReferralCode(' ab3dEf9h '), 'AB3DEF9H');
  assert.equal(normalizeReferralCode('alice'), '', 'too short / not a code');
  assert.equal(normalizeReferralCode('<script>'), '');
});

test('a friend who signs up with a link gets a month of Premium straight away', async () => {
  const { env } = fixture();
  const code = await referralCodeFor(env, 'alice', NOW);
  assert.equal(await applyReferralAtSignup(env, 'bob', code.toLowerCase(), NOW), true);

  const grant = await activeGrant(env, 'bob', NOW);
  assert.equal(grant.source, 'referred');
  assert.equal(grant.expiresAt, new Date(NOW + 30 * DAY).toISOString());

  const entitlement = await getEntitlement(env, 'bob', NOW);
  assert.equal(entitlement.plan, 'premium');
  assert.equal(entitlement.rewardOnly, true);
  assert.equal(entitlement.limit, 100);

  assert.equal(await applyReferralAtSignup(env, 'bob', code, NOW), false, 'only the first invite counts');
  assert.equal(await activeGrant(env, 'alice', NOW), null, 'the inviter waits until the friend uses it');
});

test('self-invites, unknown codes and junk do nothing', async () => {
  const { env } = fixture();
  const code = await referralCodeFor(env, 'alice', NOW);
  assert.equal(await applyReferralAtSignup(env, 'alice', code, NOW), false);
  assert.equal(await applyReferralAtSignup(env, 'bob', 'ZZZZZZZZ', NOW), false);
  assert.equal(await applyReferralAtSignup(env, 'bob', '', NOW), false);
  assert.equal(await applyReferralAtSignup(env, 'bob', { toString: () => 'x' }, NOW), false);
  assert.equal(await activeGrant(env, 'bob', NOW), null);
});

test('the inviter earns a month once the friend saves 3 logins, exactly once', async () => {
  const { env } = fixture();
  const code = await referralCodeFor(env, 'alice', NOW);
  await applyReferralAtSignup(env, 'bob', code, NOW);

  assert.equal(await maybeRewardReferrer(env, 'bob', 2, NOW), false);
  assert.equal(await activeGrant(env, 'alice', NOW), null);
  const results = await Promise.all([maybeRewardReferrer(env, 'bob', 3, NOW), maybeRewardReferrer(env, 'bob', 4, NOW)]);
  assert.deepEqual(results.filter(Boolean).length, 1, 'two saves at once pay one reward');
  assert.equal((await activeGrant(env, 'alice', NOW)).source, 'referral');
  assert.equal(await maybeRewardReferrer(env, 'bob', 9, NOW), false, 'already paid');

  const status = await rewardsStatus(env, 'alice', 'https://loginscout.com', NOW);
  assert.equal(status.invited, 1);
  assert.equal(status.monthsEarned, 1);
  assert.equal(status.link, `https://loginscout.com/signup?ref=${code}`);
});

test('a user with no rewards tables yet is unaffected (no crash, still Free)', async () => {
  const { env } = fixture();
  assert.equal(await maybeRewardReferrer(env, 'bob', 10, NOW), false);
  assert.equal((await getEntitlement(env, 'carol', NOW)).plan, 'free');
});

test('referral rewards are capped', async () => {
  const users = ['alice', ...Array.from({ length: REFERRER_MAX_REWARDS + 2 }, (_, i) => `friend${i}`)];
  const { env } = fixture(users);
  const code = await referralCodeFor(env, 'alice', NOW);
  let paid = 0;
  for (const friend of users.slice(1)) {
    await applyReferralAtSignup(env, friend, code, NOW);
    if (await maybeRewardReferrer(env, friend, 3, NOW)) paid += 1;
  }
  assert.equal(paid, REFERRER_MAX_REWARDS);
  const status = await rewardsStatus(env, 'alice', 'https://loginscout.com', NOW);
  assert.equal(status.invited, REFERRER_MAX_REWARDS + 2);
  assert.equal(status.monthsLeftToEarn, 0);
});

test('rewards stack and then run out', async () => {
  const { env } = fixture();
  await grantPremium(env, 'carol', 'referral', 30, NOW);
  const second = await grantPremium(env, 'carol', 'founding', 90, NOW);
  assert.equal(second.expiresAt, new Date(NOW + 120 * DAY).toISOString(), 'the second starts when the first ends');
  assert.ok(await activeGrant(env, 'carol', NOW + 119 * DAY));
  assert.equal(await activeGrant(env, 'carol', NOW + 121 * DAY), null);
});

test('founding feedback must be real, and becomes an admin support ticket', () => {
  assert.equal(cleanFoundingFeedback({ rating: 0, improve: 'x'.repeat(40) }).ok, false);
  assert.equal(cleanFoundingFeedback({ rating: 4, improve: 'ok' }).ok, false, 'one-word answers do not count');
  const good = cleanFoundingFeedback({ rating: 4, found: 'TikTok', useFor: 'Fortnite alts', improve: 'A browser extension would be great' });
  assert.equal(good.ok, true);
  const ticket = foundingFeedbackTicket(good.answers);
  assert.equal(ticket.category, 'complaint');
  assert.match(ticket.subject, /Founding member feedback · ★★★★☆/);
  assert.match(ticket.description, /TikTok[\s\S]*Fortnite alts[\s\S]*browser extension/);
});

test('the rewards API: status, founding claim once, and spot limit', async () => {
  const { db, env } = fixture();
  const call = (body) =>
    rewardsEndpoint({
      request: new Request('https://loginscout.com/api/rewards', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ username: 'alice', authHash: HASH, ...body })
      }),
      env
    });

  let response = await call({ action: 'status', authHash: 'd'.repeat(64) });
  assert.equal(response.status, 401, 'wrong PIN');

  response = await call({ action: 'status' });
  assert.equal(response.status, 200);
  const status = await response.json();
  assert.equal(status.founding.spotsLeft, FOUNDING_SPOTS);
  assert.equal(status.grant, null);

  response = await call({ action: 'founding', feedback: { rating: 5, improve: 'short' } });
  assert.equal(response.status, 400);

  const feedback = { rating: 5, found: 'Reddit', improve: 'Please add a browser extension for autofill' };
  response = await call({ action: 'founding', feedback });
  assert.equal(response.status, 200);
  const claimed = await response.json();
  assert.equal(claimed.grant.source, 'founding');
  assert.equal(claimed.status.founding.claimed, true);
  assert.equal(db.prepare(`SELECT COUNT(*) AS n FROM support_tickets WHERE user_id = 'alice'`).get().n, 1, 'admin can read it');
  assert.equal((await getEntitlement(env, 'alice', NOW)).plan, 'premium');

  response = await call({ action: 'founding', feedback });
  assert.equal(response.status, 409, 'once per person');

  for (let i = 0; i < FOUNDING_SPOTS; i += 1) await grantPremium(env, `filler${i}`, 'founding', 90);
  const bob = await rewardsEndpoint({
    request: new Request('https://loginscout.com/api/rewards', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ action: 'founding', username: 'bob', authHash: HASH, feedback })
    }),
    env
  });
  assert.equal(bob.status, 410, 'no spots left');
});

test('earned Premium never unlocks paid SMS numbers or sending email', () => {
  const burner = read('../functions/_shared/burner-quota.js');
  assert.match(burner, /const basePlan = entitlement\.rewardOnly \? 'free' : entitlement\.plan \|\| 'free';/);
  const mail = read('../functions/api/mail/temp.js');
  assert.match(mail, /if \(action === 'send'\) \{[\s\S]{0,500}if \(entitlement\.rewardOnly\)/);
});

test('signup sends the invite code, and the vault API applies and rewards it safely', () => {
  const session = read('../src/app/session/vault-session.js');
  assert.equal(session.match(/referral: readReferral\(\)/g)?.length, 3, 'every registration path');
  const vault = read('../functions/api/vault.js');
  const signup = read('../functions/_shared/vault-signup.js');
  assert.match(vault, /finishVaultSignup\(env, waitUntil, \{[\s\S]{0,200}referral: body\.referral/);
  assert.match(signup, /applyReferralAtSignup\(env, username, referral\)\.catch/);
  assert.match(vault, /maybeRewardReferrer\(env, username, accountCount\)\.catch/);
  const layout = read('../src/routes/+layout.svelte');
  assert.match(layout, /captureReferral\(\{ href: window\.location\.href \}\)/);
});

function memoryStorage() {
  const data = new Map();
  return { getItem: (k) => data.get(k) ?? null, setItem: (k, v) => data.set(k, String(v)), removeItem: (k) => data.delete(k) };
}

test('invite links are remembered for 30 days', () => {
  const storage = memoryStorage();
  assert.equal(referralCodeFromHref('https://loginscout.com/signup?ref=ab3def9h'), 'AB3DEF9H');
  assert.equal(referralCodeFromHref('https://loginscout.com/signup?ref=hi'), '');
  assert.equal(captureReferral({ href: 'https://loginscout.com/fortnite?ref=AB3DEF9H', storage, now: NOW }), 'AB3DEF9H');
  assert.equal(readReferral(storage, NOW + 29 * DAY), 'AB3DEF9H');
  assert.equal(readReferral(storage, NOW + 31 * DAY), '', 'expired');
  captureReferral({ href: 'https://loginscout.com/?ref=AB3DEF9H', storage, now: NOW });
  clearReferral(storage);
  assert.equal(readReferral(storage, NOW), '');
});
