import { normalizeUsername } from './auth.js';
import { getEntitlement } from './billing.js';
import { SCHEMA_KEYS, ensureSchema } from './schema-meta.js';

/** Monthly burner number buys included per plan. */
export const BURNER_MONTHLY_LIMITS = Object.freeze({
  free: 0,
  premium: 1,
  pro: 1
});

/** Always-allowed test accounts (still subject to monthly quota). */
const DEFAULT_BURNER_ALLOWLIST = Object.freeze(['hatchenberg']);

export function burnerPeriodKey(date = new Date()) {
  const year = date.getUTCFullYear();
  const month = String(date.getUTCMonth() + 1).padStart(2, '0');
  return `${year}-${month}`;
}

export function burnerAllowlist(env) {
  const fromEnv = String(env?.BURNER_ALLOWLIST || '')
    .split(',')
    .map((value) => normalizeUsername(value))
    .filter(Boolean);
  return new Set([...DEFAULT_BURNER_ALLOWLIST, ...fromEnv]);
}

export function isBurnerAllowlisted(env, userId) {
  const id = normalizeUsername(userId);
  if (!id) return false;
  const allowed = burnerAllowlist(env);
  if (allowed.has(id)) return true;
  // Google sessions use email; match local-part too (hatchenberg@...).
  const localPart = id.includes('@') ? id.split('@')[0] : '';
  return Boolean(localPart && allowed.has(localPart));
}

export const BURNER_SCHEMA_VERSION = 1;

export async function ensureBurnerTables(env) {
  if (!env.DB) throw new Error('D1 database binding DB is not configured.');
  return ensureSchema(env, SCHEMA_KEYS.burner, BURNER_SCHEMA_VERSION, () => createBurnerTables(env));
}

async function createBurnerTables(env) {
  await env.DB.batch([
    env.DB.prepare(`CREATE TABLE IF NOT EXISTS burner_usage (
      user_id TEXT NOT NULL,
      period TEXT NOT NULL,
      buy_count INTEGER NOT NULL DEFAULT 0,
      last_order_id TEXT NOT NULL DEFAULT '',
      last_product TEXT NOT NULL DEFAULT '',
      last_country TEXT NOT NULL DEFAULT '',
      last_price REAL,
      updated_at TEXT NOT NULL,
      PRIMARY KEY (user_id, period)
    )`),
    env.DB.prepare(
      `CREATE INDEX IF NOT EXISTS idx_burner_usage_period ON burner_usage(period, updated_at DESC)`
    ),
    env.DB.prepare(`CREATE TABLE IF NOT EXISTS burner_orders (
      order_id TEXT NOT NULL,
      user_id TEXT NOT NULL,
      period TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT '',
      sms_received INTEGER NOT NULL DEFAULT 0,
      sms_json TEXT NOT NULL DEFAULT '[]',
      spend_source TEXT NOT NULL DEFAULT 'quota',
      quota_refund_token TEXT NOT NULL DEFAULT '',
      quota_refunded_at TEXT,
      canceled_at TEXT,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      PRIMARY KEY (order_id, user_id)
    )`),
    env.DB.prepare(
      `CREATE INDEX IF NOT EXISTS idx_burner_orders_user_period ON burner_orders(user_id, period, updated_at DESC)`
    ),
    env.DB.prepare(`CREATE TABLE IF NOT EXISTS number_credits (
      user_id TEXT PRIMARY KEY,
      balance INTEGER NOT NULL DEFAULT 0,
      updated_at TEXT NOT NULL
    )`),
    env.DB.prepare(`CREATE TABLE IF NOT EXISTS burner_purchase_locks (
      user_id TEXT NOT NULL,
      period TEXT NOT NULL,
      created_at TEXT NOT NULL,
      PRIMARY KEY (user_id, period)
    )`)
  ]);

  try {
    await env.DB.prepare(
      `ALTER TABLE burner_orders ADD COLUMN spend_source TEXT NOT NULL DEFAULT 'quota'`
    ).run();
  } catch {
    // Column already exists on newer databases.
  }
  try {
    await env.DB.prepare(
      `ALTER TABLE burner_orders ADD COLUMN sms_json TEXT NOT NULL DEFAULT '[]'`
    ).run();
  } catch {
    // Column already exists on newer databases.
  }
}

/**
 * Claims one short-lived purchase slot before contacting the provider. This
 * makes a double-click or concurrent request fail before it can buy a second
 * activation or consume another LoginScout quota credit.
 */
