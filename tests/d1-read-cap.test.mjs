import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import test from 'node:test';
import { ensureAdminOpsTables, listPermanentMailboxes } from '../functions/_shared/admin-ops.js';
import { ensureOnce } from '../functions/_shared/ensure-once.js';
import { cachedJson, etagFor, jsonWithEtag, memoryDelete, memoryGet, memorySet } from '../functions/_shared/short-cache.js';
import {
  ensureTempMailTables,
  latestMessagesForAddresses,
  summarizeMessagePreview
} from '../functions/_shared/temp-mail.js';
import { createSessionCookie } from '../functions/_shared/auth.js';
import { onRequestPost as adminPost } from '../functions/api/admin.js';
import { resetReadLimiter, setReadLimiterForTests } from '../functions/_shared/read-limiter.js';
import { ADMIN_POLL_MS, MAIL_POLL_MS, startVisiblePoll } from '../src/lib/visible-poll.js';

class D1TestDatabase {
  constructor() {
    this.database = new DatabaseSync(':memory:');
    this.statements = [];
  }
  prepare(sql) {
    const database = this.database;
    this.statements.push(String(sql));
    let values = [];
    return {
      bind(...next) {
        values = next;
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

function read(path) {
  return readFileSync(new URL(path, import.meta.url), 'utf8');
}

test('admin listPermanentMailboxes never COUNT(*)s temp_mail_messages', () => {
  const source = read('../functions/_shared/admin-ops.js');
  const start = source.indexOf('export async function listPermanentMailboxes');
  const end = source.indexOf('export async function ensurePermanentMailboxes');
  const fn = source.slice(start, end);
  assert.match(fn, /LIMIT \?/);
  assert.doesNotMatch(fn, /COUNT\(\*\)/);
  assert.match(fn, /latestMessagesForAddresses/);
});

test('user mailbox list never COUNT(*)s temp_mail_messages per poll', () => {
  const source = read('../functions/api/mail/temp.js');
  const start = source.indexOf('async function listMailboxesForUser');
  const end = source.indexOf('async function messagesForAddress');
  const fn = source.slice(start, end);
  assert.doesNotMatch(fn, /COUNT\(\*\)/);
  assert.match(fn, /latestMessagesForAddresses/);
});

test('schema ensure work is memoized and created_at/read_backfill stay off the poll path', async () => {
  const env = { DB: new D1TestDatabase() };
  await ensureTempMailTables(env);
  await ensureAdminOpsTables(env);
  const backfillReads = env.DB.statements.filter((sql) => /read_backfill/.test(sql)).length;
  const createdUpdates = env.DB.statements.filter((sql) =>
    /UPDATE admin_shared_accounts/.test(sql)
  ).length;
  assert.ok(backfillReads >= 1);
  assert.equal(createdUpdates, 1);

  await ensureTempMailTables(env);
  await ensureAdminOpsTables(env);
  assert.equal(env.DB.statements.filter((sql) => /read_backfill/.test(sql)).length, backfillReads);
  assert.equal(env.DB.statements.filter((sql) => /UPDATE admin_shared_accounts/.test(sql)).length, 1);
});

test('permanent mailbox list uses LIMIT previews instead of scanning every message', async () => {
  const env = { DB: new D1TestDatabase() };
  await ensureTempMailTables(env);
  const now = new Date().toISOString();
  const later = new Date(Date.now() + 86400000).toISOString();
  env.DB.database
    .prepare(
      'INSERT INTO temp_mailboxes (address,user_id,local_part,created_at,expires_at,is_active,kept,label,permanent) VALUES (?,?,?,?,?,0,1,?,1)'
    )
    .run('main@loginscout.com', 'owner', 'main', now, later, 'Main');
  const insert = env.DB.database.prepare(
    'INSERT INTO temp_mail_messages (id,address,user_id,from_addr,subject,body_text,code,received_at) VALUES (?,?,?,?,?,?,?,?)'
  );
  for (let i = 0; i < 80; i += 1) {
    insert.run(
      `m${i}`,
      'main@loginscout.com',
      'owner',
      'a@b.com',
      `Subject ${i}`,
      'body',
      i === 79 ? '123456' : null,
      new Date(Date.now() + i * 1000).toISOString()
    );
  }

  env.DB.statements.length = 0;
  const list = await listPermanentMailboxes(env);
  assert.equal(list.length, 1);
  assert.equal(list[0].messageCount, 20);
  assert.equal(list[0].messageCountCapped, true);
  assert.equal(list[0].latestCode, '123456');
  assert.ok(env.DB.statements.every((sql) => !/COUNT\(\*\)/.test(sql)));
  assert.ok(env.DB.statements.some((sql) => /LIMIT \?/.test(sql) && /temp_mail_messages/.test(sql)));
});

test('message previews only select lightweight columns', async () => {
  const env = { DB: new D1TestDatabase() };
  await ensureTempMailTables(env);
  const now = new Date().toISOString();
  env.DB.database
    .prepare(
      'INSERT INTO temp_mailboxes (address,user_id,local_part,created_at,expires_at,is_active,kept,label,permanent) VALUES (?,?,?,?,?,0,1,?,1)'
    )
    .run('main@loginscout.com', 'owner', 'main', now, now, 'Main');
  env.DB.database
    .prepare(
      'INSERT INTO temp_mail_messages (id,address,user_id,from_addr,subject,body_text,code,received_at) VALUES (?,?,?,?,?,?,?,?)'
    )
    .run('1', 'main@loginscout.com', 'owner', 'a@b.com', 'Hi', 'secret body', '999111', now);
  env.DB.statements.length = 0;
  const previews = await latestMessagesForAddresses(env, ['main@loginscout.com']);
  const sql = env.DB.statements.find((statement) => /FROM temp_mail_messages/.test(statement));
  assert.match(sql, /subject/);
  assert.doesNotMatch(sql, /body_html|body_text|attachments_json/);
  assert.equal(summarizeMessagePreview(previews.get('main@loginscout.com')).latestCode, '999111');
});

test('short cache is scoped per env and honors ETag 304', async () => {
  const envA = {};
  const envB = {};
  memorySet('k', 'a', 30_000, envA);
  memorySet('k', 'b', 30_000, envB);
  assert.equal(memoryGet('k', envA), 'a');
  assert.equal(memoryGet('k', envB), 'b');
  memoryDelete('k', envA);
  assert.equal(memoryGet('k', envA), undefined);
  assert.equal(memoryGet('k', envB), 'b');

  const body = { ok: true, n: 1 };
  const etag = await etagFor(body);
  const hit = await jsonWithEtag(new Request('https://example.test', { headers: { 'if-none-match': etag } }), body);
  assert.equal(hit.status, 304);
  assert.match(hit.headers.get('cache-control') || '', /no-store/);
  let computes = 0;
  const first = await cachedJson(new Request('https://example.test'), 'admin:x', async () => {
    computes += 1;
    return { ok: true };
  }, { env: envA });
  const second = await cachedJson(new Request('https://example.test', { headers: { 'if-none-match': first.headers.get('etag') } }), 'admin:x', async () => {
    computes += 1;
    return { ok: true };
  }, { env: envA });
  assert.equal(computes, 1);
  assert.equal(second.status, 304);
});

test('ensureOnce coalesces concurrent work and skips the second call', async () => {
  const env = {};
  let runs = 0;
  await Promise.all([
    ensureOnce(env, 'once', async () => {
      runs += 1;
    }),
    ensureOnce(env, 'once', async () => {
      runs += 1;
    })
  ]);
  await ensureOnce(env, 'once', async () => {
    runs += 1;
  });
  assert.equal(runs, 1);
});

test('visible poll pauses when hidden, skips overlap, and refreshes on focus', async () => {
  const listeners = {};
  let hidden = false;
  const timeouts = [];
  globalThis.document = {
    get hidden() {
      return hidden;
    },
    addEventListener(type, fn) {
      listeners[type] = fn;
    },
    removeEventListener(type, fn) {
      if (listeners[type] === fn) delete listeners[type];
    }
  };
  globalThis.window = {
    setTimeout(fn, ms) {
      const id = timeouts.length + 1;
      timeouts.push({ id, fn, ms });
      return id;
    },
    clearTimeout(id) {
      const index = timeouts.findIndex((item) => item.id === id);
      if (index >= 0) timeouts.splice(index, 1);
    },
    addEventListener(type, fn) {
      listeners[type] = fn;
    },
    removeEventListener(type, fn) {
      if (listeners[type] === fn) delete listeners[type];
    }
  };

  let release;
  let pending;
  let calls = 0;
  const stop = startVisiblePoll(
    () => {
      calls += 1;
      pending = new Promise((resolve) => {
        release = resolve;
      });
      return pending;
    },
    { intervalMs: 45_000 }
  );

  assert.equal(calls, 0);
  assert.match(String(ADMIN_POLL_MS), /45000/);
  assert.match(String(MAIL_POLL_MS), /30000/);
  timeouts[0].fn();
  assert.equal(calls, 1);
  timeouts.find((item) => item.fn)?.fn();
  assert.equal(calls, 1, 'in-flight tick must not overlap');
  release();
  await pending;

  hidden = true;
  listeners.visibilitychange();
  assert.equal(timeouts.length, 0);

  hidden = false;
  listeners.visibilitychange();
  assert.equal(calls, 2);
  stop();
});

test('schema_meta lets a new isolate skip CREATE/ALTER/backfill', async () => {
  const primed = { DB: new D1TestDatabase() };
  await ensureTempMailTables(primed);
  const version = primed.DB.database.prepare('SELECT value FROM schema_meta WHERE key = ?').get('temp-mail');
  assert.ok(Number(version.value) >= 3);

  const cold = { DB: new D1TestDatabase() };
  cold.DB.database.exec(
    `CREATE TABLE schema_meta (key TEXT PRIMARY KEY, value TEXT NOT NULL);
     INSERT INTO schema_meta VALUES ('temp-mail', '3');`
  );
  cold.DB.statements.length = 0;
  await ensureTempMailTables(cold);
  assert.ok(cold.DB.statements.every((sql) => !/CREATE TABLE IF NOT EXISTS temp_mailboxes/.test(sql)));
  assert.ok(cold.DB.statements.every((sql) => !/ALTER TABLE temp_mail/.test(sql)));
  assert.ok(cold.DB.statements.every((sql) => !/read_backfill/.test(sql)));
  assert.ok(cold.DB.statements.some((sql) => /schema_meta/.test(sql)));
});

test('admin poll reads return memory cache then 429 without touching D1', async () => {
  const env = { DB: new D1TestDatabase(), SESSION_SECRET: 'test-secret', ADMIN_EMAILS: 'owner@loginscout.com' };
  await ensureTempMailTables(env);
  env.DB.database.exec(`
    CREATE TABLE vault_users (username TEXT PRIMARY KEY, auth_hash TEXT, created_at TEXT, updated_at TEXT);
    CREATE TABLE vault_subscriptions (user_id TEXT, plan TEXT, status TEXT, stripe_customer_id TEXT, stripe_subscription_id TEXT, current_period_end TEXT, cancel_at_period_end INTEGER, updated_at TEXT);
    CREATE TABLE vault_usage (user_id TEXT, account_count INTEGER);
    CREATE TABLE burner_usage (user_id TEXT, period TEXT, buy_count INTEGER);
  `);
  const cookie = await createSessionCookie('owner@loginscout.com', env.SESSION_SECRET, { provider: 'google' });

  async function stats() {
    return adminPost({
      env,
      request: new Request('https://loginscout.com/api/admin', {
        method: 'POST',
        headers: { 'content-type': 'application/json', cookie: `av_session=${encodeURIComponent(cookie)}` },
        body: JSON.stringify({ action: 'stats' })
      })
    });
  }

  setReadLimiterForTests({ enforce: true, maxPerMinute: 1, minIntervalMs: 15_000 });
  try {
    const first = await stats();
    assert.equal(first.status, 200);
    env.DB.statements.length = 0;
    const cached = await stats();
    assert.equal(cached.status, 200);
    assert.equal(cached.headers.get('x-d1-cache'), 'HIT');
    assert.ok(env.DB.statements.every((sql) => !/FROM vault_users/.test(sql)));

    memoryDelete('admin:stats', env);
    const limited = await stats();
    assert.equal(limited.status, 429);
    const body = await limited.json();
    assert.equal(body.code, 'read_throttled');
    assert.ok(env.DB.statements.every((sql) => !/FROM vault_users/.test(sql)));
  } finally {
    resetReadLimiter(env);
  }
});

test('admin and mail clients poll slowly and pause when the tab is hidden', () => {
  const admin = read('../src/lib/redesign/screens/AdminScreen.svelte');
  assert.match(admin, /startVisiblePoll/);
  assert.match(admin, /ADMIN_POLL_MS/);
  assert.doesNotMatch(admin, /setInterval\(\(\) => \{\s*refreshMailboxesSilent/);
  assert.match(admin, /latest !== currentLatest/);
  assert.match(admin, /seedMailboxes: true/);
  assert.match(admin, /loadPermanent\(seedMailboxes\)/);

  const mail = read('../src/lib/redesign/screens/TempMailScreen.svelte');
  assert.match(mail, /MAIL_POLL_MS/);
  assert.match(mail, /startVisiblePoll/);

  const helper = read('../src/components/TempMailHelper.svelte');
  assert.match(helper, /MAIL_POLL_MS/);
  assert.doesNotMatch(helper, /4000/);

  const page = read('../src/components/TempMailPage.svelte');
  assert.match(page, /MAIL_POLL_MS/);

  const form = read('../src/lib/redesign/panels/AccountFormPanel.svelte');
  assert.match(form, /MAIL_POLL_MS/);

  const support = read('../src/lib/redesign/screens/AdminSupportScreen.svelte');
  assert.match(support, /SUPPORT_POLL_MS/);

  const summary = read('../src/lib/redesign/components/support/AdminSupportSummary.svelte');
  assert.match(summary, /startVisiblePoll/);
  assert.doesNotMatch(summary, /setInterval/);

  const adminApi = read('../functions/api/admin.js');
  assert.match(adminApi, /return await cachedOrThrottled/);
  assert.doesNotMatch(adminApi, /return cachedJson\(/);
  assert.match(adminApi, /ADMIN_READ_ACTIONS/);
  assert.match(adminApi, /admin:mailboxes:\$\{body\.limit/);

  const adminOps = read('../functions/_shared/admin-ops.js');
  const listFn = adminOps.slice(
    adminOps.indexOf('export async function listPermanentMailboxes'),
    adminOps.indexOf('export async function ensurePermanentMailboxes')
  );
  assert.match(listFn, /permanent = 1/);
  assert.doesNotMatch(listFn, /COALESCE\(permanent, 0\) = 1/);

  const schema = read('../schema.sql');
  assert.match(schema, /idx_temp_mail_messages_user_unread/);
  assert.match(schema, /idx_temp_mail_messages_address_unread/);

  const phone = read('../functions/_shared/phone-line.js');
  assert.match(phone, /ensureSchema\(env, SCHEMA_KEYS.phone/);
  const privateNumber = read('../src/lib/redesign/screens/PrivateNumberScreen.svelte');
  assert.match(privateNumber, /startVisiblePoll/);
  assert.match(privateNumber, /NUMBER_POLL_MS/);

  const mailboxUi = read('../src/lib/redesign/components/AdminMailbox.svelte');
  assert.match(mailboxUi, /formatMessageCount/);

  const tempApi = read('../functions/api/mail/temp.js');
  assert.match(tempApi, /MAIL_READ_ACTIONS/);
  assert.match(tempApi, /cachedOrThrottled/);

  const freeApi = read('../functions/api/mail/free.js');
  assert.match(freeApi, /if \(action !== 'create' && action !== 'adopt' && !owner\)/);

  const visible = read('../src/lib/visible-poll.js');
  assert.match(visible, /visibilitychange/);
  assert.match(visible, /inFlight/);
  assert.match(visible, /failures/);
});
