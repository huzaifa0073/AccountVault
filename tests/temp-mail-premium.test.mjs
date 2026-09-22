import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import test from 'node:test';
import { getEntitlement, isPaidPlan } from '../functions/_shared/billing.js';
import { onRequestPost } from '../functions/api/mail/temp.js';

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

const AUTH_HASH = 'a'.repeat(64);

function testEnv(extra = {}) {
  return { DB: new D1TestDatabase(), ...extra };
}

function createUser(env, username) {
  const id = String(username).trim().toLowerCase();
  env.DB.database.exec(
    `CREATE TABLE IF NOT EXISTS vault_users (username TEXT PRIMARY KEY, auth_hash TEXT NOT NULL);
     INSERT OR REPLACE INTO vault_users (username, auth_hash) VALUES ('${id}', '${AUTH_HASH}');`
  );
  return id;
}

async function grantPremium(env, userId) {
  await getEntitlement(env, userId);
  const periodEnd = Math.floor(Date.now() / 1000) + 60 * 60 * 24 * 30;
  const updatedAt = new Date().toISOString();
  env.DB.database
    .prepare(
      `INSERT INTO vault_subscriptions (
        user_id, stripe_customer_id, stripe_subscription_id, plan, status,
        current_period_end, cancel_at_period_end, updated_at
      ) VALUES (?, ?, ?, 'premium', 'active', ?, 0, ?)`
    )
    .run(userId, `cus_${userId}`, `sub_${userId}`, periodEnd, updatedAt);
}

async function tempMailRequest(env, { username, action, ...rest }) {
  return onRequestPost({
    request: new Request('https://vault.example/api/mail/temp', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ action, username, authHash: AUTH_HASH, ...rest })
    }),
    env
  });
}

function mailboxCount(env, userId) {
  const row = env.DB.database
    .prepare('SELECT COUNT(*) AS n FROM temp_mailboxes WHERE user_id = ?')
    .get(userId);
  return Number(row?.n || 0);
}

test('isPaidPlan treats Premium and Pro as paid', () => {
  assert.equal(isPaidPlan('free'), false);
  assert.equal(isPaidPlan('premium'), true);
  assert.equal(isPaidPlan('pro'), true);
  assert.equal(isPaidPlan(''), false);
});

test('Free users cannot create a LoginScout-issued disposable inbox', async () => {
  const env = testEnv();
  const username = createUser(env, 'free-user');

  const response = await tempMailRequest(env, { username, action: 'create', displayName: 'Free User' });
  const body = await response.json();

  assert.equal(response.status, 403);
  assert.equal(body.code, 'premium_required');
  assert.equal(body.premiumRequired, true);
  assert.match(String(body.error), /Premium is required/i);
  assert.equal(mailboxCount(env, username), 0);
});

test('Premium users can create a LoginScout-issued disposable inbox', async () => {
  const env = testEnv();
  const username = createUser(env, 'premium-user');
  await grantPremium(env, username);

  const response = await tempMailRequest(env, {
    username,
    action: 'create',
    displayName: 'Premium User'
  });
  const body = await response.json();

  assert.equal(response.status, 200);
  assert.equal(body.ready, true);
  assert.equal(body.premiumRequired, false);
  assert.equal(body.plan, 'premium');
  assert.match(String(body.mailbox?.address || ''), /@loginscout\.com$/);
  assert.equal(mailboxCount(env, username), 1);
});

test('complimentary Premium allowlist users can create a disposable inbox', async () => {
  const env = testEnv({ FREE_PREMIUM_ALLOWLIST: 'comped-user' });
  const username = createUser(env, 'comped-user');

  const response = await tempMailRequest(env, { username, action: 'create', displayName: 'Comped' });
  const body = await response.json();

  assert.equal(response.status, 200);
  assert.equal(body.premiumRequired, false);
  assert.ok(body.mailbox?.address);
});

test('removing a saved mailbox deletes its messages but preserves other inboxes', async () => {
  const env = testEnv();
  const username = createUser(env, 'mailbox-owner');
  createUser(env, 'another-user');
  await grantPremium(env, username);

  const first = await (await tempMailRequest(env, { username, action: 'create' })).json();
  const second = await (await tempMailRequest(env, { username, action: 'create' })).json();
  const address = first.mailbox.address;
  const otherAddress = second.mailbox.address;
  await tempMailRequest(env, { username, action: 'keep', address });
  env.DB.database.prepare(
    `INSERT INTO temp_mail_messages (id, address, user_id, from_addr, subject, body_text, received_at)
     VALUES (?, ?, ?, ?, ?, ?, ?)`
  ).run('mailbox-removal-message', address, username, 'sender@example.com', 'Code', '123456', new Date().toISOString());

  const unauthorized = await tempMailRequest(env, { username: 'another-user', action: 'delete', address });
  assert.equal(unauthorized.status, 404);
  assert.equal(mailboxCount(env, username), 2);

  const response = await tempMailRequest(env, { username, action: 'delete', address });
  const body = await response.json();
  assert.equal(response.status, 200);
  assert.equal(body.mailbox, null);
  assert.equal(body.unreadCount, 0);
  assert.deepEqual(body.mailboxes.map((box) => box.address), [otherAddress]);
  assert.equal(mailboxCount(env, username), 1);
  assert.equal(env.DB.database.prepare('SELECT COUNT(*) AS n FROM temp_mail_messages WHERE address = ?').get(address).n, 0);

  const repeated = await tempMailRequest(env, { username, action: 'delete', address });
  assert.equal(repeated.status, 404);
  assert.equal(mailboxCount(env, username), 1);
});