export async function claimBurnerPurchaseLock(env, userId) {
  const id = normalizeUsername(userId);
  if (!id) return false;
  await ensureBurnerTables(env);
  const now = new Date();
  const createdAt = now.toISOString();
  const expiredBefore = new Date(now.getTime() - 60_000).toISOString();
  const period = burnerPeriodKey(now);
  await env.DB.prepare(
    `DELETE FROM burner_purchase_locks
     WHERE user_id = ? AND period = ? AND created_at < ?`
  )
    .bind(id, period, expiredBefore)
    .run();
  try {
    await env.DB.prepare(
      `INSERT INTO burner_purchase_locks (user_id, period, created_at)
       VALUES (?, ?, ?)`
    )
      .bind(id, period, createdAt)
      .run();
    return true;
  } catch {
    return false;
  }
}

export async function releaseBurnerPurchaseLock(env, userId) {
  const id = normalizeUsername(userId);
  if (!id) return;
  await ensureBurnerTables(env);
  await env.DB.prepare(
    `DELETE FROM burner_purchase_locks WHERE user_id = ? AND period = ?`
  )
    .bind(id, burnerPeriodKey())
    .run();
}

function burnerOrderId(order) {
  return String(order?.id || '').trim();
}

export function burnerOrderHasSms(order) {
  return Boolean(
    order?.latestCode ||
      order?.latestSms ||
      (Array.isArray(order?.sms) && order.sms.length > 0)
  );
}

export function isCanceledBurnerOrder(order) {
  return ['CANCELED', 'CANCELLED'].includes(String(order?.status || '').trim().toUpperCase());
}

/**
 * The number closed without delivering a code: canceled (by the user or
 * early by 5sim) or timed out. 5sim returns the money for these, so the user
 * gets their monthly number or credit back too.
 */
export function isClosedUnusedBurnerOrder(order) {
  const status = String(order?.status || '').trim().toUpperCase();
  return (isCanceledBurnerOrder(order) || status === 'TIMEOUT') && !burnerOrderHasSms(order);
}

function refundToken(orderId, now) {
  if (globalThis.crypto?.randomUUID) return globalThis.crypto.randomUUID();
  return `${orderId}:${now}:${Math.random().toString(36).slice(2)}`;
}

function normalizeSpendSource(value) {
  return String(value || '').trim().toLowerCase() === 'credit' ? 'credit' : 'quota';
}

function safeStoredSms(order) {
  if (!Array.isArray(order?.sms)) return [];
  return order.sms
    .filter((item) => item && typeof item === 'object' && (item.text || item.code))
    .slice(0, 20)
    .map((item) => ({
      createdAt: String(item.createdAt || ''),
      sender: String(item.sender || ''),
      text: String(item.text || ''),
      code: String(item.code || '')
    }));
}

/** Returns a stored order only when it belongs to the authenticated user. */
export async function getOwnedBurnerOrder(env, userId, orderId) {
  const id = String(orderId || '').trim();
  if (!id || !userId) return null;
  await ensureBurnerTables(env);

  const row = await env.DB.prepare(
    `SELECT order_id, status, sms_received, sms_json, spend_source
     FROM burner_orders WHERE order_id = ? AND user_id = ?`
  )
    .bind(id, userId)
    .first();

  if (row) {
    let sms = [];
    try {
      const parsed = JSON.parse(String(row.sms_json || '[]'));
      if (Array.isArray(parsed)) sms = parsed;
    } catch {
      sms = [];
    }
    const latestSms = sms[0] || null;
    return {
      id: String(row.order_id),
      status: String(row.status || ''),
      sms,
      latestSms,
      latestCode: String(latestSms?.code || ''),
      smsReceived: Number(row.sms_received || 0) === 1,
      spendSource: normalizeSpendSource(row.spend_source)
    };
  }

  // Orders bought before burner_orders was introduced can be adopted only
  // when the current user's own usage row identifies the same activation.
  const legacy = await env.DB.prepare(
    `SELECT last_order_id FROM burner_usage
     WHERE user_id = ? AND period = ? AND buy_count > 0 AND last_order_id = ?`
  )
    .bind(userId, burnerPeriodKey(), id)
    .first();
  return legacy
    ? { id, status: '', sms: [], latestSms: null, latestCode: '', smsReceived: false, spendSource: 'quota' }
    : null;
}

