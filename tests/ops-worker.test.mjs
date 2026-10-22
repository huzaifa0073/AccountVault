import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { test } from 'node:test';
import { CHECKS, alert, indexNow, recentSitemapUrls, uptime } from '../workers/ops/src/index.js';

/** Minimal D1 stand-in over node:sqlite, enough for the ops worker's queries. */
function fakeD1() {
  const db = new DatabaseSync(':memory:');
  const stmt = (sql, args = []) => ({
    bind: (...next) => stmt(sql, next),
    run: async () => (db.prepare(sql).run(...args), { success: true }),
    first: async () => db.prepare(sql).get(...args) ?? null,
    all: async () => ({ results: db.prepare(sql).all(...args) })
  });
  return { prepare: (sql) => stmt(sql), batch: async (list) => Promise.all(list.map((s) => s.run())), raw: db };
}

/** Fake network: `down` lists check ids that fail; records webhook posts. */
function fakeNet(down = new Set()) {
  const posts = [];
  const fetcher = async (url, init = {}) => {
    if (String(url).startsWith('https://discord.test')) {
      posts.push(JSON.parse(init.body).content);
      return new Response(null, { status: 204 });
    }
    const check = CHECKS.find((c) => c.url === url);
    if (check && down.has(check.id)) return new Response('boom', { status: 503 });
    if (check?.id === 'ai') return new Response(null, { status: 204 });
    if (check?.id === 'api') return new Response('{}', { status: 401 });
    if (check?.id === 'sitemap') return new Response('<urlset></urlset>', { status: 200 });
    return new Response('<title>LoginScout</title>', { status: 200 });
  };
  return { fetcher, posts };
}

test('a check must fail twice before an incident opens, and alerts once', async () => {
  const env = { DB: fakeD1(), ALERT_DISCORD_WEBHOOK: 'https://discord.test/hook' };
  const net = fakeNet(new Set(['app']));

  const first = await uptime(env, net.fetcher);
  assert.deepEqual(first.down, ['app']);
  assert.equal(first.alerts, 0, 'one blip is not an outage');

  const second = await uptime(env, net.fetcher);
  assert.equal(second.alerts, 1);
  assert.match(net.posts[0], /Down: Vault app/);
  assert.match(net.posts[0], /HTTP 503/);

  await uptime(env, net.fetcher);
  assert.equal(net.posts.length, 1, 'no repeat alert while still down');

  const incidents = env.DB.raw.prepare('SELECT * FROM uptime_incidents').all();
  assert.equal(incidents.length, 1);
  assert.equal(incidents[0].resolved_at, null);
});

test('recovery closes the incident and sends a recovered alert', async () => {
  const env = { DB: fakeD1(), ALERT_DISCORD_WEBHOOK: 'https://discord.test/hook' };
  const broken = fakeNet(new Set(['home']));
  await uptime(env, broken.fetcher);
  await uptime(env, broken.fetcher);

  const healthy = fakeNet();
  const result = await uptime(env, healthy.fetcher);
  assert.deepEqual(result.down, []);
  assert.match(healthy.posts[0], /Recovered: Homepage/);
  const [incident] = env.DB.raw.prepare('SELECT * FROM uptime_incidents').all();
  assert.ok(incident.resolved_at, 'incident resolved');
  const state = env.DB.raw.prepare("SELECT * FROM uptime_state WHERE check_id = 'home'").get();
  assert.equal(state.failing, 0);
});

test('healthy runs write nothing and need no alert channel', async () => {
  const env = { DB: fakeD1() };
  const result = await uptime(env, fakeNet().fetcher);
  assert.deepEqual(result.down, []);
  assert.equal(env.DB.raw.prepare('SELECT COUNT(*) AS n FROM uptime_state').get().n, 0);
  assert.deepEqual(await alert({}, 'x', 'y'), { channels: 0, failed: 0 });
});

test('IndexNow gets only sitemap URLs updated in the last two days', async () => {
  const now = new Date('2026-10-15T06:00:00Z');
  const xml = `<urlset>
    <url><loc>https://loginscout.com/blog/new-post</loc><lastmod>2026-10-15</lastmod></url>
    <url><loc>https://loginscout.com/blog/yesterday</loc><lastmod>2026-10-14</lastmod></url>
    <url><loc>https://loginscout.com/old</loc><lastmod>2026-09-15</lastmod></url>
    <url><loc>https://loginscout.com/no-date</loc></url>
  </urlset>`;
  assert.deepEqual(recentSitemapUrls(xml, now), ['https://loginscout.com/blog/new-post', 'https://loginscout.com/blog/yesterday']);

  let sent = null;
  const fetcher = async (url, init) => {
    if (String(url).endsWith('/sitemap.xml')) return new Response(xml);
    sent = { url, body: JSON.parse(init.body) };
    return new Response(null, { status: 202 });
  };
  const result = await indexNow(fetcher, now);
  assert.deepEqual(result, { submitted: 2, status: 202 });
  assert.equal(sent.url, 'https://api.indexnow.org/indexnow');
  assert.equal(sent.body.host, 'loginscout.com');
  assert.equal(sent.body.urlList.length, 2);
});
