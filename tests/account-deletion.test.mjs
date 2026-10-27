import assert from 'node:assert/strict';
import { execSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import test from 'node:test';
import { PURGE_STEPS, deleteAccount } from '../functions/_shared/account-deletion.js';
import { createSessionCookie } from '../functions/_shared/auth.js';
import { onRequestPost as deleteEndpoint } from '../functions/api/account/delete.js';
import { deleteUserAsAdmin, onRequestPost as adminPost } from '../functions/api/admin.js';
import { isEndedForMissingAccount } from '../functions/api/billing/webhook.js';
import {
  ACCOUNT_DELETED_NOTICE_KEY,
  takeAccountDeletedNotice,
  wipeLocalAccountData
} from '../src/app/session/account-wipe.js';

const read = (path) => readFileSync(new URL(path, import.meta.url), 'utf8');

/** Minimal D1 over node:sqlite: prepare/bind/first/all/run and transactional batch. */
function d1(db) {
  const expand = (sql, args = []) => {
    const values = [];
    const rewritten = String(sql).replace(/\?(\d+)/g, (_, n) => {
      values.push(args[Number(n) - 1]);
      return '?';
    });
    return { sql: rewritten, values: values.length ? values : args };
  };
  const statement = (sql, args = []) => ({
    bind: (...next) => statement(sql, next),
    async first() {
      const q = expand(sql, args);
      return db.prepare(q.sql).get(...q.values) ?? null;
    },
    async all() {
      const q = expand(sql, args);
      return { results: db.prepare(q.sql).all(...q.values) };
    },
    async run() {
      const q = expand(sql, args);
      const info = db.prepare(q.sql).run(...q.values);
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

const SCHEMA = `
  CREATE TABLE vault_users (username TEXT PRIMARY KEY, auth_hash TEXT NOT NULL, vault_json TEXT NOT NULL, created_at TEXT, updated_at TEXT);
  CREATE TABLE vault_google_keys (user_id TEXT PRIMARY KEY, key TEXT);
  CREATE TABLE vault_subscriptions (user_id TEXT PRIMARY KEY, stripe_customer_id TEXT, stripe_subscription_id TEXT, plan TEXT, status TEXT);
  CREATE TABLE vault_usage (user_id TEXT PRIMARY KEY, account_count INTEGER);
  CREATE TABLE signup_sources (username TEXT PRIMARY KEY, source TEXT);
  CREATE TABLE admin_user_archive (user_id TEXT PRIMARY KEY);
  CREATE TABLE support_tickets (id INTEGER PRIMARY KEY, user_id TEXT NOT NULL, subject TEXT);
  CREATE TABLE support_messages (id TEXT PRIMARY KEY, ticket_id INTEGER NOT NULL, author_id TEXT, body TEXT);
  CREATE TABLE support_attachments (id TEXT PRIMARY KEY, owner_id TEXT NOT NULL, ticket_id INTEGER);
  CREATE TABLE support_attachment_chunks (attachment_id TEXT NOT NULL, idx INTEGER NOT NULL, data TEXT, PRIMARY KEY (attachment_id, idx));
  CREATE TABLE support_notifications (ticket_id INTEGER PRIMARY KEY, notified_at TEXT);
  CREATE TABLE temp_mailboxes (address TEXT PRIMARY KEY, user_id TEXT NOT NULL);
  CREATE TABLE temp_mail_messages (id TEXT PRIMARY KEY, address TEXT NOT NULL, user_id TEXT NOT NULL, subject TEXT);
  CREATE TABLE temp_mail_sent (id TEXT PRIMARY KEY, user_id TEXT NOT NULL, from_addr TEXT);
  CREATE TABLE free_temp_mail_claims (ip_hash TEXT, day TEXT, address TEXT NOT NULL, PRIMARY KEY (ip_hash, day));
  CREATE TABLE phone_number_subscriptions (user_id TEXT PRIMARY KEY, stripe_customer_id TEXT, status TEXT);
  CREATE TABLE phone_lines (id TEXT PRIMARY KEY, user_id TEXT NOT NULL, phone_number TEXT NOT NULL, provider_status TEXT, status TEXT, voice_credential_id TEXT NOT NULL DEFAULT '');
  CREATE TABLE phone_messages (id TEXT PRIMARY KEY, line_id TEXT, user_id TEXT NOT NULL);
  CREATE TABLE phone_calls (id TEXT PRIMARY KEY, line_id TEXT, user_id TEXT NOT NULL);
  CREATE TABLE phone_opt_outs (line_id TEXT NOT NULL, number TEXT);
  CREATE TABLE phone_usage (user_id TEXT NOT NULL, period TEXT);
  CREATE TABLE phone_rate_limits (user_id TEXT NOT NULL, bucket TEXT);
  CREATE TABLE phone_sms_recipients (user_id TEXT NOT NULL, number TEXT);
  CREATE TABLE burner_orders (order_id TEXT, user_id TEXT NOT NULL, PRIMARY KEY (order_id, user_id));
  CREATE TABLE burner_usage (user_id TEXT NOT NULL, period TEXT);
  CREATE TABLE burner_purchase_locks (user_id TEXT PRIMARY KEY);
  CREATE TABLE number_credits (user_id TEXT PRIMARY KEY, credits INTEGER);
  CREATE TABLE admin_number_orders (id TEXT PRIMARY KEY, user_id TEXT NOT NULL);
  CREATE TABLE assistant_rate_limits (bucket TEXT NOT NULL, window_start INTEGER NOT NULL, count INTEGER NOT NULL DEFAULT 0, PRIMARY KEY (bucket, window_start));
  CREATE TABLE welcome_emails (user_id TEXT PRIMARY KEY, email TEXT NOT NULL, sent_at TEXT NOT NULL);
  CREATE TABLE email_opt_outs (user_id TEXT PRIMARY KEY, email TEXT NOT NULL, opted_out_at TEXT NOT NULL, source TEXT NOT NULL DEFAULT 'welcome');
  CREATE TABLE pin_attempts (key TEXT PRIMARY KEY, failures INTEGER NOT NULL DEFAULT 0, last_failed_at INTEGER NOT NULL DEFAULT 0, locked_until INTEGER NOT NULL DEFAULT 0);
`;

const HASH = 'a'.repeat(64);

function seedUser(db, user, n) {
  const run = (sql, ...args) => db.prepare(sql).run(...args);
  run('INSERT INTO vault_users VALUES (?, ?, ?, ?, ?)', user, HASH, '{}', 'x', 'x');
  run('INSERT INTO vault_google_keys VALUES (?, ?)', user, 'k');
  run('INSERT INTO vault_subscriptions VALUES (?, ?, ?, ?, ?)', user, `cus_${user}`, `sub_${user}`, 'premium', 'active');
  run('INSERT INTO vault_usage VALUES (?, 3)', user);
  run('INSERT INTO signup_sources VALUES (?, ?)', user, 'google');
  run('INSERT INTO admin_user_archive VALUES (?)', user);
  run('INSERT INTO support_tickets VALUES (?, ?, ?)', n, user, 'help');
  run('INSERT INTO support_messages VALUES (?, ?, ?, ?)', `m${n}`, n, user, 'hi');
  run('INSERT INTO support_attachments VALUES (?, ?, ?)', `a${n}`, user, n);
  run('INSERT INTO support_attachment_chunks VALUES (?, 0, ?)', `a${n}`, 'data');
  run('INSERT INTO support_notifications VALUES (?, ?)', n, 'x');
  run('INSERT INTO temp_mailboxes VALUES (?, ?)', `${user}@loginscout.com`, user);
  run('INSERT INTO temp_mail_messages VALUES (?, ?, ?, ?)', `e${n}`, `${user}@loginscout.com`, user, 'code');
  run('INSERT INTO temp_mail_sent VALUES (?, ?, ?)', `s${n}`, user, `${user}@loginscout.com`);
  run('INSERT INTO free_temp_mail_claims VALUES (?, ?, ?)', `ip${n}`, 'd', `${user}@loginscout.com`);
  run('INSERT INTO phone_number_subscriptions VALUES (?, ?, ?)', user, `cus_${user}`, 'active');
  run('INSERT INTO phone_lines VALUES (?, ?, ?, ?, ?, ?)', `l${n}`, user, `+1555000000${n}`, 'success', 'active', `cred${n}`);
  run('INSERT INTO phone_messages VALUES (?, ?, ?)', `pm${n}`, `l${n}`, user);
  run('INSERT INTO phone_calls VALUES (?, ?, ?)', `pc${n}`, `l${n}`, user);
  run('INSERT INTO phone_opt_outs VALUES (?, ?)', `l${n}`, '+1999');
  run('INSERT INTO phone_usage VALUES (?, ?)', user, 'p');
  run('INSERT INTO phone_rate_limits VALUES (?, ?)', user, 'b');
  run('INSERT INTO phone_sms_recipients VALUES (?, ?)', user, '+1888');
  run('INSERT INTO burner_orders VALUES (?, ?)', `o${n}`, user);
  run('INSERT INTO burner_usage VALUES (?, ?)', user, 'p');
  run('INSERT INTO burner_purchase_locks VALUES (?)', user);
  run('INSERT INTO number_credits VALUES (?, 2)', user);
  run('INSERT INTO admin_number_orders VALUES (?, ?)', `n${n}`, user);
  run('INSERT INTO assistant_rate_limits VALUES (?, ?, ?)', `user:${user}`, 1_700_000_000_000, 4);
  run('INSERT INTO welcome_emails VALUES (?, ?, ?)', user, `${user}@example.com`, 'x');
  run('INSERT INTO email_opt_outs VALUES (?, ?, ?, ?)', user, `${user}@example.com`, 'x', 'welcome');
  // Same key shapes as pin-guard.js: user:<name>, pair:<name>|<ip>, and ip:<ip> (not tied to a user).
  run('INSERT INTO pin_attempts VALUES (?, 3, 1, 0)', `user:${user}`);
  run('INSERT INTO pin_attempts VALUES (?, 3, 1, 0)', `pair:${user}|10.0.0.${n}`);
  run('INSERT INTO pin_attempts VALUES (?, 3, 1, 0)', `ip:10.0.0.${n}`);
}

const TABLES = [...SCHEMA.matchAll(/CREATE TABLE (\w+)/g)].map((m) => m[1]);

function rowsMentioning(db, needle) {
  const counts = {};
  for (const table of TABLES) {
    const rows = db.prepare(`SELECT * FROM ${table}`).all();
    const n = rows.filter((row) => JSON.stringify(row).includes(needle)).length;
    if (n) counts[table] = n;
  }
  return counts;
}

function fixture() {
  const db = new DatabaseSync(':memory:');
  db.exec(SCHEMA);
  seedUser(db, 'alice', 1);
  seedUser(db, 'bob', 2);
  const calls = [];
  const stripe = async (method, path, params) => {
    calls.push(`${method} ${path}`);
    if (method === 'GET') {
      return {
        data: [
          { id: `sub_live_${params.customer}`, status: 'active' },
          { id: `sub_old_${params.customer}`, status: 'canceled' }
        ]
      };
    }
    return { id: path.split('/')[1], status: 'canceled' };
  };
  const released = [];
  const phoneProvider = () => ({
    async releaseNumber(number) {
      released.push(number);
      return true;
    },
    async deleteVoiceCredential(id) {
      released.push(`credential:${id}`);
      return true;
    }
  });
  return { db, env: { DB: d1(db) }, calls, stripe, released, phoneProvider };
}

test('deletion cancels live subscriptions, releases the number, and erases every row of that user only', async () => {
  const { db, env, calls, stripe, released, phoneProvider } = fixture();
  const before = rowsMentioning(db, 'bob');

  const result = await deleteAccount(env, 'Alice', { stripe, phoneProvider });

  assert.deepEqual(rowsMentioning(db, 'alice'), {}, 'nothing of alice survives');
  assert.equal(db.prepare('SELECT COUNT(*) AS n FROM support_attachment_chunks WHERE attachment_id = ?').get('a1').n, 0);
  assert.equal(db.prepare('SELECT COUNT(*) AS n FROM phone_opt_outs WHERE line_id = ?').get('l1').n, 0);
  assert.deepEqual(rowsMentioning(db, 'bob'), before, 'other users are untouched');
  assert.equal(db.prepare('SELECT COUNT(*) AS n FROM support_attachment_chunks').get().n, 1);

  assert.deepEqual(calls, ['GET subscriptions', 'DELETE subscriptions/sub_live_cus_alice'], 'one customer, only live subs');
  assert.deepEqual(result.cancelledSubscriptions, ['sub_live_cus_alice']);
  assert.deepEqual(released, ['credential:cred1', '+15550000001']);
  assert.equal(result.releasedNumbers, 1);
  assert.ok(result.rowsDeleted >= TABLES.length);
  assert.equal(db.prepare(`SELECT COUNT(*) AS n FROM assistant_rate_limits WHERE bucket = 'user:alice'`).get().n, 0);
  assert.equal(db.prepare(`SELECT COUNT(*) AS n FROM assistant_rate_limits WHERE bucket = 'user:bob'`).get().n, 1);
  assert.deepEqual(
    db.prepare('SELECT key FROM pin_attempts ORDER BY key').all().map((row) => row.key),
    ['ip:10.0.0.1', 'ip:10.0.0.2', 'pair:bob|10.0.0.2', 'user:bob'],
    "alice's PIN counters are gone; IP-only counters and bob's stay"
  );
});

test('PIN counter purge matches the whole username, not a prefix', async () => {
  const { db, env, stripe, phoneProvider } = fixture();
  db.prepare('INSERT INTO vault_users VALUES (?, ?, ?, ?, ?)').run('ali', HASH, '{}', 'x', 'x');
  const keys = ['user:ali', 'pair:ali|10.0.0.9', 'pair:ali|2001:db8::1', 'user:ali.x', 'pair:ali.x|10.0.0.9', 'ip:10.0.0.9'];
  for (const key of keys) db.prepare('INSERT INTO pin_attempts VALUES (?, 3, 1, 0)').run(key);

  await deleteAccount(env, ' ALI ', { stripe, phoneProvider });

  const left = new Set(db.prepare('SELECT key FROM pin_attempts').all().map((row) => row.key));
  for (const key of ['user:ali', 'pair:ali|10.0.0.9', 'pair:ali|2001:db8::1']) assert.ok(!left.has(key), `${key} deleted`);
  for (const key of ['user:ali.x', 'pair:ali.x|10.0.0.9', 'ip:10.0.0.9', 'user:alice', 'pair:alice|10.0.0.1']) {
    assert.ok(left.has(key), `${key} kept`);
  }
});

test('if Stripe fails nothing is released or deleted', async () => {
  const { db, env, released, phoneProvider } = fixture();
  const stripe = async () => {
    throw Object.assign(new Error('stripe down'), { status: 500 });
  };
  await assert.rejects(deleteAccount(env, 'alice', { stripe, phoneProvider }), (error) => {
    assert.equal(error.stage, 'billing');
    assert.match(error.message, /nothing was deleted/);
    return true;
  });
  assert.deepEqual(released, []);
  assert.equal(db.prepare('SELECT COUNT(*) AS n FROM vault_users WHERE username = ?').get('alice').n, 1);
});

test('if the number cannot be released the account stays', async () => {
  const { db, env, stripe } = fixture();
  const phoneProvider = () => ({
    async releaseNumber() {
      throw new Error('carrier down');
    }
  });
  await assert.rejects(deleteAccount(env, 'alice', { stripe, phoneProvider }), { stage: 'phone' });
  assert.equal(db.prepare('SELECT COUNT(*) AS n FROM temp_mail_messages WHERE user_id = ?').get('alice').n, 1);
});

test('the data purge is all-or-nothing', async () => {
  const { db, env, stripe, phoneProvider } = fixture();
  db.exec(`CREATE TRIGGER block BEFORE DELETE ON vault_users BEGIN SELECT RAISE(ABORT, 'boom'); END;`);
  await assert.rejects(deleteAccount(env, 'alice', { stripe, phoneProvider }), { stage: 'data' });
  assert.equal(db.prepare('SELECT COUNT(*) AS n FROM support_tickets WHERE user_id = ?').get('alice').n, 1, 'rolled back');
});

test('a free user on a database missing optional tables is still deleted', async () => {
  const db = new DatabaseSync(':memory:');
  db.exec(`CREATE TABLE vault_users (username TEXT PRIMARY KEY, auth_hash TEXT, vault_json TEXT, created_at TEXT, updated_at TEXT);`);
  db.prepare('INSERT INTO vault_users VALUES (?, ?, ?, ?, ?)').run('carol', HASH, '{}', 'x', 'x');
  const stripe = async () => assert.fail('no billing rows, no Stripe calls');
  const result = await deleteAccount({ DB: d1(db) }, 'carol', { stripe, phoneProvider: () => assert.fail() });
  assert.equal(result.rowsDeleted, 1);
  assert.equal(db.prepare('SELECT COUNT(*) AS n FROM vault_users').get().n, 0);
});

test('every table with a user column is covered by the purge', () => {
  const files = ['schema.sql', ...execSync('git ls-files functions').toString().trim().split('\n').filter((f) => f.endsWith('.js'))];
  const covered = new Set(PURGE_STEPS.flatMap((step) => step.needs));
  // admin_shared_accounts.username is a stored login, not an owner.
  const exempt = new Set(['admin_shared_accounts']);
  const missing = [];
  for (const file of files) {
    const source = read(`../${file}`);
    for (const match of source.matchAll(/CREATE TABLE IF NOT EXISTS (\w+)\s*\(([\s\S]*?)\n\s*\)/g)) {
      const [, table, body] = match;
      if (exempt.has(table) || covered.has(table)) continue;
      if (/^\s*(user_id|username|owner_id|referrer_id|referred_id)\s/m.test(body)) missing.push(`${table} (${file})`);
    }
  }
  assert.deepEqual(missing, [], 'add new user tables to PURGE_STEPS');

  const assistant = PURGE_STEPS.find((step) => step.needs.includes('assistant_rate_limits'));
  assert.ok(assistant, 'assistant_rate_limits must be in PURGE_STEPS');
  assert.match(assistant.sql, /DELETE FROM assistant_rate_limits/);
  assert.match(assistant.sql, /bucket = 'user:' \|\| \?1/);

  const pins = PURGE_STEPS.find((step) => step.needs.includes('pin_attempts'));
  assert.ok(pins, 'pin_attempts must be in PURGE_STEPS');
  assert.match(pins.sql, /DELETE FROM pin_attempts/);
  assert.match(read('../functions/_shared/pin-guard.js'), /pair: `\$\{prefix\}pair:\$\{username\}\|\$\{address\}`,\s+user: `\$\{prefix\}user:\$\{username\}`/, 'key shapes the purge relies on');
});

test('the endpoint needs DELETE, a valid PIN, and a same-site origin for cookie sessions', async () => {
  const { db, env, stripe } = fixture();
  const call = (body, headers = {}) =>
    deleteEndpoint({
      request: new Request('https://loginscout.com/api/account/delete', {
        method: 'POST',
        headers: { 'content-type': 'application/json', ...headers },
        body: JSON.stringify(body)
      }),
      env
    });

  let response = await call({ username: 'alice', authHash: HASH });
  assert.equal(response.status, 400);
  assert.equal((await response.json()).code, 'confirmation_required');

  response = await call({ confirm: 'DELETE', username: 'alice', authHash: HASH }, { origin: 'https://evil.example' });
  assert.equal(response.status, 403);

  response = await call({ confirm: 'DELETE', username: 'alice', authHash: 'b'.repeat(64) });
  assert.equal(response.status, 401);
  assert.equal(db.prepare('SELECT COUNT(*) AS n FROM vault_users WHERE username = ?').get('alice').n, 1);

  // A correct PIN reaches deletion; with no Stripe key configured the billing step refuses safely.
  response = await call({ confirm: 'DELETE', username: 'alice', authHash: HASH }, { origin: 'https://loginscout.com' });
  assert.equal(response.status, 502);
  assert.equal((await response.json()).code, 'delete_billing');
  assert.equal(db.prepare('SELECT COUNT(*) AS n FROM vault_users WHERE username = ?').get('alice').n, 1);
  void stripe;
});

const vaultRows = (db, user) => db.prepare('SELECT COUNT(*) AS n FROM vault_users WHERE username = ?').get(user).n;

test('admin deleteUser: Google admins only, typed confirmation, then the same full deletion', async () => {
  const { db, env, calls, stripe, released, phoneProvider } = fixture();
  const deps = { stripe, phoneProvider };
  const admin = { email: 'owner@gmail.com' };
  const bobBefore = rowsMentioning(db, 'bob');

  await assert.rejects(
    deleteUserAsAdmin(env, { ...admin, delegated: true }, { userId: 'alice', confirm: 'alice' }, deps),
    { status: 403, code: 'admin_forbidden' },
    'emergency password logins cannot delete accounts'
  );
  await assert.rejects(deleteUserAsAdmin(env, admin, { userId: 'alice', confirm: 'bob' }, deps), {
    status: 400,
    code: 'confirmation_required'
  });
  await assert.rejects(deleteUserAsAdmin(env, admin, { userId: '', confirm: '' }, deps), { status: 400 });
  await assert.rejects(
    deleteUserAsAdmin({ ...env, ADMIN_EMAILS: 'alice' }, admin, { userId: 'alice', confirm: 'alice' }, deps),
    { status: 400 },
    'admins are not deleted from the dashboard'
  );
  assert.deepEqual(calls, [], 'refused requests never reach Stripe');
  assert.equal(vaultRows(db, 'alice'), 1);

  const result = await deleteUserAsAdmin(env, admin, { userId: ' Alice ', confirm: 'alice' }, deps);
  assert.equal(result.userId, 'alice');
  assert.deepEqual(result.cancelledSubscriptions, ['sub_live_cus_alice']);
  assert.deepEqual(released, ['credential:cred1', '+15550000001']);
  assert.deepEqual(rowsMentioning(db, 'alice'), {}, 'same purge as self-service deletion');
  assert.deepEqual(rowsMentioning(db, 'bob'), bobBefore);

  await assert.rejects(deleteUserAsAdmin(env, admin, { userId: 'alice', confirm: 'alice' }, deps), { status: 404 });
});

test('admin API deleteUser is admin-only and calls deleteAccount', async () => {
  const { db, env } = fixture();
  Object.assign(env, { SESSION_SECRET: 'test-secret', ADMIN_EMAILS: 'owner@gmail.com' });
  db.prepare('INSERT INTO vault_users VALUES (?, ?, ?, ?, ?)').run('carol', HASH, '{}', 'x', 'x');

  const call = async (body, email, origin = 'https://loginscout.com') => {
    const headers = { 'content-type': 'application/json' };
    if (origin) headers.origin = origin;
    if (email) {
      const session = await createSessionCookie(email, env.SESSION_SECRET, { provider: 'google' });
      headers.cookie = `av_session=${encodeURIComponent(session)}`;
    }
    const response = await adminPost({
      request: new Request('https://loginscout.com/api/admin', {
        method: 'POST',
        headers,
        body: JSON.stringify({ action: 'deleteUser', ...body })
      }),
      env
    });
    return { status: response.status, data: await response.json() };
  };

  assert.equal((await call({ userId: 'carol', confirm: 'carol' })).status, 401);
  assert.equal((await call({ userId: 'carol', confirm: 'carol' }, 'someone@gmail.com')).status, 403);
  assert.equal((await call({ userId: 'carol' }, 'owner@gmail.com')).status, 400, 'confirm is required');
  const crossSite = await call({ userId: 'carol', confirm: 'carol' }, 'owner@gmail.com', 'https://evil.example');
  assert.equal(crossSite.status, 403, 'another site cannot use the admin cookie to delete');
  assert.equal(crossSite.data.error, 'Account deletion must be requested from LoginScout itself.');
  assert.equal((await call({ userId: 'carol', confirm: 'carol' }, 'owner@gmail.com', '')).status, 403, 'no Origin header');
  assert.equal(vaultRows(db, 'carol'), 1);

  const ok = await call({ userId: 'carol', confirm: 'carol' }, 'owner@gmail.com');
  assert.equal(ok.status, 200);
  assert.equal(ok.data.deleted.userId, 'carol');
  assert.ok(ok.data.deleted.rowsDeleted >= 1);
  assert.equal(vaultRows(db, 'carol'), 0);
  assert.equal(vaultRows(db, 'alice'), 1, 'other users untouched');

  // A paying user reaches deleteAccount's billing step; with no Stripe key nothing is deleted.
  const billing = await call({ userId: 'alice', confirm: 'alice' }, 'owner@gmail.com');
  assert.equal(billing.status, 502);
  assert.equal(vaultRows(db, 'alice'), 1);

  const ui = read('../src/lib/redesign/components/AdminUserList.svelte');
  assert.match(ui, /deleteTyped\.trim\(\)\.toLowerCase\(\) === deleteTarget\.toLowerCase\(\)/, 'UI asks for the username again');
  assert.match(read('../src/lib/redesign/screens/AdminScreen.svelte'), /adminApi\('deleteUser', \{ userId, confirm \}\)/);
  assert.match(
    read('../src/lib/redesign/screens/AdminScreen.svelte'),
    /ondelete=\{adminDelegated \? null : deleteUser\}/,
    'emergency password logins do not see Delete'
  );
  assert.match(ui, /export let ondelete = null;/);
  assert.match(ui, /\{#if ondelete && !user\.isAdmin\}<Button size="sm" variant="danger"/, 'no Delete on admin rows');
  assert.match(read('../functions/api/admin.js'), /isAdmin: isAdminIdentity\(env, row\.user_id\)/);
});

test('Stripe webhooks do not recreate billing rows for deleted accounts', async () => {
  const { db, env } = fixture();
  db.prepare('DELETE FROM vault_users WHERE username = ?').run('alice');
  const deleted = { type: 'customer.subscription.deleted' };
  const updated = { type: 'customer.subscription.updated' };
  assert.equal(await isEndedForMissingAccount(env, deleted, { userId: 'alice', status: 'canceled' }), true);
  assert.equal(await isEndedForMissingAccount(env, deleted, { userId: 'bob', status: 'canceled' }), false, 'bob still exists');
  assert.equal(await isEndedForMissingAccount(env, updated, { userId: 'alice', status: 'active' }), false);
  const webhook = read('../functions/api/billing/webhook.js');
  assert.match(webhook, /if \(values\.userId && \(await isEndedForMissingAccount\(env, event, values\)\)\) \{[\s\S]*?DELETE FROM \$\{table\} WHERE user_id = \?/);
});

function memoryStorage(initial = {}) {
  const data = new Map(Object.entries(initial));
  return {
    data,
    getItem: (key) => (data.has(key) ? data.get(key) : null),
    setItem: (key, value) => data.set(key, String(value)),
    removeItem: (key) => data.delete(key)
  };
}

test('this browser forgets the account but keeps device preferences', () => {
  const local = memoryStorage({
    'account-vault.encrypted.v1': 'vault',
    'account-vault.username.v1': 'alice',
    'account-vault.mfa.v1': '[]',
    'account-vault.notes.v1': '[]',
    'account-vault.theme.v1': 'dark',
    'account-vault.appearance.v1': '{}',
    'account-vault.profile-cache.v1': JSON.stringify({ alice: { displayName: 'A' }, bob: { displayName: 'B' } })
  });
  const session = memoryStorage({ 'account-vault.session-pin.v1': '1234', 'account-vault.session-auth.v1': HASH });
  wipeLocalAccountData({ local, session, usernames: ['alice'] });
  assert.deepEqual(
    [...local.data.keys()].sort(),
    ['account-vault.appearance.v1', 'account-vault.profile-cache.v1', 'account-vault.theme.v1']
  );
  assert.deepEqual(Object.keys(JSON.parse(local.getItem('account-vault.profile-cache.v1'))), ['bob']);
  assert.equal(session.getItem('account-vault.session-pin.v1'), null);
  assert.equal(takeAccountDeletedNotice(session), true);
  assert.equal(takeAccountDeletedNotice(session), false, 'shown once');
  assert.equal(session.getItem(ACCOUNT_DELETED_NOTICE_KEY), null);
});

const dialogSource = () => read('../src/lib/redesign/panels/DeleteAccountDialog.svelte');

test('the app asks for the PIN and DELETE, stops pending saves, and offers a backup first', () => {
  const session = read('../src/app/session/vault-session.js');
  assert.match(session, /async function deleteUserAccount\(\{ pinCode = '', confirmation = '' \} = \{\}\)/);
  assert.match(session, /^    deleteUserAccount,$/m);
  const provider = read('../src/lib/VaultAppProvider.svelte');
  assert.equal(provider.match(/^    deleteUserAccount,$/gm)?.length, 2, 'taken from the session and put on the context');
  assert.match(dialogSource(), /vault\.deleteUserAccount\(\{ pinCode: pin, confirmation \}\)/);
  assert.match(session, /clearTimeout\(accountSaveTimer\);[\s\S]*?await vaultWriteQueue\.catch/);
  assert.match(session, /fetch\('\/api\/account\/delete'/);
  const dialog = read('../src/lib/redesign/panels/DeleteAccountDialog.svelte');
  assert.match(dialog, /confirmation\.trim\(\) === 'DELETE'/);
  assert.match(dialog, /vault\.exportEncryptedBackup\(\)/);
  assert.match(dialog, /\{#if !googleAccount\}[\s\S]*?Your PIN/);
  const settings = read('../src/lib/redesign/screens/SettingsScreen.svelte');
  assert.match(settings, /<DeleteAccountDialog\s+bind:open=\{deleteOpen\}/);
});
