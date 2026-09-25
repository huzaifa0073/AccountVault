import { normalizeUsername } from './auth.js';
import { extractCodeFromText } from './fivesim.js';
import { formatUsNumber } from './phone-provider.js';

/**
 * Private numbers: a real US number a user keeps for as long as their
 * add-on subscription is active. Receive-only in this version.
 *
 * Lifecycle of a phone_lines row:
 *   active (provider_status ordering -> pending -> success)
 *     -> lapsed (still active, lapsed_at set) when the add-on stops
 *     -> released after the grace period, or when the user releases it
 *   failed when the provider order does not go through
 */

export const PRIVATE_NUMBER_GRACE_DAYS = 30;
export const MAX_LINES_PER_30_DAYS = 3;
export const MAX_MESSAGES_PER_LINE = 200;

const DAY_MS = 24 * 60 * 60 * 1000;
const ENTITLED_STATUSES = new Set(['active', 'trialing']);

export async function ensurePhoneLineTables(env) {
  if (!env.DB) throw new Error('D1 database binding DB is not configured.');

  await env.DB.batch([
    env.DB.prepare(`CREATE TABLE IF NOT EXISTS phone_number_subscriptions (
      user_id TEXT PRIMARY KEY,
      stripe_customer_id TEXT,
      stripe_subscription_id TEXT UNIQUE,
      status TEXT NOT NULL DEFAULT 'inactive',
      current_period_end INTEGER,
      cancel_at_period_end INTEGER NOT NULL DEFAULT 0,
      updated_at TEXT NOT NULL
    )`),
    env.DB.prepare(`CREATE TABLE IF NOT EXISTS phone_lines (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      phone_number TEXT NOT NULL,
      provider TEXT NOT NULL,
      provider_order_id TEXT NOT NULL DEFAULT '',
      provider_status TEXT NOT NULL DEFAULT 'ordering',
      status TEXT NOT NULL DEFAULT 'active',
      lapsed_at TEXT,
      release_after TEXT,
      released_at TEXT,
      last_alert_at TEXT,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    )`),
    env.DB.prepare(
      `CREATE UNIQUE INDEX IF NOT EXISTS idx_phone_lines_user_active ON phone_lines(user_id) WHERE status = 'active'`
    ),
    env.DB.prepare(
      `CREATE UNIQUE INDEX IF NOT EXISTS idx_phone_lines_number_active ON phone_lines(phone_number) WHERE status = 'active'`
    ),
    env.DB.prepare(
      `CREATE INDEX IF NOT EXISTS idx_phone_lines_user_created ON phone_lines(user_id, created_at DESC)`
    ),
    env.DB.prepare(`CREATE TABLE IF NOT EXISTS phone_messages (
      id TEXT PRIMARY KEY,
      line_id TEXT NOT NULL,
      user_id TEXT NOT NULL,
      from_number TEXT NOT NULL DEFAULT '',
      body TEXT NOT NULL DEFAULT '',
      code TEXT NOT NULL DEFAULT '',
      kind TEXT NOT NULL DEFAULT 'sms',
      media_count INTEGER NOT NULL DEFAULT 0,
      received_at TEXT NOT NULL,
      read_at TEXT
    )`),
    env.DB.prepare(
      `CREATE INDEX IF NOT EXISTS idx_phone_messages_line ON phone_messages(line_id, received_at DESC)`
    )
  ]);
}

// ---------------------------------------------------------------------------
// Add-on subscription
// ---------------------------------------------------------------------------

/** Test accounts that get a private number without a Stripe subscription. */
export function isPrivateNumberAllowlisted(env, userId) {
  const id = normalizeUsername(userId);
  if (!id) return false;
  const allowed = new Set(
    String(env?.PRIVATE_NUMBER_ALLOWLIST || '')
      .split(',')
      .map((value) => normalizeUsername(value))
      .filter(Boolean)
  );
  if (allowed.has(id)) return true;
  const localPart = id.includes('@') ? id.split('@')[0] : '';
  return Boolean(localPart && allowed.has(localPart));
}

