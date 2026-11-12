import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import test from 'node:test';
import { PLAN_DETAILS } from '../src/app/constants.js';
import { PREMIUM_YEARLY_TRIAL_DAYS, signupHrefFor } from '../src/lib/redesign/pricing.js';
import { createSessionCookie } from '../functions/_shared/auth.js';
import { PLAN_LIMITS } from '../functions/_shared/billing.js';
import { BURNER_MONTHLY_LIMITS } from '../functions/_shared/burner-quota.js';
import { PURGE_STEPS } from '../functions/_shared/account-deletion.js';
import { checkoutSessionParams } from '../functions/api/billing/checkout.js';
import { onRequestPost as vaultPost } from '../functions/api/vault.js';
import { onRequestGet as unsubscribeGet, onRequestPost as unsubscribePost } from '../functions/api/email/unsubscribe.js';
import {
  PREMIUM_ACCOUNT_LIMIT,
  PREMIUM_BURNER_QUOTA,
  PREMIUM_TRIAL_DAYS,
  SITE,
  WELCOME_APP_URL,
  WELCOME_EMAIL_ENABLED_VALUE,
  WELCOME_FROM,
  WELCOME_POSTAL_ADDRESS,
  YEARLY_CHECKOUT_PATH,
  YEARLY_CHECKOUT_URL,
  buildWelcomeEmail,
  hasEmailOptOut,
  maybeSendWelcomeEmail,
  recordEmailOptOut,
  signUnsubscribeToken,
  unsubscribeUrlFor,
  verifyUnsubscribeToken,
  welcomeEmailEnabled
} from '../functions/_shared/welcome-email.js';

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

const googleVault = {
  version: 1,
  keyMode: 'google',
  kdf: 'SERVER-MANAGED-RANDOM-KEY',
  cipher: 'AES-GCM-256',
  salt: 'c2FsdA==',
  iv: 'aXY=',
  ciphertext: 'Y2lwaGVydGV4dA=='
};

const pinVault = { salt: 'c2FsdA==', iv: 'aXY=', ciphertext: 'Ym9i' };

function testEnv(overrides = {}) {
  const db = new D1TestDatabase();
  db.database.exec(`
    CREATE TABLE vault_users (
      username TEXT PRIMARY KEY,
      auth_hash TEXT NOT NULL,
      vault_json TEXT NOT NULL,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );
  `);
  return {
    DB: db,
    SESSION_SECRET: 'test-secret',
    OUTBOUND_EMAIL_TEST_MODE: '1',
    ...overrides
  };
}

const REAL_POSTAL_ADDRESS = '123 Example St, Austin, TX 78701';

function sendingEnv(overrides = {}) {
  return testEnv({
    WELCOME_EMAIL_ENABLED: WELCOME_EMAIL_ENABLED_VALUE,
    WELCOME_POSTAL_ADDRESS: REAL_POSTAL_ADDRESS,
    ...overrides
  });
}

function welcomeRow(env, userId) {
  try {
    return env.DB.database.prepare('SELECT user_id, email FROM welcome_emails WHERE user_id = ?').get(userId);
  } catch (error) {
    if (String(error?.message || error).includes('no such table')) return undefined;
    throw error;
  }
}

const read = (rel) => readFileSync(new URL(`../${rel}`, import.meta.url), 'utf8');

test('Premium copy numbers match code constants (100 accounts, 1 burner, 3-day yearly trial)', () => {
  assert.equal(PLAN_LIMITS.premium, 100);
  assert.equal(PLAN_DETAILS.premium.limit, 100);
  assert.equal(BURNER_MONTHLY_LIMITS.premium, 1);
  assert.equal(BURNER_MONTHLY_LIMITS.free, 0);
  assert.equal(PREMIUM_YEARLY_TRIAL_DAYS, 3);
  assert.equal(PREMIUM_ACCOUNT_LIMIT, PLAN_LIMITS.premium);
  assert.equal(PREMIUM_BURNER_QUOTA, BURNER_MONTHLY_LIMITS.premium);
  assert.equal(PREMIUM_TRIAL_DAYS, PREMIUM_YEARLY_TRIAL_DAYS);
});

