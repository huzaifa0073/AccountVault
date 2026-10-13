import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import test from 'node:test';
import { ensurePermanentMailboxes, listPermanentMailboxes, loadPermanentInbox, markPermanentRead } from '../functions/_shared/admin-ops.js';
import {
  ADMIN_D1_READS_PER_MINUTE,
  cachedOrThrottled,
  resetReadLimiter,
  setReadLimiterForTests
} from '../functions/_shared/read-limiter.js';
import { memoryDelete } from '../functions/_shared/short-cache.js';
import { ensureTempMailTables } from '../functions/_shared/temp-mail.js';

const read = (path) => readFileSync(new URL(path, import.meta.url), 'utf8');

function d1() {
  const database = new DatabaseSync(':memory:');
  const statement = (sql, values = []) => ({
    bind: (...next) => statement(sql, next),
    first: async () => database.prepare(sql).get(...values) || null,
    all: async () => ({ results: database.prepare(sql).all(...values) }),
    run: async () => ({ meta: { changes: Number(database.prepare(sql).run(...values).changes || 0) } })
  });
  return {
    database,
    prepare: (sql) => statement(sql),
    async batch(list) {
      const out = [];
      for (const item of list) out.push(await item.run());
      return out;
    }
  };
}

const request = () => new Request('https://loginscout.com/api/admin', { method: 'POST', headers: { 'cf-connecting-ip': '1.2.3.4' } });

function read429(env, cacheKey, compute, opts = {}) {
  return cachedOrThrottled(request(), env, {
    cacheKey,
    identity: 'admin@x|1.2.3.4',
    family: 'admin',
    action: 'permanentInbox',
    ttlMs: 20_000,
    minIntervalMs: 5_000,
    maxPerMinute: ADMIN_D1_READS_PER_MINUTE,
    ...opts
  }, compute);
}

test('a full dashboard load plus quick mailbox switching is never throttled', async () => {
  const env = {};
  setReadLimiterForTests({ enforce: true });
  try {
    // ~12 dashboard reads, then switching between 8 mailboxes, twice.
    const keys = [
      ...['listUsers', 'listPermanentMailboxes', 'listSharedAccounts', 'numberCredits', 'numberCatalog', 'listNumbers', 'growth', 'signupSources', 'supportUnread', 'supportTickets', 'outboundStatus', 'stats'].map((k) => `admin:${k}`),
      ...Array.from({ length: 16 }, (_, i) => `admin:inbox:box${i % 8}@loginscout.com:50:0`)
    ];
    for (const key of keys) {
      const response = await read429(env, key, async () => ({ ok: true, key }));
      assert.equal(response.status, 200, key);
    }
  } finally {
    resetReadLimiter(env);
  }
});

test('the per-action interval no longer blocks a *different* mailbox', async () => {
  const env = {};
  setReadLimiterForTests({ enforce: true, minIntervalMs: 15_000, maxPerMinute: 60 });
  try {
    assert.equal((await read429(env, 'admin:inbox:a', async () => ({ box: 'a' }))).status, 200);
    // Old limiter: 429 "Slow down." because the *action* was read <15s ago.
    const other = await read429(env, 'admin:inbox:b', async () => ({ box: 'b' }));
    assert.equal(other.status, 200);
    assert.deepEqual(await other.json(), { box: 'b' });
  } finally {
    resetReadLimiter(env);
  }
});

test('over the runaway backstop, the last answer is served instead of an error', async () => {
  const env = {};
  setReadLimiterForTests({ enforce: true, maxPerMinute: 1, minIntervalMs: 1 });
  try {
    let computes = 0;
    const compute = async () => ({ n: ++computes });
    assert.equal((await read429(env, 'admin:inbox:a', compute, { ttlMs: 1 })).status, 200);
    await new Promise((r) => setTimeout(r, 5));
    const stale = await read429(env, 'admin:inbox:a', compute, { ttlMs: 1 });
    assert.equal(stale.status, 200);
    assert.equal(stale.headers.get('x-d1-cache'), 'STALE');
    assert.equal(computes, 1, 'no extra D1 work');
    // Nothing to fall back on (a write busted it): then, and only then, 429.
    memoryDelete('admin:inbox:', env);
    assert.equal((await read429(env, 'admin:inbox:a', compute)).status, 429);
  } finally {
    resetReadLimiter(env);
  }
});