export async function upsertPrivateNumberSubscription(env, values) {
  await ensurePhoneLineTables(env);
  await env.DB.prepare(
    `INSERT INTO phone_number_subscriptions (
       user_id, stripe_customer_id, stripe_subscription_id, status,
       current_period_end, cancel_at_period_end, updated_at
     ) VALUES (?, ?, ?, ?, ?, ?, ?)
     ON CONFLICT(user_id) DO UPDATE SET
       stripe_customer_id = COALESCE(excluded.stripe_customer_id, phone_number_subscriptions.stripe_customer_id),
       stripe_subscription_id = COALESCE(excluded.stripe_subscription_id, phone_number_subscriptions.stripe_subscription_id),
       status = excluded.status,
       current_period_end = COALESCE(excluded.current_period_end, phone_number_subscriptions.current_period_end),
       cancel_at_period_end = excluded.cancel_at_period_end,
       updated_at = excluded.updated_at`
  )
    .bind(
      values.userId,
      values.customerId || null,
      values.subscriptionId || null,
      values.status || 'inactive',
      values.currentPeriodEnd || null,
      values.cancelAtPeriodEnd ? 1 : 0,
      new Date().toISOString()
    )
    .run();
}

export async function getPrivateNumberAccess(env, userId) {
  await ensurePhoneLineTables(env);
  const row = await env.DB.prepare(
    `SELECT status, current_period_end, cancel_at_period_end, stripe_customer_id
     FROM phone_number_subscriptions WHERE user_id = ?`
  )
    .bind(userId)
    .first();
  const subscribed = Boolean(row && ENTITLED_STATUSES.has(String(row.status)));
  const allowlisted = isPrivateNumberAllowlisted(env, userId);
  return {
    entitled: subscribed || allowlisted,
    subscribed,
    allowlisted,
    status: String(row?.status || 'inactive'),
    currentPeriodEnd: row?.current_period_end || null,
    cancelAtPeriodEnd: Boolean(row?.cancel_at_period_end),
    customerId: String(row?.stripe_customer_id || '')
  };
}

// ---------------------------------------------------------------------------
// Lines
// ---------------------------------------------------------------------------

export async function getActiveLine(env, userId) {
  await ensurePhoneLineTables(env);
  return env.DB.prepare(`SELECT * FROM phone_lines WHERE user_id = ? AND status = 'active'`)
    .bind(userId)
    .first();
}

export async function findLineByNumber(env, phoneNumber) {
  await ensurePhoneLineTables(env);
  return env.DB.prepare(`SELECT * FROM phone_lines WHERE phone_number = ? AND status = 'active'`)
    .bind(phoneNumber)
    .first();
}

/** Lines claimed in the last 30 days, including released and failed ones. */
export async function countRecentClaims(env, userId, now = new Date()) {
  await ensurePhoneLineTables(env);
  const since = new Date(now.getTime() - 30 * DAY_MS).toISOString();
  const row = await env.DB.prepare(
    `SELECT COUNT(*) AS total FROM phone_lines
     WHERE user_id = ? AND created_at >= ? AND status != 'failed'`
  )
    .bind(userId, since)
    .first();
  return Number(row?.total || 0);
}

/**
 * Inserts the line before the provider order is placed. The unique index on
 * (user_id) for active lines makes a double-click or a concurrent request fail
 * here, before a second number is bought. Returns null when the user already
 * has an active line or the number is already held by someone else.
 */
export async function reserveLine(env, userId, { phoneNumber, provider }) {
  await ensurePhoneLineTables(env);
  const id = crypto.randomUUID();
  const now = new Date().toISOString();
  try {
    await env.DB.prepare(
      `INSERT INTO phone_lines (id, user_id, phone_number, provider, provider_status, status, created_at, updated_at)
       VALUES (?, ?, ?, ?, 'ordering', 'active', ?, ?)`
    )
      .bind(id, userId, phoneNumber, provider, now, now)
      .run();
  } catch {
    return null;
  }
  return env.DB.prepare('SELECT * FROM phone_lines WHERE id = ?').bind(id).first();
}

