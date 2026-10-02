/**
 * Where each new vault came from: the first-touch UTM tags, the kind of ad click, the
 * referring site and the landing page. Recorded once when a vault is registered, so ads
 * can be judged by signups. No ad click IDs, IP addresses or page contents are stored.
 */

import { ensureSchema } from './schema-meta.js';

const CLICK_TYPES = new Set(['gclid', 'gbraid', 'wbraid', 'fbclid', 'ttclid', 'msclkid', 'twclid', 'rdt_cid', 'li_fat_id', 'sccid']);
const TAG_MAX = 100;

/** Lowercase tag value made of safe characters, or '' */
function tag(value) {
  const text = String(value ?? '').trim().toLowerCase().slice(0, TAG_MAX);
  return /^[a-z0-9 ._~+\-/:|]+$/.test(text) ? text : '';
}

function host(value) {
  const text = String(value ?? '').trim().toLowerCase().slice(0, 120);
  return /^[a-z0-9-]+(\.[a-z0-9-]+)+$/.test(text) ? text : '';
}

function path(value) {
  const text = String(value ?? '').trim().slice(0, 160);
  if (!text.startsWith('/') || text.startsWith('//') || /[\s\\<>"']/.test(text)) return '';
  return text;
}

/**
 * Keep only known, well-formed fields from the browser's first-touch record.
 * @returns {{ source: string, medium: string, campaign: string, content: string, term: string, click: string, referrer: string, landing: string }}
 */
export function cleanAttribution(raw) {
  const input = raw && typeof raw === 'object' ? raw : {};
  const click = String(input.click ?? '').trim().toLowerCase();
  return {
    source: tag(input.source),
    medium: tag(input.medium),
    campaign: tag(input.campaign),
    content: tag(input.content),
    term: tag(input.term),
    click: CLICK_TYPES.has(click) ? click : '',
    referrer: host(input.referrer),
    landing: path(input.landing)
  };
}

/** A readable channel label for reports. */
export function channelFor(a) {
  if (a.source) return a.medium ? `${a.source} / ${a.medium}` : a.source;
  if (a.click) return `${a.click} (untagged ad)`;
  if (a.referrer) return `${a.referrer} (referral)`;
  return 'direct';
}

export async function ensureSignupSourcesTable(env) {
  // Once per isolate, and skipped entirely once schema_meta records version 1.
  await ensureSchema(env, 'signup-sources', 1, async () => {
    await env.DB.prepare(
      `CREATE TABLE IF NOT EXISTS signup_sources (
        username TEXT PRIMARY KEY,
        provider TEXT NOT NULL DEFAULT '',
        source TEXT NOT NULL DEFAULT '',
        medium TEXT NOT NULL DEFAULT '',
        campaign TEXT NOT NULL DEFAULT '',
        content TEXT NOT NULL DEFAULT '',
        term TEXT NOT NULL DEFAULT '',
        click TEXT NOT NULL DEFAULT '',
        referrer TEXT NOT NULL DEFAULT '',
        landing TEXT NOT NULL DEFAULT '',
        created_at TEXT NOT NULL
      )`
    ).run();
    // The growth panel filters by signup date.
    await env.DB.prepare('CREATE INDEX IF NOT EXISTS idx_signup_sources_created ON signup_sources(created_at)').run();
    // Separate and optional, so a missing vault_users table never blocks signup tracking.
    await env.DB.prepare('CREATE INDEX IF NOT EXISTS idx_vault_users_created ON vault_users(created_at)')
      .run()
      .catch(() => {});
  });
}

/**
 * Record a new vault's source. Never throws: a signup must not fail over analytics.
 * @param {{ provider?: string, now?: string }} [options]
 */
export async function recordSignupSource(env, username, raw, { provider = '', now = new Date().toISOString() } = {}) {
  try {
    if (!env?.DB || !username) return false;
    await ensureSignupSourcesTable(env);
    const a = cleanAttribution(raw);
    await env.DB.prepare(
      `INSERT OR IGNORE INTO signup_sources
       (username, provider, source, medium, campaign, content, term, click, referrer, landing, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    )
      .bind(String(username), tag(provider), a.source, a.medium, a.campaign, a.content, a.term, a.click, a.referrer, a.landing, now)
      .run();
    return true;
  } catch {
    return false;
  }
}

/**
 * Signups per channel and per campaign over the last `days` days, for the admin.
 * @param {{ days?: number, now?: number }} [options]
 */
export async function summarizeSignupSources(env, { days = 30, now = Date.now() } = {}) {
  await ensureSignupSourcesTable(env);
  const span = Math.min(365, Math.max(1, Math.floor(Number(days) || 30)));
  const since = new Date(now - span * 86_400_000).toISOString();
  const { results = [] } = await env.DB.prepare(
    `SELECT source, medium, campaign, click, referrer, COUNT(*) AS signups
     FROM signup_sources WHERE created_at >= ?
     GROUP BY source, medium, campaign, click, referrer
     ORDER BY signups DESC LIMIT 200`
  )
    .bind(since)
    .all();
  const channels = new Map();
  let total = 0;
  for (const row of results) {
    const count = Number(row.signups) || 0;
    total += count;
    const channel = channelFor(row);
    channels.set(channel, (channels.get(channel) || 0) + count);
  }
  return {
    days: span,
    total,
    channels: [...channels].map(([channel, signups]) => ({ channel, signups })).sort((x, y) => y.signups - x.signups),
    campaigns: results
      .filter((row) => row.campaign)
      .map((row) => ({ source: row.source, medium: row.medium, campaign: row.campaign, signups: Number(row.signups) || 0 }))
  };
}

const PAID = `s.status IN ('active', 'trialing') AND s.plan IN ('premium', 'pro')`;

function dayKey(ms) {
  return new Date(ms).toISOString().slice(0, 10);
}

/**
 * The admin growth panel: signups per day for the last `days` days, the same count for the
 * period before, and each channel and campaign with its signups and how many are on Premium
 * now. Signups from before tracking existed show up as `untracked`.
 * @param {{ days?: number, now?: number }} [options]
 */
export async function growthReport(env, { days = 30, now = Date.now() } = {}) {
  await ensureSignupSourcesTable(env);
  const span = [7, 30, 90].includes(Number(days)) ? Number(days) : 30;
  const start = Date.parse(`${dayKey(now - (span - 1) * 86_400_000)}T00:00:00.000Z`);
  const since = new Date(start).toISOString();
  const before = new Date(start - span * 86_400_000).toISOString();

  const [perDay, previous, tracked] = await Promise.all([
    env.DB.prepare(
      `SELECT substr(created_at, 1, 10) AS day, COUNT(*) AS signups
       FROM vault_users WHERE created_at >= ? GROUP BY day`
    )
      .bind(since)
      .all(),
    env.DB.prepare('SELECT COUNT(*) AS signups FROM vault_users WHERE created_at >= ? AND created_at < ?')
      .bind(before, since)
      .first(),
    env.DB.prepare(
      `SELECT ss.source, ss.medium, ss.campaign, ss.click, ss.referrer,
              COUNT(*) AS signups,
              SUM(CASE WHEN s.user_id IS NOT NULL THEN 1 ELSE 0 END) AS premium
       FROM signup_sources ss
       JOIN vault_users u ON u.username = ss.username
       LEFT JOIN vault_subscriptions s ON s.user_id = ss.username AND ${PAID}
       WHERE u.created_at >= ?
       GROUP BY ss.source, ss.medium, ss.campaign, ss.click, ss.referrer
       ORDER BY signups DESC LIMIT 300`
    )
      .bind(since)
      .all()
  ]);

  const counts = new Map((perDay.results || []).map((row) => [row.day, Number(row.signups) || 0]));
  const byDay = [];
  for (let i = 0; i < span; i += 1) {
    const day = dayKey(start + i * 86_400_000);
    byDay.push({ day, signups: counts.get(day) || 0 });
  }
  const total = byDay.reduce((sum, row) => sum + row.signups, 0);

  const channels = new Map();
  let trackedTotal = 0;
  let premium = 0;
  for (const row of tracked.results || []) {
    const signups = Number(row.signups) || 0;
    const paid = Number(row.premium) || 0;
    trackedTotal += signups;
    premium += paid;
    const channel = channelFor(row);
    const entry = channels.get(channel) || { channel, signups: 0, premium: 0 };
    entry.signups += signups;
    entry.premium += paid;
    channels.set(channel, entry);
  }

  return {
    days: span,
    total,
    previous: Number(previous?.signups) || 0,
    premium,
    untracked: Math.max(0, total - trackedTotal),
    byDay,
    channels: [...channels.values()].sort((a, b) => b.signups - a.signups || b.premium - a.premium),
    campaigns: (tracked.results || [])
      .filter((row) => row.campaign)
      .map((row) => ({
        source: row.source,
        medium: row.medium,
        campaign: row.campaign,
        signups: Number(row.signups) || 0,
        premium: Number(row.premium) || 0
      }))
  };
}