test('Free users can list existing inboxes and still cannot allocate a new one via claim', async () => {
  const env = testEnv();
  const username = createUser(env, 'free-user');
  await getEntitlement(env, username);

  const listed = await tempMailRequest(env, { username, action: 'list' });
  const listedBody = await listed.json();
  assert.equal(listed.status, 200);
  assert.equal(listedBody.ready, true);
  assert.equal(listedBody.premiumRequired, true);
  assert.equal(listedBody.mailbox, null);

  const now = new Date().toISOString();
  const expires = new Date(Date.now() + 60 * 60 * 1000).toISOString();
  const existingAddress = 'freeuser-kept@privatesolution.org';
  env.DB.database
    .prepare(
      `INSERT INTO temp_mailboxes
        (address, user_id, local_part, created_at, expires_at, is_active, kept, label)
       VALUES (?, ?, ?, ?, ?, 1, 1, ?)`
    )
    .run(existingAddress, username, 'freeuser-kept', now, expires, 'Legacy inbox');

  const claimedExisting = await tempMailRequest(env, {
    username,
    action: 'claim',
    address: existingAddress
  });
  const claimedExistingBody = await claimedExisting.json();
  assert.equal(claimedExisting.status, 200);
  assert.equal(claimedExistingBody.mailbox?.address, existingAddress);

  const claimedNew = await tempMailRequest(env, {
    username,
    action: 'claim',
    address: 'freeuserxyz@privatesolution.org'
  });
  const claimedNewBody = await claimedNew.json();
  assert.equal(claimedNew.status, 403);
  assert.equal(claimedNewBody.code, 'premium_required');
  assert.equal(mailboxCount(env, username), 1);
});

test('temp-mail UI hard-gates issued inboxes and leaves recovery/notes/MFA fields ungated', () => {
  const api = readFileSync(new URL('../functions/api/mail/temp.js', import.meta.url), 'utf8');
  const screen = readFileSync(
    new URL('../src/lib/redesign/screens/TempMailScreen.svelte', import.meta.url),
    'utf8'
  );
  const helper = readFileSync(new URL('../src/components/TempMailHelper.svelte', import.meta.url), 'utf8');
  const page = readFileSync(new URL('../src/components/TempMailPage.svelte', import.meta.url), 'utf8');
  const form = readFileSync(
    new URL('../src/lib/redesign/panels/AccountFormPanel.svelte', import.meta.url),
    'utf8'
  );
  const addPanel = readFileSync(new URL('../src/components/AddAccountPanel.svelte', import.meta.url), 'utf8');
  const mfa = readFileSync(new URL('../src/lib/redesign/screens/MfaScreen.svelte', import.meta.url), 'utf8');

  assert.match(api, /getEntitlement/);
  assert.match(api, /isPaidPlan/);
  assert.match(api, /premium_required/);
  assert.match(api, /if \(!paid\) return premiumRequiredResponse/);

  assert.match(screen, /paidPlan/);
  assert.match(screen, /premium_required/);
  assert.match(screen, /Upgrade to Premium/);
  assert.match(screen, /Private disposable inboxes are included with Premium/);
  assert.doesNotMatch(screen, /Unlock unlimited temp addresses with Premium/);

  assert.match(helper, /canCreate/);
  assert.match(helper, /onPremiumRequired/);
  assert.match(page, /paidPlan/);
  assert.match(page, /onUpgrade/);
  assert.match(form, /vault\.openUpgrade/);
  assert.match(form, /if \(enabled && !paidPlan\)/);
  assert.match(addPanel, /canCreateTempMail/);

  assert.match(form, /bind:value=\{form\.recovery\}/);
  assert.match(form, /bind:value=\{form\.notes\}/);
  assert.match(form, /placeholder="2FA app, backup codes, recovery email/);
  const recoveryIdx = form.indexOf('title="Recovery"');
  const notesIdx = form.indexOf('id="rd-form-notes"');
  assert.ok(recoveryIdx > 0);
  assert.ok(notesIdx > recoveryIdx);
  assert.doesNotMatch(form.slice(recoveryIdx, notesIdx + 400), /paidPlan/);
  assert.doesNotMatch(form.slice(notesIdx, notesIdx + 500), /paidPlan/);

  assert.match(mfa, /function addEntry/);
  assert.doesNotMatch(mfa, /if \(!paidPlan\)/);
  assert.match(addPanel, /bind:value=\{form\.recovery\}/);
});
