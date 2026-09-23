/**
 * Legacy @privatesolution.org inboxes stay exact after the @loginscout.com mint default.
 *
 * Receive set: functions/_shared/temp-mail.js (tempMailDomains, isTempMailAddress)
 * Inbound: workers/email-inbox/src/index.js and functions/api/mail/ingest.js
 * Exact open: functions/api/mail/temp.js claimMailbox / inbox
 *   src/lib/VaultAppProvider.svelte openTempMail
 *   src/lib/redesign/panels/AccountDetailPanel.svelte
 *   src/lib/redesign/screens/TempMailScreen.svelte
 * Saved address round-trip: src/app/accounts.js and src/lib/redesign/account-adapter.js
 */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import test from 'node:test';
import { onRequestPost as ingestMail } from '../functions/api/mail/ingest.js';
import { onRequestPost as tempMail } from '../functions/api/mail/temp.js';
import { getEntitlement } from '../functions/_shared/billing.js';
import {
  ensureTempMailTables,
  isTempMailAddress,
  normalizeRecipientAddress,
  tempMailDomain,
  tempMailDomains
} from '../functions/_shared/temp-mail.js';
import { normalizeAccount } from '../src/app/accounts.js';
import { toUiAccount, toVaultFields } from '../src/lib/redesign/account-adapter.js';
import emailInbox from '../workers/email-inbox/src/index.js';

const LEGACY = 'hatchenberg3sx29q@privatesolution.org';
const TWIN = 'hatchenberg3sx29q@loginscout.com';
const OTHER_LEGACY = 'loginscout315kzxj@privatesolution.org';
const AUTH_HASH = 'a'.repeat(64);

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

function testEnv() {
  return { DB: new D1TestDatabase(), MAIL_INGEST_SECRET: 'ingest-secret' };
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

function insertMailbox(env, { address, userId, active = 0 }) {
  const now = new Date().toISOString();
  const expires = new Date(Date.now() + 60 * 60 * 1000).toISOString();
  const local = address.split('@')[0];
  env.DB.database
    .prepare(
      `INSERT INTO temp_mailboxes
        (address, user_id, local_part, created_at, expires_at, is_active, kept, label)
       VALUES (?, ?, ?, ?, ?, ?, 1, ?)`
    )
    .run(address, userId, local, now, expires, active, 'Saved inbox');
}

function rowAddress(env, address) {
  return (
    env.DB.database.prepare('SELECT address FROM temp_mailboxes WHERE address = ?').get(address)?.address ||
    null
  );
}

async function tempMailRequest(env, { username, action, ...rest }) {
  return tempMail({
    request: new Request('https://loginscout.com/api/mail/temp', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ action, username, authHash: AUTH_HASH, ...rest })
    }),
    env
  });
}

function sliceBetween(source, startText, endText) {
  const start = source.indexOf(startText);
  const end = source.indexOf(endText, start + startText.length);
  assert.ok(start >= 0, startText);
  assert.ok(end > start, endText);
  return source.slice(start, end);
}

test('receive set keeps privatesolution.org and does not rewrite the hatchenberg address', () => {
  const env = {
    TEMP_MAIL_DOMAIN: 'loginscout.com',
    TEMP_MAIL_DOMAINS: 'loginscout.com'
  };
  const domains = tempMailDomains(env);
  assert.equal(tempMailDomain(env), 'loginscout.com');
  assert.ok(domains.includes('loginscout.com'));
  assert.ok(domains.includes('privatesolution.org'));
  assert.equal(isTempMailAddress(LEGACY, env), true);
  assert.equal(isTempMailAddress('Hatchenberg3sx29q@PrivateSolution.org', env), true);
  assert.equal(isTempMailAddress('hm-1@loginscout.com', env), true);
  assert.equal(isTempMailAddress('person@gmail.com', env), false);
  assert.equal(
    normalizeRecipientAddress('Epic <Hatchenberg3sx29q@PrivateSolution.org>'),
    LEGACY
  );
  assert.equal(normalizeRecipientAddress(LEGACY), LEGACY);
});