export async function getExtraNumberCredits(env, userId) {
  const id = normalizeUsername(userId);
  if (!id || !env.DB) return 0;
  await ensureBurnerTables(env);
  const row = await env.DB.prepare('SELECT balance FROM number_credits WHERE user_id = ?')
    .bind(id)
    .first();
  return Math.max(0, Number(row?.balance || 0));
}

async function consumeExtraNumberCredit(env, userId) {
  const id = normalizeUsername(userId);
  if (!id) return false;
  await ensureBurnerTables(env);
  const result = await env.DB.prepare(
    `UPDATE number_credits
     SET balance = balance - 1, updated_at = ?
     WHERE user_id = ? AND balance > 0`
  )
    .bind(new Date().toISOString(), id)
    .run();
  return Number(result?.meta?.changes || 0) > 0;
}

/**
 * Stores the provider's current state for an order that belongs to this user.
 * Existing orders created before this table was introduced are adopted only
 * when they are the usage record's current order, so a caller cannot claim a
 * different customer's shared-provider order.
 */
export async function syncBurnerOrder(
  env,
  userId,
  order,
  { trustedPurchase = false, spendSource = '' } = {}
) {
  const orderId = burnerOrderId(order);
  if (!orderId) return false;

  await ensureBurnerTables(env);
  const period = burnerPeriodKey();
  const now = new Date().toISOString();

  if (!trustedPurchase) {
    const existing = await env.DB.prepare(
      `SELECT order_id FROM burner_orders WHERE order_id = ? AND user_id = ?`
    )
      .bind(orderId, userId)
      .first();
    if (!existing) {
      const usage = await env.DB.prepare(
        `SELECT last_order_id FROM burner_usage
         WHERE user_id = ? AND period = ? AND buy_count > 0`
      )
        .bind(userId, period)
        .first();
      if (String(usage?.last_order_id || '') !== orderId) return false;
    }
  }

  const smsReceived = burnerOrderHasSms(order) ? 1 : 0;
  const smsJson = JSON.stringify(safeStoredSms(order));
  const source = normalizeSpendSource(spendSource);
  await env.DB.prepare(
    `INSERT INTO burner_orders (
       order_id, user_id, period, status, sms_received, sms_json, spend_source, created_at, updated_at
     ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
     ON CONFLICT(order_id, user_id) DO UPDATE SET
       status = excluded.status,
       sms_received = CASE
         WHEN burner_orders.sms_received = 1 OR excluded.sms_received = 1 THEN 1
         ELSE 0
       END,
       sms_json = CASE
         WHEN excluded.sms_received = 1 THEN excluded.sms_json
         ELSE burner_orders.sms_json
       END,
       spend_source = CASE
         WHEN burner_orders.spend_source IN ('quota', 'credit') THEN burner_orders.spend_source
         ELSE excluded.spend_source
       END,
       canceled_at = CASE
         WHEN upper(excluded.status) IN ('CANCELED', 'CANCELLED') THEN excluded.updated_at
         ELSE burner_orders.canceled_at
       END,
       updated_at = excluded.updated_at`
  )
    .bind(
      orderId,
      userId,
      period,
      String(order?.status || ''),
      smsReceived,
      smsJson,
      source,
      now,
      now
    )
    .run();

  return true;
}

/**
 * Refunds exactly the balance source that was consumed, once, for a number
 * confirmed closed without a code (canceled or timed out). Monthly quota
 * purchases restore monthly quota; extra credit purchases restore 1 extra
 * credit. Repeated requests are harmless because the refund token can only
 * be written once.
 */
