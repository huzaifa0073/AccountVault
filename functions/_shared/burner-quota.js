import { normalizeUsername } from './auth.js';
import { getEntitlement } from './billing.js';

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

export async function ensureBurnerTables(env) {
  if (!env.DB) throw new Error('D1 database binding DB is not configured.');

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
      quota_refund_token TEXT NOT NULL DEFAULT '',
      quota_refunded_at TEXT,
      canceled_at TEXT,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      PRIMARY KEY (order_id, user_id)
    )`),
    env.DB.prepare(
      `CREATE INDEX IF NOT EXISTS idx_burner_orders_user_period ON burner_orders(user_id, period, updated_at DESC)`
    )
  ]);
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

function refundToken(orderId, now) {
  if (globalThis.crypto?.randomUUID) return globalThis.crypto.randomUUID();
  return `${orderId}:${now}:${Math.random().toString(36).slice(2)}`;
}

/**
 * Stores the provider's current state for an order that belongs to this user.
 * Existing orders created before this table was introduced are adopted only
 * when they are the usage record's current order, so a caller cannot claim a
 * different customer's shared-provider order.
 */
export async function syncBurnerOrder(env, userId, order, { trustedPurchase = false } = {}) {
  const orderId = burnerOrderId(order);
  if (!orderId) return false;

  await ensureBurnerTables(env);
  const period = burnerPeriodKey();
  const now = new Date().toISOString();

  if (!trustedPurchase) {
    const usage = await env.DB.prepare(
      `SELECT last_order_id FROM burner_usage
       WHERE user_id = ? AND period = ? AND buy_count > 0`
    )
      .bind(userId, period)
      .first();
    if (String(usage?.last_order_id || '') !== orderId) return false;
  }

  const smsReceived = burnerOrderHasSms(order) ? 1 : 0;
  await env.DB.prepare(
    `INSERT INTO burner_orders (
       order_id, user_id, period, status, sms_received, created_at, updated_at
     ) VALUES (?, ?, ?, ?, ?, ?, ?)
     ON CONFLICT(order_id, user_id) DO UPDATE SET
       status = excluded.status,
       sms_received = CASE
         WHEN burner_orders.sms_received = 1 OR excluded.sms_received = 1 THEN 1
         ELSE 0
       END,
       canceled_at = CASE
         WHEN upper(excluded.status) IN ('CANCELED', 'CANCELLED') THEN excluded.updated_at
         ELSE burner_orders.canceled_at
       END,
       updated_at = excluded.updated_at`
  )
    .bind(orderId, userId, period, String(order?.status || ''), smsReceived, now, now)
    .run();

  return true;
}

/**
 * Refunds a monthly credit exactly once for a confirmed, unused cancellation.
 * The order marker and usage decrement are in one D1 batch, making repeated
 * cancel requests harmless and keeping D1 as the quota authority.
 */
export async function refundUnusedBurnerOrder(env, userId, order) {
  const orderId = burnerOrderId(order);
  if (!orderId || !isCanceledBurnerOrder(order) || burnerOrderHasSms(order)) return false;

  await ensureBurnerTables(env);
  const period = burnerPeriodKey();
  const now = new Date().toISOString();
  const token = refundToken(orderId, now);
  const status = String(order?.status || 'Canceled');

  const results = await env.DB.batch([
    env.DB.prepare(
      `UPDATE burner_orders
       SET status = ?, canceled_at = ?, quota_refund_token = ?, quota_refunded_at = ?, updated_at = ?
       WHERE order_id = ? AND user_id = ? AND period = ?
         AND sms_received = 0 AND quota_refund_token = ''`
    ).bind(status, now, token, now, now, orderId, userId, period),
    env.DB.prepare(
      `UPDATE burner_usage
       SET buy_count = CASE WHEN buy_count > 0 THEN buy_count - 1 ELSE 0 END,
           updated_at = ?
       WHERE user_id = ? AND period = ? AND buy_count > 0
         AND EXISTS (
           SELECT 1 FROM burner_orders
           WHERE order_id = ? AND user_id = ? AND period = ?
             AND quota_refund_token = ?
         )`
    ).bind(now, userId, period, orderId, userId, period, token)
  ]);

  return Number(results?.[0]?.meta?.changes || 0) > 0;
}

/** Records an order state and applies the one-time unused-cancellation refund when eligible. */
export async function reconcileBurnerOrder(
  env,
  userId,
  order,
  { allowRefund = true, ...syncOptions } = {}
) {
  const tracked = await syncBurnerOrder(env, userId, order, syncOptions);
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
  // Test allowlist users get Premium burner access without a Stripe sub.
  const plan = allowlisted && !isPaidBurnerPlan(entitlement.plan)
    ? 'premium'
    : entitlement.plan || 'free';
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
  const paid = isPaidBurnerPlan(plan);

  return {
    plan,
    paid,
    allowlisted,
    period,
    limit,
    used,
    remaining,
    canBrowse: paid,
    canBuy: paid && remaining > 0,
    reason: !paid
      ? 'Burner numbers are included with Premium.'
      : remaining <= 0
        ? 'You have used your 1 burner number for this month. Quota resets next month.'
        : ''
  };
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

export function publicQuotaView(access) {
  return {
    plan: access.plan,
    period: access.period,
    limit: access.limit,
    used: access.used,
    remaining: access.remaining,
    canBuy: access.canBuy,
    canBrowse: access.canBrowse,
    reason: access.reason || ''
  };
}
