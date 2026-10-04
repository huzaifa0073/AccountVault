import { identityMatchesAllowlist, parseAllowlist } from './auth.js';
import { extractCodeFromText } from './fivesim.js';
import { formatUsNumber } from './phone-provider.js';
import { SCHEMA_KEYS, ensureSchema } from './schema-meta.js';

/**
 * Private numbers: a real US/Canada number a user keeps for as long as their
 * add-on subscription is active. Texts (send + receive) and browser voice
 * when the owner has turned voice on.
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

export const PHONE_LINE_SCHEMA_VERSION = 2;

export async function ensurePhoneLineTables(env) {
  if (!env.DB) throw new Error('D1 database binding DB is not configured.');
  return ensureSchema(env, SCHEMA_KEYS.phone, PHONE_LINE_SCHEMA_VERSION, () => createPhoneLineTables(env));
}

async function createPhoneLineTables(env) {
  // PR #32 schema first. CREATE TABLE IF NOT EXISTS must match that original
  // shape: on a live database the CREATE is skipped, so a newer CREATE that
  // already includes peer_number never adds the column. Putting
  // idx_phone_messages_peer in the same D1 batch as that CREATE made the
  // index fail with "no such column: peer_number" and rolled back the whole
  // batch (phone_usage, phone_calls, … never got created).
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

  const columnAdds = [
    `ALTER TABLE phone_messages ADD COLUMN to_number TEXT NOT NULL DEFAULT ''`,
    `ALTER TABLE phone_messages ADD COLUMN peer_number TEXT NOT NULL DEFAULT ''`,
    `ALTER TABLE phone_messages ADD COLUMN direction TEXT NOT NULL DEFAULT 'inbound'`,
    `ALTER TABLE phone_messages ADD COLUMN status TEXT NOT NULL DEFAULT 'received'`,
    `ALTER TABLE phone_lines ADD COLUMN voice_credential_id TEXT NOT NULL DEFAULT ''`,
    `ALTER TABLE phone_lines ADD COLUMN voice_sip_username TEXT NOT NULL DEFAULT ''`
  ];
  for (const sql of columnAdds) {
    try {
      await env.DB.prepare(sql).run();
    } catch {
      // Duplicate-column errors on databases that already have the new columns.
    }
  }

  try {
    await env.DB.prepare(
      `UPDATE phone_messages SET peer_number = from_number
       WHERE (peer_number IS NULL OR peer_number = '') AND from_number != ''`
    ).run();
  } catch {
    // Ignore on databases that already populate peer_number.
  }

  await env.DB.batch([
    env.DB.prepare(`CREATE TABLE IF NOT EXISTS phone_usage (
      user_id TEXT NOT NULL,
      period TEXT NOT NULL,
      outbound_sms INTEGER NOT NULL DEFAULT 0,
      call_seconds INTEGER NOT NULL DEFAULT 0,
      updated_at TEXT NOT NULL,
      PRIMARY KEY (user_id, period)
    )`),
    env.DB.prepare(`CREATE TABLE IF NOT EXISTS phone_opt_outs (
      line_id TEXT NOT NULL,
      peer_number TEXT NOT NULL,
      opted_out_at TEXT NOT NULL,
      source TEXT NOT NULL DEFAULT 'stop',
      PRIMARY KEY (line_id, peer_number)
    )`),
    env.DB.prepare(`CREATE TABLE IF NOT EXISTS phone_calls (
      id TEXT PRIMARY KEY,
      line_id TEXT NOT NULL,
      user_id TEXT NOT NULL,
      direction TEXT NOT NULL,
      peer_number TEXT NOT NULL DEFAULT '',
      status TEXT NOT NULL DEFAULT 'ringing',
      provider_call_id TEXT NOT NULL DEFAULT '',
      started_at TEXT NOT NULL,
      ended_at TEXT,
      duration_seconds INTEGER NOT NULL DEFAULT 0,
      billed_seconds INTEGER NOT NULL DEFAULT 0
    )`),
    env.DB.prepare(`CREATE INDEX IF NOT EXISTS idx_phone_calls_line ON phone_calls(line_id, started_at DESC)`),
    env.DB.prepare(`CREATE INDEX IF NOT EXISTS idx_phone_calls_provider ON phone_calls(provider_call_id)`),
    env.DB.prepare(`CREATE TABLE IF NOT EXISTS phone_rate_limits (
      user_id TEXT NOT NULL,
      bucket TEXT NOT NULL,
      window_start TEXT NOT NULL,
      count INTEGER NOT NULL DEFAULT 0,
      PRIMARY KEY (user_id, bucket, window_start)
    )`),
    env.DB.prepare(`CREATE TABLE IF NOT EXISTS phone_sms_recipients (
      user_id TEXT NOT NULL,
      day TEXT NOT NULL,
      peer_number TEXT NOT NULL,
      first_at TEXT NOT NULL,
      PRIMARY KEY (user_id, day, peer_number)
    )`),
    env.DB.prepare(
      `CREATE INDEX IF NOT EXISTS idx_phone_messages_peer ON phone_messages(line_id, peer_number, received_at)`
    )
  ]);
}

// ---------------------------------------------------------------------------
// Add-on subscription
// ---------------------------------------------------------------------------

/** Test accounts that get a private number without a Stripe subscription. */
export function isPrivateNumberAllowlisted(env, userId) {
  return identityMatchesAllowlist(parseAllowlist(env?.PRIVATE_NUMBER_ALLOWLIST || ''), userId);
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

/** Marks a line released and deletes its messages and calls: the number may go to someone else. */
export async function markLineReleased(env, lineId) {
  const now = new Date().toISOString();
  await env.DB.batch([
    env.DB.prepare(
      `UPDATE phone_lines SET status = 'released', released_at = ?, updated_at = ? WHERE id = ? AND status = 'active'`
    ).bind(now, now, lineId),
    env.DB.prepare('DELETE FROM phone_messages WHERE line_id = ?').bind(lineId),
    env.DB.prepare('DELETE FROM phone_calls WHERE line_id = ?').bind(lineId),
    env.DB.prepare('DELETE FROM phone_opt_outs WHERE line_id = ?').bind(lineId)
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
    releaseAfter: line.release_after || null,
    voiceReady: Boolean(String(line.voice_sip_username || '').trim())
  };
}

// ---------------------------------------------------------------------------
// Messages
// ---------------------------------------------------------------------------

async function trimLineMessages(env, lineId) {
  await env.DB.prepare(
    `DELETE FROM phone_messages WHERE line_id = ? AND id NOT IN (
       SELECT id FROM phone_messages WHERE line_id = ? ORDER BY received_at DESC LIMIT ?
     )`
  )
    .bind(lineId, lineId, MAX_MESSAGES_PER_LINE)
    .run();
}

/**
 * Stores one inbound text for a line. Provider retries are harmless because
 * the provider message id is the primary key. Keeps the newest
 * MAX_MESSAGES_PER_LINE messages per line.
 */
export async function storeInboundMessage(env, line, message) {
  const id = String(message?.id || '').trim();
  if (!line?.id || !id) return false;
  const body = String(message.text || '');
  const peer = String(message.from || '').slice(0, 32);
  const result = await env.DB.prepare(
    `INSERT OR IGNORE INTO phone_messages (
       id, line_id, user_id, from_number, to_number, peer_number, body, code, kind, media_count, direction, status, received_at
     ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'inbound', 'received', ?)`
  )
    .bind(
      id,
      line.id,
      line.user_id,
      peer,
      String(line.phone_number || ''),
      peer,
      body,
      extractCodeFromText(body) || '',
      message.kind === 'mms' ? 'mms' : 'sms',
      Number(message.mediaCount || 0),
      String(message.receivedAt || new Date().toISOString())
    )
    .run();
  const inserted = Number(result?.meta?.changes || 0) > 0;
  if (inserted) await trimLineMessages(env, line.id);
  return inserted;
}

export async function storeOutboundMessage(env, line, message) {
  const id = String(message?.id || '').trim();
  if (!line?.id || !id) return false;
  const body = String(message.text || '');
  const peer = String(message.to || '').slice(0, 32);
  await env.DB.prepare(
    `INSERT OR IGNORE INTO phone_messages (
       id, line_id, user_id, from_number, to_number, peer_number, body, code, kind, media_count, direction, status, received_at
     ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'sms', 0, 'outbound', ?, ?)`
  )
    .bind(
      id,
      line.id,
      line.user_id,
      String(line.phone_number || ''),
      peer,
      peer,
      body,
      extractCodeFromText(body) || '',
      String(message.status || 'queued'),
      String(message.sentAt || new Date().toISOString())
    )
    .run();
  await trimLineMessages(env, line.id);
  return true;
}

export async function updateMessageStatus(env, messageId, status) {
  const id = String(messageId || '').trim();
  const next = String(status || '').trim();
  if (!id || !next) return false;
  const result = await env.DB.prepare(`UPDATE phone_messages SET status = ? WHERE id = ? AND direction = 'outbound'`)
    .bind(next, id)
    .run();
  return Number(result?.meta?.changes || 0) > 0;
}

export async function listLineMessages(env, lineId, { limit = 50 } = {}) {
  const size = Math.min(Math.max(Number(limit) || 50, 1), MAX_MESSAGES_PER_LINE);
  const result = await env.DB.prepare(
    `SELECT id, from_number, to_number, peer_number, body, code, kind, media_count, direction, status, received_at, read_at
     FROM phone_messages WHERE line_id = ? ORDER BY received_at DESC LIMIT ?`
  )
    .bind(lineId, size)
    .all();
  return (result?.results || []).map(publicMessageView);
}

export async function listLineThreads(env, lineId, { limit = 50 } = {}) {
  const size = Math.min(Math.max(Number(limit) || 50, 1), MAX_MESSAGES_PER_LINE);
  const result = await env.DB.prepare(
    `SELECT peer_number,
            MAX(received_at) AS last_at,
            SUM(CASE WHEN read_at IS NULL AND direction = 'inbound' THEN 1 ELSE 0 END) AS unread
     FROM phone_messages
     WHERE line_id = ? AND peer_number != ''
     GROUP BY peer_number
     ORDER BY last_at DESC
     LIMIT ?`
  )
    .bind(lineId, size)
    .all();
  const threads = [];
  for (const row of result?.results || []) {
    const last = await env.DB.prepare(
      `SELECT id, from_number, to_number, peer_number, body, code, kind, media_count, direction, status, received_at, read_at
       FROM phone_messages WHERE line_id = ? AND peer_number = ? ORDER BY received_at DESC LIMIT 1`
    )
      .bind(lineId, row.peer_number)
      .first();
    threads.push({
      peer: String(row.peer_number),
      peerDisplay: formatUsNumber(row.peer_number) || String(row.peer_number),
      lastAt: String(row.last_at || ''),
      unread: Number(row.unread || 0),
      lastMessage: last ? publicMessageView(last) : null
    });
  }
  return threads;
}

export async function listThreadMessages(env, lineId, peerNumber, { limit = 200 } = {}) {
  const size = Math.min(Math.max(Number(limit) || 200, 1), MAX_MESSAGES_PER_LINE);
  const result = await env.DB.prepare(
    `SELECT id, from_number, to_number, peer_number, body, code, kind, media_count, direction, status, received_at, read_at
     FROM phone_messages WHERE line_id = ? AND peer_number = ? ORDER BY received_at ASC LIMIT ?`
  )
    .bind(lineId, peerNumber, size)
    .all();
  return (result?.results || []).map(publicMessageView);
}

export async function markThreadRead(env, lineId, peerNumber) {
  await env.DB.prepare(
    `UPDATE phone_messages SET read_at = ? WHERE line_id = ? AND peer_number = ? AND read_at IS NULL AND direction = 'inbound'`
  )
    .bind(new Date().toISOString(), lineId, peerNumber)
    .run();
}

export async function countUnread(env, lineId) {
  const row = await env.DB.prepare(
    `SELECT COUNT(*) AS total FROM phone_messages
     WHERE line_id = ? AND read_at IS NULL AND direction = 'inbound'`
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
  const from = String(row.from_number || '');
  const to = String(row.to_number || '');
  const peer = String(row.peer_number || '') || from;
  return {
    id: String(row.id),
    from,
    fromDisplay: formatUsNumber(from) || from,
    to,
    toDisplay: formatUsNumber(to) || to,
    peer,
    peerDisplay: formatUsNumber(peer) || peer,
    text: String(row.body || ''),
    code: String(row.code || ''),
    kind: String(row.kind || 'sms'),
    mediaCount: Number(row.media_count || 0),
    direction: String(row.direction || 'inbound'),
    status: String(row.status || ''),
    receivedAt: String(row.received_at || ''),
    unread: !row.read_at && String(row.direction || 'inbound') === 'inbound'
  };
}

// ---------------------------------------------------------------------------
// Voice credentials and call log
// ---------------------------------------------------------------------------

export async function saveLineVoiceCredential(env, lineId, { credentialId, sipUsername }) {
  const now = new Date().toISOString();
  await env.DB.prepare(
    `UPDATE phone_lines SET voice_credential_id = ?, voice_sip_username = ?, updated_at = ? WHERE id = ?`
  )
    .bind(String(credentialId || ''), String(sipUsername || ''), now, lineId)
    .run();
}

export async function ensureLineVoiceCredential(env, line, provider) {
  const existingId = String(line?.voice_credential_id || '').trim();
  const existingUser = String(line?.voice_sip_username || '').trim();
  const cred = await provider.ensureVoiceCredential({
    lineId: line.id,
    existing: existingId && existingUser ? { credentialId: existingId, sipUsername: existingUser } : null
  });
  if (cred.credentialId !== existingId || cred.sipUsername !== existingUser) {
    await saveLineVoiceCredential(env, line.id, cred);
  }
  return cred;
}

export function publicCallView(row) {
  if (!row) return null;
  return {
    id: String(row.id),
    direction: String(row.direction || ''),
    peer: String(row.peer_number || ''),
    peerDisplay: formatUsNumber(row.peer_number) || String(row.peer_number || ''),
    status: String(row.status || ''),
    startedAt: String(row.started_at || ''),
    endedAt: row.ended_at || null,
    durationSeconds: Number(row.duration_seconds || 0)
  };
}

export async function insertPhoneCall(env, line, values) {
  const id = String(values.id || crypto.randomUUID());
  const now = String(values.startedAt || new Date().toISOString());
  await env.DB.prepare(
    `INSERT INTO phone_calls (
       id, line_id, user_id, direction, peer_number, status, provider_call_id, started_at, ended_at, duration_seconds, billed_seconds
     ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, NULL, 0, 0)`
  )
    .bind(
      id,
      line.id,
      line.user_id,
      String(values.direction || 'outbound'),
      String(values.peerNumber || ''),
      String(values.status || 'ringing'),
      String(values.providerCallId || ''),
      now
    )
    .run();
  return env.DB.prepare('SELECT * FROM phone_calls WHERE id = ?').bind(id).first();
}

export async function findCallByProviderId(env, providerCallId) {
  const id = String(providerCallId || '').trim();
  if (!id) return null;
  return env.DB.prepare(`SELECT * FROM phone_calls WHERE provider_call_id = ? ORDER BY started_at DESC LIMIT 1`)
    .bind(id)
    .first();
}

export async function findCallById(env, callId, lineId) {
  const id = String(callId || '').trim();
  if (!id) return null;
  if (lineId) {
    return env.DB.prepare(`SELECT * FROM phone_calls WHERE id = ? AND line_id = ?`).bind(id, lineId).first();
  }
  return env.DB.prepare(`SELECT * FROM phone_calls WHERE id = ?`).bind(id).first();
}

/**
 * One-time claim of an outbound connect instruction fetch. Unknown ids and
 * already-used rows return null so a replay cannot dial a new destination.
 */
export async function claimOutboundConnect(env, callId) {
  const id = String(callId || '').trim();
  if (!id) return null;
  const result = await env.DB.prepare(
    `UPDATE phone_calls SET status = 'connecting'
     WHERE id = ? AND direction = 'outbound' AND status = 'ringing'`
  )
    .bind(id)
    .run();
  if (!Number(result?.meta?.changes || 0)) return null;
  return env.DB.prepare('SELECT * FROM phone_calls WHERE id = ?').bind(id).first();
}

export async function updatePhoneCall(env, callId, values) {
  const row = await env.DB.prepare('SELECT * FROM phone_calls WHERE id = ?').bind(callId).first();
  if (!row) return null;
  const status = values.status ?? row.status;
  const endedAt = values.endedAt ?? row.ended_at;
  const duration = values.durationSeconds ?? row.duration_seconds;
  const billed = values.billedSeconds ?? row.billed_seconds;
  const providerCallId = values.providerCallId ?? row.provider_call_id;
  await env.DB.prepare(
    `UPDATE phone_calls
     SET status = ?, ended_at = ?, duration_seconds = ?, billed_seconds = ?, provider_call_id = ?
     WHERE id = ?`
  )
    .bind(status, endedAt, Number(duration || 0), Number(billed || 0), String(providerCallId || ''), callId)
    .run();
  return env.DB.prepare('SELECT * FROM phone_calls WHERE id = ?').bind(callId).first();
}

export async function listLineCalls(env, lineId, { limit = 40 } = {}) {
  const size = Math.min(Math.max(Number(limit) || 40, 1), 100);
  const result = await env.DB.prepare(
    `SELECT * FROM phone_calls WHERE line_id = ? ORDER BY started_at DESC LIMIT ?`
  )
    .bind(lineId, size)
    .all();
  return (result?.results || []).map(publicCallView);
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
        if (next.voice_credential_id && typeof provider.deleteVoiceCredential === 'function') {
          await provider.deleteVoiceCredential(next.voice_credential_id).catch(() => null);
        }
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