export async function refundUnusedBurnerOrder(env, userId, order) {
  const orderId = burnerOrderId(order);
  if (!orderId || !isClosedUnusedBurnerOrder(order)) return false;

  await ensureBurnerTables(env);
  const period = burnerPeriodKey();
  const now = new Date().toISOString();
  const token = refundToken(orderId, now);
  const status = String(order?.status || 'Canceled');
  const canceledAt = isCanceledBurnerOrder(order) ? now : null;
  const creditUserId = normalizeUsername(userId);

  const results = await env.DB.batch([
    env.DB.prepare(
      `UPDATE burner_orders
       SET status = ?, canceled_at = COALESCE(?, canceled_at), quota_refund_token = ?, quota_refunded_at = ?, updated_at = ?
       WHERE order_id = ? AND user_id = ? AND period = ?
         AND sms_received = 0 AND quota_refund_token = ''`
    ).bind(status, canceledAt, token, now, now, orderId, userId, period),
    env.DB.prepare(
      `UPDATE burner_usage
       SET buy_count = CASE WHEN buy_count > 0 THEN buy_count - 1 ELSE 0 END,
           updated_at = ?
       WHERE user_id = ? AND period = ? AND buy_count > 0
         AND EXISTS (
           SELECT 1 FROM burner_orders
           WHERE order_id = ? AND user_id = ? AND period = ?
             AND quota_refund_token = ?
             AND COALESCE(spend_source, 'quota') != 'credit'
         )`
    ).bind(now, userId, period, orderId, userId, period, token),
    env.DB.prepare(
      `INSERT INTO number_credits (user_id, balance, updated_at)
       SELECT ?, 1, ?
       WHERE EXISTS (
         SELECT 1 FROM burner_orders
         WHERE order_id = ? AND user_id = ? AND period = ?
           AND quota_refund_token = ?
           AND spend_source = 'credit'
       )
       ON CONFLICT(user_id) DO UPDATE SET
         balance = number_credits.balance + 1,
         updated_at = excluded.updated_at
       WHERE EXISTS (
         SELECT 1 FROM burner_orders
         WHERE order_id = ? AND user_id = ? AND period = ?
           AND quota_refund_token = ?
           AND spend_source = 'credit'
       )`
    ).bind(
      creditUserId,
      now,
      orderId,
      userId,
      period,
      token,
      orderId,
      userId,
      period,
      token
    )
  ]);

  return Number(results?.[0]?.meta?.changes || 0) > 0;
}

/** 5sim numbers last at most 20 minutes; anything older should have closed. */
const BURNER_ORDER_MAX_MINUTES = 20;

/**
 * This month's numbers that may have closed without a code while nobody was
 * watching, and were never refunded: bought more than 20 minutes ago, no code
 * stored, not finished, not already refunded. The newest few only, so a page
 * load never waits on a long list of provider lookups.
 */
export async function unsettledBurnerOrderIds(env, userId, { now = new Date(), limit = 3 } = {}) {
  await ensureBurnerTables(env);
  const cutoff = new Date(now.getTime() - BURNER_ORDER_MAX_MINUTES * 60_000).toISOString();
  const result = await env.DB.prepare(
    `SELECT order_id FROM burner_orders
     WHERE user_id = ? AND period = ? AND sms_received = 0 AND quota_refund_token = ''
       AND upper(status) NOT IN ('FINISHED', 'BANNED', 'RECEIVED')
       AND created_at < ?
     ORDER BY created_at DESC
     LIMIT ?`
  )
    .bind(userId, burnerPeriodKey(now), cutoff, limit)
    .all();
  return (result?.results || []).map((row) => String(row.order_id));
}

/** Records an order state and applies the one-time unused-cancellation refund when eligible. */
export async function reconcileBurnerOrder(
  env,
  userId,
  order,
  { allowRefund = true, spendSource = '', ...syncOptions } = {}
) {
  const tracked = await syncBurnerOrder(env, userId, order, { ...syncOptions, spendSource });
  if (!tracked) return { tracked: false, refunded: false };
  const refunded = allowRefund ? await refundUnusedBurnerOrder(env, userId, order) : false;
  return { tracked: true, refunded };
}

export async function currentBurnerOrderId(env, userId) {
  await ensureBurnerTables(env);
  const row = await env.DB.prepare(
    `SELECT last_order_id FROM burner_usage
     WHERE user_id = ? AND period = ? AND buy_count > 0`
  )
    .bind(userId, burnerPeriodKey())
    .first();
  return String(row?.last_order_id || '');
}

export function isPaidBurnerPlan(plan) {
  return plan === 'premium' || plan === 'pro';
}