export async function setLineProviderState(env, lineId, { orderId, providerStatus }) {
  const now = new Date().toISOString();
  if (providerStatus === 'failure') {
    await env.DB.prepare(
      `UPDATE phone_lines SET provider_status = 'failure', status = 'failed',
         provider_order_id = COALESCE(?, provider_order_id), updated_at = ?
       WHERE id = ?`
    )
      .bind(orderId ?? null, now, lineId)
      .run();
    return;
  }
  await env.DB.prepare(
    `UPDATE phone_lines SET provider_status = ?, provider_order_id = COALESCE(?, provider_order_id), updated_at = ?
     WHERE id = ?`
  )
    .bind(providerStatus, orderId ?? null, now, lineId)
    .run();
}

export async function markLineFailed(env, lineId) {
  await setLineProviderState(env, lineId, { orderId: null, providerStatus: 'failure' });
}

/** Marks a line released and deletes its messages: the number may go to someone else. */
export async function markLineReleased(env, lineId) {
  const now = new Date().toISOString();
  await env.DB.batch([
    env.DB.prepare(
      `UPDATE phone_lines SET status = 'released', released_at = ?, updated_at = ? WHERE id = ? AND status = 'active'`
    ).bind(now, now, lineId),
    env.DB.prepare('DELETE FROM phone_messages WHERE line_id = ?').bind(lineId)
  ]);
}

/**
 * Starts or clears the grace period to match the user's current entitlement.
 * Returns the line as it is after the update.
 */
export async function reconcileLineEntitlement(env, line, entitled, now = new Date()) {
  if (!line || line.status !== 'active') return line;
  const stamp = now.toISOString();
  if (entitled && line.lapsed_at) {
    await env.DB.prepare(
      `UPDATE phone_lines SET lapsed_at = NULL, release_after = NULL, updated_at = ? WHERE id = ?`
    )
      .bind(stamp, line.id)
      .run();
    return { ...line, lapsed_at: null, release_after: null, updated_at: stamp };
  }
  if (!entitled && !line.lapsed_at) {
    const releaseAfter = new Date(now.getTime() + PRIVATE_NUMBER_GRACE_DAYS * DAY_MS).toISOString();
    await env.DB.prepare(
      `UPDATE phone_lines SET lapsed_at = ?, release_after = ?, updated_at = ? WHERE id = ? AND lapsed_at IS NULL`
    )
      .bind(stamp, releaseAfter, stamp, line.id)
      .run();
    return { ...line, lapsed_at: stamp, release_after: releaseAfter, updated_at: stamp };
  }
  return line;
}

export function lineState(line) {
  if (!line) return 'none';
  if (line.status !== 'active') return line.status;
  if (line.provider_status !== 'success') return 'activating';
  if (line.lapsed_at) return 'lapsed';
  return 'active';
}

export function publicLineView(line) {
  if (!line) return null;
  return {
    id: String(line.id),
    phoneNumber: String(line.phone_number),
    display: formatUsNumber(line.phone_number),
    state: lineState(line),
    createdAt: String(line.created_at || ''),
    lapsedAt: line.lapsed_at || null,
    releaseAfter: line.release_after || null
  };
}

// ---------------------------------------------------------------------------
// Messages
// ---------------------------------------------------------------------------

/**
 * Stores one inbound text for a line. Provider retries are harmless because
 * the provider message id is the primary key. Keeps the newest
 * MAX_MESSAGES_PER_LINE messages per line.
 */
