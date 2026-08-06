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
    )
  ]);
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