export async function getBurnerAccess(env, userId) {
  const entitlement = await getEntitlement(env, userId);
  const allowlisted = isBurnerAllowlisted(env, userId);
  // Earned (referral/founding) Premium doesn't include paid SMS numbers:
  // each one costs real money, and free months are easy to farm.
  const basePlan = entitlement.rewardOnly ? 'free' : entitlement.plan || 'free';
  // Test allowlist users get Premium burner access without a Stripe sub.
  const plan = allowlisted && !isPaidBurnerPlan(basePlan) ? 'premium' : basePlan;
  const limit = Number(BURNER_MONTHLY_LIMITS[plan] ?? 0);
  const period = burnerPeriodKey();

  let used = 0;
  if (env.DB) {
    await ensureBurnerTables(env);
    const row = await env.DB.prepare(
      `SELECT buy_count FROM burner_usage WHERE user_id = ? AND period = ?`
    )
      .bind(userId, period)
      .first();
    used = Number(row?.buy_count || 0);
  }

  const remaining = Math.max(0, limit - used);
  const extraCredits = await getExtraNumberCredits(env, userId);
  const paid = isPaidBurnerPlan(plan);
  const canBuy = paid && (remaining > 0 || extraCredits > 0);

  return {
    plan,
    paid,
    allowlisted,
    period,
    limit,
    used,
    remaining,
    extraCredits,
    canBrowse: paid,
    canBuy,
    reason: !paid
      ? 'Burner numbers are included with Premium.'
      : remaining <= 0 && extraCredits <= 0
        ? 'You have used your monthly burner quota and have no extra credits remaining.'
        : ''
  };
}

async function rememberLastBurnerOrder(
  env,
  userId,
  { orderId = '', product = '', country = '', price = null } = {}
) {
  const period = burnerPeriodKey();
  const now = new Date().toISOString();
  await env.DB.prepare(
    `INSERT INTO burner_usage (user_id, period, buy_count, updated_at)
     VALUES (?, ?, 0, ?)
     ON CONFLICT(user_id, period) DO NOTHING`
  )
    .bind(userId, period, now)
    .run();
  await env.DB.prepare(
    `UPDATE burner_usage
     SET updated_at = ?,
         last_order_id = ?,
         last_product = ?,
         last_country = ?,
         last_price = ?
     WHERE user_id = ? AND period = ?`
  )
    .bind(
      now,
      String(orderId || ''),
      String(product || ''),
      String(country || ''),
      price == null || Number.isNaN(Number(price)) ? null : Number(price),
      userId,
      period
    )
    .run();
}

/**
 * Reserve one monthly buy slot after a successful 5sim purchase.
 * Returns false if the user already hit the limit (race / double-submit).
 */
export async function consumeBurnerBuy(
  env,
  userId,
  { orderId = '', product = '', country = '', price = null, limit = 1 } = {}
) {
  if (!env.DB) {
    const error = new Error('D1 database binding DB is not configured.');
    error.status = 500;
    throw error;
  }

  await ensureBurnerTables(env);
  const period = burnerPeriodKey();
  const now = new Date().toISOString();
  const maxBuys = Math.max(0, Number(limit) || 0);

  await env.DB.prepare(
    `INSERT INTO burner_usage (user_id, period, buy_count, updated_at)
     VALUES (?, ?, 0, ?)
     ON CONFLICT(user_id, period) DO NOTHING`
  )
    .bind(userId, period, now)
    .run();

  const result = await env.DB.prepare(
    `UPDATE burner_usage
     SET buy_count = buy_count + 1,
         updated_at = ?,
         last_order_id = ?,
         last_product = ?,
         last_country = ?,
         last_price = ?
     WHERE user_id = ? AND period = ? AND buy_count < ?`
  )
    .bind(
      now,
      String(orderId || ''),
      String(product || ''),
      String(country || ''),
      price == null || Number.isNaN(Number(price)) ? null : Number(price),
      userId,
      period,
      maxBuys
    )
    .run();

  const changed = Number(result?.meta?.changes || 0);
  return changed > 0;
}

/**
 * Spend monthly included quota first. Once that is exhausted, spend 1 extra
 * credit from the same `number_credits` table the admin grant UI writes.
 */
export async function consumeBurnerPurchase(
  env,
  userId,
  { orderId = '', product = '', country = '', price = null, limit = 1 } = {}
) {
  const details = { orderId, product, country, price, limit };
  const usedQuota = await consumeBurnerBuy(env, userId, details);
  if (usedQuota) return { consumed: true, source: 'quota' };

  const usedCredit = await consumeExtraNumberCredit(env, userId);
  if (usedCredit) {
    await rememberLastBurnerOrder(env, userId, details);
    return { consumed: true, source: 'credit' };
  }

  return { consumed: false, source: '' };
}

export function publicQuotaView(access) {
  return {
    plan: access.plan,
    period: access.period,
    limit: access.limit,
    used: access.used,
    remaining: access.remaining,
    extraCredits: Number(access.extraCredits || 0),
    canBuy: access.canBuy,
    canBrowse: access.canBrowse,
    reason: access.reason || ''
  };
}
