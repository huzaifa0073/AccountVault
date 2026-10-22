/**
 * LoginScout ops worker.
 *
 * Every 5 minutes: checks the site, vault app, sitemap, API runtime and AI
 * worker. A check that fails twice in a row opens an incident (logged in D1
 * and alerted); it closes when the check passes again.
 *
 * Every morning: sends URLs whose sitemap <lastmod> is from the last 2 days to
 * IndexNow, so new blog posts and updated pages reach Bing and friends without
 * anyone running scripts/submit-indexnow.mjs.
 */

export const SITE = 'https://loginscout.com';
export const INDEXNOW_KEY = 'b19ceec9e553ed0b257ac6e5a0289c1a';
const TIMEOUT_MS = 10_000;
const FAILS_BEFORE_ALERT = 2;

/** @typedef {{ id: string, label: string, url: string, init?: RequestInit, ok: (res: Response, body: string) => boolean }} Check */

/** @type {Check[]} */
export const CHECKS = [
  { id: 'home', label: 'Homepage', url: `${SITE}/`, ok: (r, b) => r.status === 200 && b.includes('LoginScout') },
  { id: 'app', label: 'Vault app', url: `${SITE}/app`, ok: (r) => r.status === 200 },
  { id: 'sitemap', label: 'Sitemap', url: `${SITE}/sitemap.xml`, ok: (r, b) => r.status === 200 && b.includes('<urlset') },
  // Signed-out vault call: any non-5xx answer means Pages Functions and D1 are up.
  { id: 'api', label: 'Vault API', url: `${SITE}/api/vault`, ok: (r) => r.status < 500 },
  {
    id: 'ai',
    label: 'AI username generator',
    url: 'https://loginscout-ai-usernames.bluep0073.workers.dev/',
    // CORS preflight: proves the worker is up without spending a model call.
    init: { method: 'OPTIONS', headers: { origin: SITE } },
    ok: (r) => r.status === 204
  }
];

/** @param {Check} check */
export async function runCheck(check, fetcher = fetch) {
  const started = Date.now();
  try {
    const res = await fetcher(check.url, {
      ...check.init,
      headers: { 'user-agent': 'LoginScout-Ops/1.0 (+https://loginscout.com)', ...(check.init?.headers || {}) },
      signal: AbortSignal.timeout(TIMEOUT_MS),
      redirect: 'manual'
    });
    const body = check.init?.method === 'OPTIONS' ? '' : await res.text();
    const ok = check.ok(res, body);
    return { ok, status: res.status, ms: Date.now() - started, detail: ok ? '' : `HTTP ${res.status}` };
  } catch (error) {
    return { ok: false, status: 0, ms: Date.now() - started, detail: error?.name === 'TimeoutError' ? 'timed out after 10s' : String(error?.message || error) };
  }
}

async function ensureTables(db) {
  await db.batch([
    db.prepare(`CREATE TABLE IF NOT EXISTS uptime_state (
      check_id TEXT PRIMARY KEY, failing INTEGER NOT NULL DEFAULT 0, fail_count INTEGER NOT NULL DEFAULT 0,
      incident_id INTEGER, last_detail TEXT NOT NULL DEFAULT '', updated_at TEXT NOT NULL)`),
    db.prepare(`CREATE TABLE IF NOT EXISTS uptime_incidents (
      id INTEGER PRIMARY KEY AUTOINCREMENT, check_id TEXT NOT NULL, label TEXT NOT NULL, detail TEXT NOT NULL,
      started_at TEXT NOT NULL, resolved_at TEXT)`)
  ]);
}

/** Send an alert to every configured channel. Missing channels are skipped. */
export async function alert(env, subject, text, fetcher = fetch) {
  const sends = [];
  if (env.ALERT_DISCORD_WEBHOOK) {
    sends.push(
      fetcher(env.ALERT_DISCORD_WEBHOOK, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ content: `**${subject}**\n${text}`.slice(0, 1900) })
      })
    );
  }
  if (env.RESEND_API_KEY && env.ALERT_EMAIL) {
    sends.push(
      fetcher('https://api.resend.com/emails', {
        method: 'POST',
        headers: { 'content-type': 'application/json', authorization: `Bearer ${env.RESEND_API_KEY}` },
        body: JSON.stringify({
          from: env.ALERT_FROM || 'LoginScout Monitor <alerts@loginscout.com>',
          to: [env.ALERT_EMAIL],
          subject,
          text
        })
      })
    );
  }
  const results = await Promise.allSettled(sends);
  return { channels: sends.length, failed: results.filter((r) => r.status === 'rejected' || !r.value?.ok).length };
}