test('admin mailbox read state lives on the server and only touches permanent inboxes', async () => {
  const DB = d1();
  const env = { DB, PERMANENT_MAILBOX_LOCALS: 'support,hello' };
  await ensureTempMailTables(env);
  await ensurePermanentMailboxes(env, 'owner@loginscout.com');
  DB.database.exec(`INSERT INTO temp_mailboxes (address, user_id, local_part, created_at, expires_at, permanent) VALUES ('user-1@loginscout.com', 'someone', 'user-1', 'x', '2999-01-01', 0)`);
  const put = (id, address, read_at = null) =>
    DB.database.prepare(`INSERT INTO temp_mail_messages (id, address, user_id, from_addr, subject, body_text, received_at, read_at) VALUES (?, ?, 'u', 'a@b.c', 's', 'b', ?, ?)`).run(id, address, new Date(Date.now() - Number(id.slice(1)) * 1000).toISOString(), read_at);
  put('m1', 'support@loginscout.com');
  put('m2', 'support@loginscout.com');
  put('m3', 'hello@loginscout.com', 'earlier');
  put('m4', 'user-1@loginscout.com');

  const counts = async () => Object.fromEntries((await listPermanentMailboxes(env)).map((box) => [box.label, box.unreadCount]));
  assert.deepEqual(await counts(), { hello: 0, support: 2 });
  const inbox = await loadPermanentInbox(env, 'support@loginscout.com');
  assert.deepEqual(inbox.messages.map((m) => m.unread), [true, true], 'inbox carries real read state');

  assert.deepEqual(await markPermanentRead(env, { address: 'support@loginscout.com', messageId: 'm1' }), { marked: 1 });
  assert.deepEqual(await counts(), { hello: 0, support: 1 });
  await markPermanentRead(env, {});
  assert.deepEqual(await counts(), { hello: 0, support: 0 });
  const userMail = DB.database.prepare(`SELECT read_at FROM temp_mail_messages WHERE id = 'm4'`).get();
  assert.equal(userMail.read_at, null, "a customer's temp mail is never touched by admin mark-all");
});

test('the admin page opens as soon as access is confirmed and nothing can hang it', () => {
  const screen = read('../src/lib/redesign/screens/AdminScreen.svelte');
  assert.match(screen, /phase = 'ready';\s*void loadDashboard\(\);/, 'dashboard shows before sections load');
  assert.match(screen, /const ADMIN_TIMEOUT_MS = 20_000;/);
  assert.match(screen, /signal: controller\.signal/);
  assert.match(screen, /if \(response\.status === 304\) \{\s*const body = adminBodies\.get\(cacheKey\);/, '304 returns the cached body');
  assert.match(screen, /\{:else if phase === 'error'\}[\s\S]*?Try again/);
  assert.match(screen, /const cached = inboxCache\.get\(next\);/, 'switching shows the cached inbox instantly');
  assert.match(screen, /adminApi\('markPermanentRead'/);
  const mailbox = read('../src/lib/redesign/components/AdminMailbox.svelte');
  assert.doesNotMatch(mailbox, /loadReadMap|persistReadMap/, 'no browser-only read state');
  assert.match(mailbox, /class="mail-switcher"/);
});

test('5sim can never hold a request open', () => {
  const fivesim = read('../functions/_shared/fivesim.js');
  assert.match(fivesim, /const timer = setTimeout\(\(\) => controller\.abort\(\), timeoutMs\);/);
  const ops = read('../functions/_shared/admin-ops.js');
  assert.match(ops, /memoryGet\('fivesim:countries', env\)/);
});

test('temp mail ignores answers for an inbox the user already left', () => {
  const screen = read('../src/lib/redesign/screens/TempMailScreen.svelte');
  assert.doesNotMatch(screen, /if \(!address \|\| busy\) return;/, 'switching is never ignored');
  assert.match(screen, /if \(generation !== inboxGeneration\) return;/);
  assert.match(screen, /if \(announce && nextAddress && nextAddress === seenFor\)/, 'alerts only for the inbox on screen');
});
