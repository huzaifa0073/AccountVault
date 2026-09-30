/**
 * Where each new vault came from: the first-touch UTM tags, the kind of ad click, the
 * referring site and the landing page. Recorded once when a vault is registered, so ads
 * can be judged by signups. No ad click IDs, IP addresses or page contents are stored.
 */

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