test('yearly checkout URL is the existing signup?plan=premium&interval=yearly flow', () => {
  assert.equal(signupHrefFor('premium', 'yearly'), '/signup?plan=premium&interval=yearly');
  assert.equal(YEARLY_CHECKOUT_PATH, '/signup?plan=premium&interval=yearly');
  assert.equal(YEARLY_CHECKOUT_URL, 'https://loginscout.com/signup?plan=premium&interval=yearly');

  const yearly = checkoutSessionParams({
    plan: 'premium',
    interval: 'yearly',
    priceId: 'price_year',
    origin: SITE,
    user: { userId: 'a@b.c', email: 'a@b.c' },
    current: null
  });
  assert.equal(yearly['subscription_data[trial_period_days]'], '3');

  const monthly = checkoutSessionParams({
    plan: 'premium',
    interval: 'monthly',
    priceId: 'price_month',
    origin: SITE,
    user: { userId: 'a@b.c', email: 'a@b.c' },
    current: null
  });
  assert.equal(monthly['subscription_data[trial_period_days]'], undefined);

  const auth = read('src/lib/redesign/screens/AuthScreen.svelte');
  assert.match(auth, /params\.get\('plan'\) === 'premium'/);
  assert.match(auth, /saveCheckoutIntent\(\{ plan: 'premium', interval:/);

  const library = read('src/lib/redesign/screens/LibraryScreen.svelte');
  assert.match(library, /vault\.beginCheckout\('premium', intent\.interval\)/);
});

test('welcome content: first action, Premium facts, yearly trial honesty, Free accuracy', () => {
  const unsub = 'https://loginscout.com/api/email/unsubscribe?token=test';
  const email = buildWelcomeEmail({ unsubscribeUrl: unsub });

  assert.equal(email.subject, 'Welcome to LoginScout');
  assert.equal(email.firstAction, 'Add your first gaming login');
  assert.equal(email.trialLabel, 'Start 3-day free trial');

  for (const body of [email.text, email.html]) {
    assert.match(body, /Add your first gaming login/);
    assert.match(body, /Start 3-day free trial/);
    assert.match(body, new RegExp(`Up to ${PREMIUM_ACCOUNT_LIMIT} accounts`));
    assert.doesNotMatch(body, /cloud sync/i, 'sync is on every plan, not a Premium extra');
    assert.match(body, /private temp inbox/i);
    assert.match(body, new RegExp(`${PREMIUM_BURNER_QUOTA} burner number per month`));
    assert.match(body, /Free vaults do not include a LoginScout-issued mailbox or burner SMS/);
    assert.match(body, /yearly Premium plan only/);
    assert.match(body, /asks for a card/);
    assert.match(body, /Cancel before it ends to avoid being charged/);
    assert.match(body, new RegExp(`${PREMIUM_TRIAL_DAYS}-day free trial`));
    assert.match(body, new RegExp(WELCOME_POSTAL_ADDRESS.replace(/[[\]]/g, '\\$&')));
    assert.doesNotMatch(body, /Free (vaults )?include.*(mailbox|burner)/i);
    assert.doesNotMatch(body, /your free .*mailbox/i);
  }

  assert.ok(email.html.includes(`href="${WELCOME_APP_URL}"`));
  assert.ok(email.html.includes(`href="${YEARLY_CHECKOUT_URL}"`));
  assert.ok(email.text.includes(WELCOME_APP_URL));
  assert.ok(email.text.includes(YEARLY_CHECKOUT_URL));
  assert.ok(email.html.includes(unsub));
  assert.ok(email.text.includes(unsub));
  assert.equal((email.html.match(/Add your first gaming login/g) || []).length, 1);
});

test('Google-only: PIN, Apple, Discord, Microsoft, and non-emails never send', async () => {
  for (const [provider, userId, email] of [
    ['pin', 'alice', 'alice'],
    ['apple', 'user@example.com', 'user@example.com'],
    ['discord', 'user@example.com', 'user@example.com'],
    ['microsoft', 'user@example.com', 'user@example.com'],
    ['google', 'alice', 'alice'],
    ['google', 'not-an-email', 'not-an-email']
  ]) {
    const env = testEnv();
    const result = await maybeSendWelcomeEmail(env, { userId, email, provider });
    assert.equal(result.sent, false, `${provider} ${userId}`);
    assert.ok(['not_google', 'no_email'].includes(result.reason), result.reason);
    assert.equal(env._welcomeEmails, undefined);
    assert.equal(welcomeRow(env, userId), undefined);
  }
});

test('sends once for a Google signup and records the welcome_emails row', async () => {
  const env = sendingEnv();
  const result = await maybeSendWelcomeEmail(env, {
    userId: 'Scout@Gmail.com',
    email: 'Scout@Gmail.com',
    provider: 'google'
  });
  assert.equal(result.sent, true);
  assert.equal(env._welcomeEmails.length, 1);
  assert.equal(env._welcomeEmails[0].from, WELCOME_FROM);
  assert.deepEqual(env._welcomeEmails[0].to, ['scout@gmail.com']);
  assert.match(env._welcomeEmails[0].html, /Add your first gaming login/);
  assert.match(env._welcomeEmails[0].text, /123 Example St, Austin, TX 78701/);
  assert.doesNotMatch(env._welcomeEmails[0].text, /\[PLACEHOLDER:/);
  assert.equal(welcomeRow(env, 'scout@gmail.com').email, 'scout@gmail.com');
});

test('idempotent: a second or concurrent send never calls Resend twice', async () => {
  const env = sendingEnv();
  const payload = { userId: 'owner@example.com', email: 'owner@example.com', provider: 'google' };
  const first = await maybeSendWelcomeEmail(env, payload);
  const second = await maybeSendWelcomeEmail(env, payload);
  assert.equal(first.sent, true);
  assert.equal(second.sent, false);
  assert.equal(second.reason, 'already_sent');
  assert.equal(env._welcomeEmails.length, 1);

  const raced = sendingEnv();
  const [a, b] = await Promise.all([
    maybeSendWelcomeEmail(raced, payload),
    maybeSendWelcomeEmail(raced, payload)
  ]);
  const sentCount = Number(a.sent) + Number(b.sent);
  assert.equal(sentCount, 1);
  assert.equal(raced._welcomeEmails.length, 1);
  assert.equal(
    raced.DB.database.prepare('SELECT COUNT(*) AS n FROM welcome_emails').get().n,
    1
  );
});

test('insert-before-send: a delivery failure still blocks a second send', async () => {
  const env = sendingEnv({
    MOCK_OUTBOUND_SENDER: async () => {
      throw new Error('resend down');
    }
  });
  const payload = { userId: 'owner@example.com', email: 'owner@example.com', provider: 'google' };
  const first = await maybeSendWelcomeEmail(env, payload);
  assert.equal(first.sent, false);
  assert.equal(first.reason, 'error');
  assert.ok(welcomeRow(env, 'owner@example.com'));

  env.MOCK_OUTBOUND_SENDER = async (mail) => {
    env._welcomeEmails = env._welcomeEmails || [];
    env._welcomeEmails.push(mail);
    return { ok: true };
  };
  const retry = await maybeSendWelcomeEmail(env, payload);
  assert.equal(retry.sent, false);
  assert.equal(retry.reason, 'already_sent');
  assert.equal(env._welcomeEmails, undefined);
});

test('opt-out is recorded and blocks welcome (and future marketing) mail', async () => {
  const env = sendingEnv();
  const userId = 'owner@example.com';
  assert.equal(await hasEmailOptOut(env, userId), false);
  assert.equal(await recordEmailOptOut(env, userId, userId, 'welcome'), true);
  assert.equal(await hasEmailOptOut(env, userId), true);

  const result = await maybeSendWelcomeEmail(env, { userId, email: userId, provider: 'google' });
  assert.equal(result.sent, false);
  assert.equal(result.reason, 'opted_out');
  assert.equal(env._welcomeEmails, undefined);
  assert.equal(welcomeRow(env, userId), undefined);
});

test('signed unsubscribe token endpoint records opt-out and is idempotent', async () => {
  const env = testEnv();
  const userId = 'owner@example.com';
  const token = await signUnsubscribeToken(env, userId);
  assert.equal(await verifyUnsubscribeToken(env, token), userId);
  assert.equal(await verifyUnsubscribeToken(env, 'nope'), null);
  assert.equal(await verifyUnsubscribeToken(env, `${token}x`), null);

  const url = `https://loginscout.com/api/email/unsubscribe?token=${encodeURIComponent(token)}`;
  const first = await unsubscribeGet({ request: new Request(url), env });
  assert.equal(first.status, 200);
  assert.match(await first.text(), /unsubscribed/i);
  assert.equal(await hasEmailOptOut(env, userId), true);

  const again = await unsubscribePost({
    request: new Request(url, { method: 'POST', body: 'List-Unsubscribe=One-Click' }),
    env
  });
  assert.equal(again.status, 200);
  assert.match(await again.text(), /already unsubscribed/i);

  const bad = await unsubscribeGet({
    request: new Request('https://loginscout.com/api/email/unsubscribe?token=bogus'),
    env
  });
  assert.equal(bad.status, 400);
});

test('welcome email includes a working unsubscribe URL for that user', async () => {
  const env = sendingEnv();
  await maybeSendWelcomeEmail(env, {
    userId: 'owner@example.com',
    email: 'owner@example.com',
    provider: 'google'
  });
  const mail = env._welcomeEmails[0];
  const match = mail.text.match(/https:\/\/loginscout\.com\/api\/email\/unsubscribe\?token=\S+/);
  assert.ok(match, 'plain text has unsubscribe URL');
  const link = match[0];
  assert.equal(link.startsWith(unsubscribeUrlFor(await signUnsubscribeToken(env, 'owner@example.com')).slice(0, 40)), true);

  const response = await unsubscribeGet({ request: new Request(link), env });
  assert.equal(response.status, 200);
  assert.equal(await hasEmailOptOut(env, 'owner@example.com'), true);
});

test('missing Resend config skips send without claiming the row', async () => {
  const env = sendingEnv({ OUTBOUND_EMAIL_TEST_MODE: '0' });
  delete env.OUTBOUND_EMAIL_TEST_MODE;
  const result = await maybeSendWelcomeEmail(env, {
    userId: 'owner@example.com',
    email: 'owner@example.com',
    provider: 'google'
  });
  assert.equal(result.sent, false);
  assert.equal(result.reason, 'not_configured');
  assert.equal(welcomeRow(env, 'owner@example.com'), undefined);
});

test('vault register fires welcome via waitUntil for Google only, without blocking signup', async () => {
  const env = sendingEnv();
  const cookie = await createSessionCookie('owner@example.com', env.SESSION_SECRET, { provider: 'google' });
  const pending = [];
  const register = await vaultPost({
    request: new Request('https://loginscout.com/api/vault', {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        origin: 'https://loginscout.com',
        cookie: `av_session=${encodeURIComponent(cookie)}`
      },
      body: JSON.stringify({ action: 'register', vault: googleVault, accountCount: 0 })
    }),
    env,
    waitUntil: (task) => pending.push(task)
  });
  assert.equal(register.status, 200);
  assert.equal((await register.json()).ok, true);
  assert.equal(pending.length, 1);
  await Promise.all(pending);
  assert.equal(env._welcomeEmails.length, 1);
  assert.deepEqual(env._welcomeEmails[0].to, ['owner@example.com']);

  const appleEnv = testEnv();
  const appleCookie = await createSessionCookie('apple@example.com', appleEnv.SESSION_SECRET, {
    provider: 'apple'
  });
  const applePending = [];
  const appleRegister = await vaultPost({
    request: new Request('https://loginscout.com/api/vault', {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        origin: 'https://loginscout.com',
        cookie: `av_session=${encodeURIComponent(appleCookie)}`
      },
      body: JSON.stringify({ action: 'register', vault: googleVault, accountCount: 0 })
    }),
    env: appleEnv,
    waitUntil: (task) => applePending.push(task)
  });
  assert.equal(appleRegister.status, 200);
  assert.equal(applePending.length, 0);
  assert.equal(appleEnv._welcomeEmails, undefined);

  const pinEnv = testEnv();
  const pinPending = [];
  const pinRegister = await vaultPost({
    request: new Request('https://loginscout.com/api/vault', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        action: 'register',
        username: 'alice',
        authHash: 'a'.repeat(64),
        vault: pinVault,
        accountCount: 0
      })
    }),
    env: pinEnv,
    waitUntil: (task) => pinPending.push(task)
  });
  assert.equal(pinRegister.status, 200);
  assert.equal(pinPending.length, 0);
  assert.equal(pinEnv._welcomeEmails, undefined);
});