export async function uptime(env, fetcher = fetch, now = new Date()) {
  const db = env.DB;
  await ensureTables(db);
  const stamp = now.toISOString();
  const results = await Promise.all(CHECKS.map(async (check) => ({ check, result: await runCheck(check, fetcher) })));
  const rows = (await db.prepare('SELECT * FROM uptime_state').all()).results || [];
  const state = new Map(rows.map((row) => [row.check_id, row]));
  const notes = [];

  for (const { check, result } of results) {
    const prev = state.get(check.id) || { failing: 0, fail_count: 0, incident_id: null };
    if (result.ok) {
      if (prev.failing && prev.incident_id) {
        await db.prepare('UPDATE uptime_incidents SET resolved_at = ? WHERE id = ?').bind(stamp, prev.incident_id).run();
        notes.push({ subject: `✅ Recovered: ${check.label}`, text: `${check.label} is back up (${result.ms} ms).\n${check.url}` });
      }
      if (prev.fail_count || prev.failing) {
        await db.prepare(`INSERT INTO uptime_state (check_id, failing, fail_count, incident_id, last_detail, updated_at)
          VALUES (?, 0, 0, NULL, '', ?) ON CONFLICT(check_id) DO UPDATE SET failing = 0, fail_count = 0, incident_id = NULL, last_detail = '', updated_at = excluded.updated_at`)
          .bind(check.id, stamp).run();
      }
      continue;
    }
    const failCount = (prev.fail_count || 0) + 1;
    let incidentId = prev.incident_id || null;
    let failing = prev.failing ? 1 : 0;
    if (!failing && failCount >= FAILS_BEFORE_ALERT) {
      const inserted = await db
        .prepare('INSERT INTO uptime_incidents (check_id, label, detail, started_at) VALUES (?, ?, ?, ?) RETURNING id')
        .bind(check.id, check.label, result.detail, stamp)
        .first();
      incidentId = inserted?.id ?? null;
      failing = 1;
      notes.push({ subject: `🚨 Down: ${check.label}`, text: `${check.label} failed ${failCount} checks in a row: ${result.detail}.\n${check.url}` });
    }
    await db.prepare(`INSERT INTO uptime_state (check_id, failing, fail_count, incident_id, last_detail, updated_at)
      VALUES (?, ?, ?, ?, ?, ?) ON CONFLICT(check_id) DO UPDATE SET failing = excluded.failing, fail_count = excluded.fail_count,
      incident_id = excluded.incident_id, last_detail = excluded.last_detail, updated_at = excluded.updated_at`)
      .bind(check.id, failing, failCount, incidentId, result.detail, stamp).run();
  }

  for (const note of notes) await alert(env, note.subject, note.text, fetcher);
  return { checked: results.length, down: results.filter((r) => !r.result.ok).map((r) => r.check.id), alerts: notes.length };
}

/** URLs from the sitemap whose lastmod falls within `days` of `now`. */
export function recentSitemapUrls(xml, now = new Date(), days = 2) {
  const cutoff = now.getTime() - days * 86_400_000;
  const urls = [];
  for (const block of xml.match(/<url>[\s\S]*?<\/url>/g) || []) {
    const loc = block.match(/<loc>([^<]+)<\/loc>/)?.[1];
    const lastmod = block.match(/<lastmod>([^<]+)<\/lastmod>/)?.[1];
    if (loc && lastmod && Date.parse(lastmod) >= cutoff) urls.push(loc.trim());
  }
  return urls;
}

export async function indexNow(fetcher = fetch, now = new Date()) {
  const res = await fetcher(`${SITE}/sitemap.xml`, { signal: AbortSignal.timeout(TIMEOUT_MS) });
  if (!res.ok) return { submitted: 0, error: `sitemap HTTP ${res.status}` };
  const urls = recentSitemapUrls(await res.text(), now);
  if (!urls.length) return { submitted: 0 };
  const submit = await fetcher('https://api.indexnow.org/indexnow', {
    method: 'POST',
    headers: { 'content-type': 'application/json; charset=utf-8' },
    body: JSON.stringify({ host: 'loginscout.com', key: INDEXNOW_KEY, keyLocation: `${SITE}/${INDEXNOW_KEY}.txt`, urlList: urls })
  });
  return { submitted: urls.length, status: submit.status };
}

export default {
  async scheduled(event, env, ctx) {
    const job = event.cron === '0 6 * * *' ? indexNow() : uptime(env);
    ctx.waitUntil(
      job.then((r) => console.log(event.cron, JSON.stringify(r))).catch((e) => console.error(event.cron, String(e?.stack || e)))
    );
  },
  // Status page for a quick look: current state of every check (no secrets).
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname !== '/status') return new Response('Not found', { status: 404 });
    await ensureTables(env.DB);
    const state = (await env.DB.prepare('SELECT check_id, failing, fail_count, last_detail, updated_at FROM uptime_state').all()).results || [];
    const incidents = (await env.DB.prepare('SELECT * FROM uptime_incidents ORDER BY id DESC LIMIT 20').all()).results || [];
    return Response.json({ checks: CHECKS.map((c) => c.id), state, incidents }, { headers: { 'cache-control': 'no-store' } });
  }
};