test('open and inbound honor hatchenberg3sx29q@privatesolution.org exactly', async () => {
  const env = testEnv();
  const username = createUser(env, 'hatchenberg');
  await grantPremium(env, username);
  await ensureTempMailTables(env);
  insertMailbox(env, { address: LEGACY, userId: username, active: 0 });
  insertMailbox(env, { address: OTHER_LEGACY, userId: username, active: 0 });

  const claimed = await tempMailRequest(env, { username, action: 'claim', address: LEGACY });
  const claimedBody = await claimed.json();
  assert.equal(claimed.status, 200);
  assert.equal(claimedBody.mailbox?.address, LEGACY);
  assert.equal(rowAddress(env, TWIN), null);
  assert.equal(rowAddress(env, LEGACY), LEGACY);

  const mixedCase = await tempMailRequest(env, {
    username,
    action: 'claim',
    address: 'Hatchenberg3sx29q@PrivateSolution.org'
  });
  const mixedBody = await mixedCase.json();
  assert.equal(mixedCase.status, 200);
  assert.equal(mixedBody.mailbox?.address, LEGACY);

  const other = await tempMailRequest(env, { username, action: 'inbox', address: OTHER_LEGACY });
  const otherBody = await other.json();
  assert.equal(other.status, 200);
  assert.equal(otherBody.mailbox?.address, OTHER_LEGACY);

  const created = await tempMailRequest(env, { username, action: 'create', displayName: 'Hatchenberg' });
  const createdBody = await created.json();
  assert.equal(created.status, 200);
  assert.match(createdBody.mailbox?.address || '', /@loginscout\.com$/);
  assert.notEqual(createdBody.mailbox?.address, LEGACY);
  assert.equal(rowAddress(env, LEGACY), LEGACY);
  assert.equal(rowAddress(env, TWIN), null);

  const opened = await tempMailRequest(env, { username, action: 'inbox', address: LEGACY });
  const openedBody = await opened.json();
  assert.equal(opened.status, 200);
  assert.equal(openedBody.mailbox?.address, LEGACY);
  assert.notEqual(openedBody.mailbox?.address, createdBody.mailbox.address);

  const ingested = await ingestMail({
    request: new Request('https://loginscout.com/api/mail/ingest', {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        authorization: 'Bearer ingest-secret'
      },
      body: JSON.stringify({
        to: ['Epic Games <Hatchenberg3sx29q@PrivateSolution.org>'],
        from: 'noreply@epicgames.com',
        subject: 'Your Fortnite code is 482913',
        text: 'Your verification code is 482913',
        id: 'legacy-ingest-1'
      })
    }),
    env
  });
  const ingestedBody = await ingested.json();
  assert.equal(ingested.status, 200);
  assert.equal(ingestedBody.address, LEGACY);
  assert.equal(ingestedBody.code, '482913');

  const rejected = [];
  await emailInbox.email(
    {
      to: 'Epic Games <Hatchenberg3sx29q@PrivateSolution.org>',
      from: 'noreply@epicgames.com',
      headers: new Headers({
        to: 'Epic Games <Hatchenberg3sx29q@PrivateSolution.org>',
        from: 'noreply@epicgames.com',
        subject: 'Your Fortnite code is 482913'
      }),
      raw: 'Your verification code is 482913',
      setReject(reason) {
        rejected.push(reason);
      }
    },
    env
  );
  assert.deepEqual(rejected, []);

  const stored = env.DB.database
    .prepare('SELECT DISTINCT address FROM temp_mail_messages ORDER BY address')
    .all()
    .map((row) => row.address);
  assert.deepEqual(stored, [LEGACY]);
  assert.equal(rowAddress(env, TWIN), null);
});

test('a missing legacy address is reopened on privatesolution.org, not minted as a loginscout twin', async () => {
  const env = testEnv();
  const username = createUser(env, 'hatchenberg');
  await grantPremium(env, username);
  await ensureTempMailTables(env);

  const claimed = await tempMailRequest(env, { username, action: 'claim', address: LEGACY });
  const body = await claimed.json();
  assert.equal(claimed.status, 200);
  assert.equal(body.mailbox?.address, LEGACY);
  assert.equal(rowAddress(env, TWIN), null);

  const intruder = createUser(env, 'different-user');
  const stolen = await tempMailRequest(env, {
    username: intruder,
    action: 'claim',
    address: LEGACY
  });
  assert.equal(stolen.status, 403);
  assert.equal(
    env.DB.database.prepare('SELECT user_id FROM temp_mailboxes WHERE address = ?').get(LEGACY)?.user_id,
    username
  );

  const unrelated = await tempMailRequest(env, {
    username,
    action: 'claim',
    address: 'loginscout315kzxj@privatesolution.org'
  });
  assert.equal(unrelated.status, 403);
  assert.equal(rowAddress(env, 'loginscout315kzxj@loginscout.com'), null);
  assert.equal(rowAddress(env, 'loginscout315kzxj@privatesolution.org'), null);

  env.DB.database
    .prepare(
      `INSERT INTO temp_mail_messages
        (id, address, user_id, from_addr, subject, body_text, received_at)
       VALUES (?, ?, ?, ?, ?, ?, ?)`
    )
    .run(
      'orphaned-foreign-message',
      OTHER_LEGACY,
      'another-user',
      'sender@example.com',
      'Legacy mail',
      'Keep me',
      new Date().toISOString()
    );

  const foreignMessage = await tempMailRequest(env, {
    username,
    action: 'claim',
    address: OTHER_LEGACY
  });
  assert.equal(foreignMessage.status, 403);
  assert.equal(rowAddress(env, OTHER_LEGACY), null);
  assert.equal(
    env.DB.database
      .prepare('SELECT user_id FROM temp_mail_messages WHERE id = ?')
      .get('orphaned-foreign-message')?.user_id,
    'another-user'
  );
});