test('signup still succeeds when the welcome send throws', async () => {
  const env = sendingEnv({
    MOCK_OUTBOUND_SENDER: async () => {
      throw new Error('boom');
    }
  });
  const cookie = await createSessionCookie('owner@example.com', env.SESSION_SECRET);
  const pending = [];
  const register = await vaultPost({
    request: new Request('https://loginscout.com/api/vault', {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        origin: 'https://loginscout.com',
        cookie: `av_session=${encodeURIComponent(cookie)}`
      },
      body: JSON.stringify({ action: 'register', vault: googleVault, accountCount: 0 })
    }),
    env,
    waitUntil: (task) => pending.push(task)
  });
  assert.equal(register.status, 200);
  await Promise.all(pending);
  assert.equal((await register.json()).ok, true);
  assert.ok(welcomeRow(env, 'owner@example.com'), 'row claimed even though send failed');
});

test('vault register uses waitUntil and does not await the send on the signup path', () => {
  const vault = read('functions/api/vault.js');
  const signup = read('functions/_shared/vault-signup.js');
  assert.match(vault, /finishVaultSignup\(env, waitUntil, /);
  assert.match(signup, /scheduleWelcomeEmail\(waitUntil, env/);
  assert.match(signup, /if \(provider === 'google'\)/);
  for (const source of [vault, signup]) {
    assert.doesNotMatch(source, /await scheduleWelcomeEmail/);
    assert.doesNotMatch(source, /await maybeSendWelcomeEmail/);
  }
});

test('WELCOME_EMAIL_ENABLED defaults off and only the exact string true turns sending on', async () => {
  assert.equal(WELCOME_EMAIL_ENABLED_VALUE, 'true');
  assert.equal(welcomeEmailEnabled({}), false);
  assert.equal(welcomeEmailEnabled({ WELCOME_EMAIL_ENABLED: '' }), false);
  assert.equal(welcomeEmailEnabled({ WELCOME_EMAIL_ENABLED: 'false' }), false);
  assert.equal(welcomeEmailEnabled({ WELCOME_EMAIL_ENABLED: 'TRUE' }), false);
  assert.equal(welcomeEmailEnabled({ WELCOME_EMAIL_ENABLED: '1' }), false);
  assert.equal(welcomeEmailEnabled({ WELCOME_EMAIL_ENABLED: 'true ' }), false);
  assert.equal(welcomeEmailEnabled({ WELCOME_EMAIL_ENABLED: 'true' }), true);

  const payload = { userId: 'owner@example.com', email: 'owner@example.com', provider: 'google' };
  for (const flag of [undefined, '', 'false', 'TRUE', '1', 'yes']) {
    const env = testEnv(flag === undefined ? {} : { WELCOME_EMAIL_ENABLED: flag, WELCOME_POSTAL_ADDRESS: REAL_POSTAL_ADDRESS });
    const result = await maybeSendWelcomeEmail(env, payload);
    assert.equal(result.sent, false, `flag ${JSON.stringify(flag)}`);
    assert.equal(result.reason, 'disabled', `flag ${JSON.stringify(flag)}`);
    assert.equal(env._welcomeEmails, undefined);
    assert.equal(welcomeRow(env, 'owner@example.com'), undefined);
  }
});

test('flag on with the placeholder postal address sends nothing', async () => {
  const payload = { userId: 'owner@example.com', email: 'owner@example.com', provider: 'google' };

  const unset = testEnv({ WELCOME_EMAIL_ENABLED: 'true' });
  const unsetResult = await maybeSendWelcomeEmail(unset, payload);
  assert.equal(unsetResult.sent, false);
  assert.equal(unsetResult.reason, 'no_postal_address');
  assert.equal(unset._welcomeEmails, undefined);
  assert.equal(welcomeRow(unset, 'owner@example.com'), undefined);

  const placeholder = testEnv({
    WELCOME_EMAIL_ENABLED: 'true',
    WELCOME_POSTAL_ADDRESS: WELCOME_POSTAL_ADDRESS
  });
  const placeholderResult = await maybeSendWelcomeEmail(placeholder, payload);
  assert.equal(placeholderResult.sent, false);
  assert.equal(placeholderResult.reason, 'no_postal_address');
  assert.equal(placeholder._welcomeEmails, undefined);
  assert.equal(welcomeRow(placeholder, 'owner@example.com'), undefined);

  const blank = testEnv({
    WELCOME_EMAIL_ENABLED: 'true',
    WELCOME_POSTAL_ADDRESS: '   '
  });
  const blankResult = await maybeSendWelcomeEmail(blank, payload);
  assert.equal(blankResult.sent, false);
  assert.equal(blankResult.reason, 'no_postal_address');
  assert.equal(welcomeRow(blank, 'owner@example.com'), undefined);
});

test('flag on with a real postal address sends', async () => {
  const env = sendingEnv();
  const result = await maybeSendWelcomeEmail(env, {
    userId: 'owner@example.com',
    email: 'owner@example.com',
    provider: 'google'
  });
  assert.equal(result.sent, true);
  assert.equal(env._welcomeEmails.length, 1);
  assert.match(env._welcomeEmails[0].text, /123 Example St, Austin, TX 78701/);
  assert.match(env._welcomeEmails[0].html, /123 Example St, Austin, TX 78701/);
  assert.doesNotMatch(env._welcomeEmails[0].text, /\[PLACEHOLDER:/);
  assert.ok(welcomeRow(env, 'owner@example.com'));
});

test('signup still succeeds with no email and no error when sending is off', async () => {
  const env = testEnv();
  const cookie = await createSessionCookie('owner@example.com', env.SESSION_SECRET, { provider: 'google' });
  const pending = [];
  const register = await vaultPost({
    request: new Request('https://loginscout.com/api/vault', {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        origin: 'https://loginscout.com',
        cookie: `av_session=${encodeURIComponent(cookie)}`
      },
      body: JSON.stringify({ action: 'register', vault: googleVault, accountCount: 0 })
    }),
    env,
    waitUntil: (task) => pending.push(task)
  });
  assert.equal(register.status, 200);
  const body = await register.json();
  assert.equal(body.ok, true);
  assert.equal(body.error, undefined);
  await Promise.all(pending);
  assert.equal(env._welcomeEmails, undefined);
  assert.equal(welcomeRow(env, 'owner@example.com'), undefined);
});

test('PURGE_STEPS covers welcome_emails and email_opt_outs; migration 0003 is additive', () => {
  const covered = new Set(PURGE_STEPS.flatMap((step) => step.needs));
  assert.ok(covered.has('welcome_emails'), 'welcome_emails must stay in PURGE_STEPS');
  assert.ok(covered.has('email_opt_outs'), 'email_opt_outs must stay in PURGE_STEPS');
  assert.match(read('functions/_shared/account-deletion.js'), /byUser\('welcome_emails'\)/);
  assert.match(read('functions/_shared/account-deletion.js'), /byUser\('email_opt_outs'\)/);

  const sql = read('migrations/0003_welcome_emails.sql');
  const sqlBody = sql
    .split('\n')
    .filter((line) => !line.trim().startsWith('--'))
    .join('\n');
  assert.match(sql, /CREATE TABLE IF NOT EXISTS welcome_emails/);
  assert.match(sql, /CREATE TABLE IF NOT EXISTS email_opt_outs/);
  assert.match(sql, /INSERT OR IGNORE INTO schema_meta/);
  assert.doesNotMatch(sqlBody, /\bDROP\b/i);
  assert.doesNotMatch(sqlBody, /\bALTER TABLE\b/i);

  const source = read('functions/_shared/welcome-email.js');
  assert.match(source, /String\(env\?\.WELCOME_EMAIL_ENABLED \?\? ''\) === WELCOME_EMAIL_ENABLED_VALUE/);
  assert.match(source, /if \(!welcomeEmailEnabled\(env\)\) return \{ sent: false, reason: 'disabled' \}/);
  assert.match(source, /if \(!welcomePostalAddressReady\(env\)\) return \{ sent: false, reason: 'no_postal_address' \}/);
});