export async function storeInboundMessage(env, line, message) {
  const id = String(message?.id || '').trim();
  if (!line?.id || !id) return false;
  const body = String(message.text || '');
  const result = await env.DB.prepare(
    `INSERT OR IGNORE INTO phone_messages (id, line_id, user_id, from_number, body, code, kind, media_count, received_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
  )
    .bind(
      id,
      line.id,
      line.user_id,
      String(message.from || ''),
      body,
      extractCodeFromText(body) || '',
      message.kind === 'mms' ? 'mms' : 'sms',
      Number(message.mediaCount || 0),
      String(message.receivedAt || new Date().toISOString())
    )
    .run();
  const inserted = Number(result?.meta?.changes || 0) > 0;
  if (inserted) {
    await env.DB.prepare(
      `DELETE FROM phone_messages WHERE line_id = ? AND id NOT IN (
         SELECT id FROM phone_messages WHERE line_id = ? ORDER BY received_at DESC LIMIT ?
       )`
    )
      .bind(line.id, line.id, MAX_MESSAGES_PER_LINE)
      .run();
  }
  return inserted;
}

export async function listLineMessages(env, lineId, { limit = 50 } = {}) {
  const size = Math.min(Math.max(Number(limit) || 50, 1), MAX_MESSAGES_PER_LINE);
  const result = await env.DB.prepare(
    `SELECT id, from_number, body, code, kind, media_count, received_at, read_at
     FROM phone_messages WHERE line_id = ? ORDER BY received_at DESC LIMIT ?`
  )
    .bind(lineId, size)
    .all();
  return (result?.results || []).map(publicMessageView);
}

export async function countUnread(env, lineId) {
  const row = await env.DB.prepare(
    `SELECT COUNT(*) AS total FROM phone_messages WHERE line_id = ? AND read_at IS NULL`
  )
    .bind(lineId)
    .first();
  return Number(row?.total || 0);
}

export async function markMessagesRead(env, lineId) {
  await env.DB.prepare(`UPDATE phone_messages SET read_at = ? WHERE line_id = ? AND read_at IS NULL`)
    .bind(new Date().toISOString(), lineId)
    .run();
}

export function publicMessageView(row) {
  return {
    id: String(row.id),
    from: String(row.from_number || ''),
    fromDisplay: formatUsNumber(row.from_number) || String(row.from_number || ''),
    text: String(row.body || ''),
    code: String(row.code || ''),
    kind: String(row.kind || 'sms'),
    mediaCount: Number(row.media_count || 0),
    receivedAt: String(row.received_at || ''),
    unread: !row.read_at
  };
}

// ---------------------------------------------------------------------------
// Scheduled maintenance
// ---------------------------------------------------------------------------

/**
 * Daily pass over active lines: settles pending provider orders, starts or
 * clears grace periods, and releases numbers whose grace period has ended.
 * Provider failures on one line never stop the rest of the pass.
 */
export async function runPhoneMaintenance(env, provider, now = new Date()) {
  await ensurePhoneLineTables(env);
  const stats = { checked: 0, activated: 0, failed: 0, lapsed: 0, restored: 0, released: 0, errors: 0 };
  const result = await env.DB.prepare(
    `SELECT * FROM phone_lines WHERE status = 'active' ORDER BY updated_at ASC LIMIT 500`
  ).all();

  for (const row of result?.results || []) {
    stats.checked += 1;
    try {
      let line = row;
      if (line.provider_status !== 'success' && line.provider_order_id) {
        const status = await provider.orderStatus(line.provider_order_id);
        if (status !== line.provider_status) {
          await setLineProviderState(env, line.id, { orderId: null, providerStatus: status });
          if (status === 'success') stats.activated += 1;
          if (status === 'failure') {
            stats.failed += 1;
            continue;
          }
          line = { ...line, provider_status: status };
        }
      } else if (line.provider_status === 'ordering' && Date.parse(line.created_at) < now.getTime() - DAY_MS) {
        // The order request never came back (worker died mid-claim).
        await markLineFailed(env, line.id);
        stats.failed += 1;
        continue;
      }

      const access = await getPrivateNumberAccess(env, line.user_id);
      const next = await reconcileLineEntitlement(env, line, access.entitled, now);
      if (!line.lapsed_at && next.lapsed_at) stats.lapsed += 1;
      if (line.lapsed_at && !next.lapsed_at) stats.restored += 1;

      if (next.release_after && Date.parse(next.release_after) <= now.getTime()) {
        await provider.releaseNumber(next.phone_number);
        await markLineReleased(env, next.id);
        stats.released += 1;
      }
    } catch {
      stats.errors += 1;
    }
  }
  return stats;
}