test('Open temp mail passes the saved address through and does not swap domains', () => {
  const provider = readFileSync(new URL('../src/lib/VaultAppProvider.svelte', import.meta.url), 'utf8');
  const openTempMail = sliceBetween(provider, 'function openTempMail', 'function openSettings');
  assert.match(openTempMail, /String\(preferredAddress \|\| ''\)\.trim\(\)\.toLowerCase\(\)/);
  assert.doesNotMatch(openTempMail, /replace\(|split\(|loginscout\.com|privatesolution\.org/);

  const detail = readFileSync(
    new URL('../src/lib/redesign/panels/AccountDetailPanel.svelte', import.meta.url),
    'utf8'
  );
  assert.match(detail, /openTempMail\?\.\(account\.email\)/);
  const usesTempMail = detail.match(/usesTempMail = .+/);
  assert.ok(usesTempMail);
  assert.match(usesTempMail[0], /loginscout\\.com/);
  assert.match(usesTempMail[0], /privatesolution\\.org/);
  assert.doesNotMatch(detail, /replace\(/);

  const legacyDetail = readFileSync(
    new URL('../src/components/AccountDetailPanel.svelte', import.meta.url),
    'utf8'
  );
  assert.match(legacyDetail, /onOpenTempMail\(selectedAccount\.loginEmail\)/);
  assert.match(legacyDetail, /privatesolution\\.org/);

  const screen = readFileSync(
    new URL('../src/lib/redesign/screens/TempMailScreen.svelte', import.meta.url),
    'utf8'
  );
  const startSession = sliceBetween(screen, 'async function startSession', 'async function refreshInbox');
  assert.match(startSession, /reopenPreferredAddress\(target\)/);
  const reopenPreferred = sliceBetween(
    screen,
    'async function reopenPreferredAddress',
    'async function startSession'
  );
  assert.match(reopenPreferred, /tempMailApi\('claim',\s*\{\s*address\s*\}\)/);
  const refreshInbox = sliceBetween(screen, 'async function refreshInbox', 'async function createAddress');
  assert.match(refreshInbox, /address:\s*mailbox\?\.address \|\| preferredAddress \|\| undefined/);
  assert.doesNotMatch(startSession, /replace\(|loginscout\.com|privatesolution\.org/);
  assert.match(screen, /splitAddress\(box\.address\)/);

  const api = readFileSync(new URL('../functions/api/mail/temp.js', import.meta.url), 'utf8');
  const claimMailbox = sliceBetween(api, 'async function claimMailbox', 'export async function onRequestPost');
  assert.match(claimMailbox, /\.bind\(normalized,/);
  assert.doesNotMatch(claimMailbox, /tempMailDomain|loginscout\.com|`\$\{localPart\}@/);

  const worker = readFileSync(new URL('../workers/email-inbox/src/index.js', import.meta.url), 'utf8');
  const findMailbox = sliceBetween(worker, 'async function findMailbox', 'export default');
  assert.match(findMailbox, /WHERE address = \?/);
  assert.doesNotMatch(findMailbox, /loginscout\.com|tempMailDomain/);

  const shared = readFileSync(new URL('../functions/_shared/temp-mail.js', import.meta.url), 'utf8');
  assert.match(shared, /LEGACY_TEMP_MAIL_DOMAIN = 'privatesolution\.org'/);
  assert.match(shared, /LEGACY_TEMP_MAIL_DOMAIN/);
  const domainsFn = sliceBetween(shared, 'export function tempMailDomains', 'export async function ensureTempMailTables');
  assert.match(domainsFn, /LEGACY_TEMP_MAIL_DOMAIN/);
});

test('saved Fortnite login and recovery emails stay on the historical domain', () => {
  const account = normalizeAccount({
    id: 'fortnite-legacy',
    gameName: 'Fortnite',
    loginEmail: LEGACY,
    email: LEGACY,
    recovery: LEGACY,
    password: 'stored-secret'
  });
  assert.equal(account.loginEmail, LEGACY);
  assert.equal(account.email, LEGACY);
  assert.equal(account.recovery, LEGACY);

  const ui = toUiAccount(account);
  assert.equal(ui.email, LEGACY);
  assert.equal(ui.recovery, LEGACY);

  const saved = toVaultFields(ui);
  assert.equal(saved.loginEmail, LEGACY);
  assert.equal(saved.email, LEGACY);
  assert.equal(saved.recovery, LEGACY);
  assert.equal(saved.loginEmail.endsWith('@privatesolution.org'), true);
  assert.equal(saved.loginEmail.endsWith('@loginscout.com'), false);
});
