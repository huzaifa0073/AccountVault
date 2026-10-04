import {
  identityMatchesAllowlist,
  json,
  normalizeUsername,
  parseAllowlist,
  readSession
} from './auth.js';
import { verifyPinAttempt } from './pin-guard.js';
import { MAIL_LIST_TTL_MS, memoryGet, memorySet } from './short-cache.js';

export const PLAN_LIMITS = Object.freeze({
  free: 5,
  premium: 100,
  pro: null
});

/** Premium and Pro (including complimentary Premium via getEntitlement). */
export function isPaidPlan(plan) {
  return plan === 'premium' || plan === 'pro';
}

const ACTIVE_STATUSES = new Set(['active', 'trialing']);

/** Stripe statuses that unlock Premium / Pro in getEntitlement. */
export function isEntitledBillingStatus(status) {
  return ACTIVE_STATUSES.has(status);
}

/**
 * True when the vault already has a real Stripe subscription (not an admin
 * complimentary `comp:` row). Used to skip a second Premium yearly trial.
 */
export function hasRealStripeSubscription(subscription) {
  const id = String(subscription?.stripe_subscription_id || '').trim();
  return Boolean(id) && !id.startsWith('comp:');
}

/**
 * Checkout Session `payment_status` is not a subscription status.
 * Trial checkouts complete with `no_payment_required`, not `paid`.
 */
export function statusFromCheckoutPayment(paymentStatus) {
  if (paymentStatus === 'paid') return 'active';
  if (paymentStatus === 'no_payment_required') return 'trialing';
  return 'incomplete';
}

/** Automatic complimentary Premium via FREE_PREMIUM_ALLOWLIST / COMPED_USERS. */
function isFreePremiumIdentity(env, userId) {
  return identityMatchesAllowlist(
    parseAllowlist(env?.FREE_PREMIUM_ALLOWLIST || env?.COMPED_USERS || ''),
    userId
  );
}

// Schema setup runs once per D1 binding instead of on every entitlement read.
const billingSchemaReady = new WeakMap();

export async function ensureBillingTables(env) {
  if (!env.DB) throw new Error('D1 database binding DB is not configured.');
  let ready = billingSchemaReady.get(env.DB);
  if (!ready) {
    ready = createBillingTables(env).catch((error) => {
      billingSchemaReady.delete(env.DB);
      throw error;
    });
    billingSchemaReady.set(env.DB, ready);
  }
  await ready;
}

async function createBillingTables(env) {
  await env.DB.batch([
    env.DB.prepare(`CREATE TABLE IF NOT EXISTS vault_subscriptions (
      user_id TEXT PRIMARY KEY,
      stripe_customer_id TEXT UNIQUE,
      stripe_subscription_id TEXT UNIQUE,
      plan TEXT NOT NULL DEFAULT 'free',
      status TEXT NOT NULL DEFAULT 'inactive',
      current_period_end INTEGER,
      cancel_at_period_end INTEGER NOT NULL DEFAULT 0,
      updated_at TEXT NOT NULL
    )`),
    env.DB.prepare(`CREATE TABLE IF NOT EXISTS vault_usage (
      user_id TEXT PRIMARY KEY,
      account_count INTEGER NOT NULL DEFAULT 0,
      updated_at TEXT NOT NULL
    )`),
    env.DB.prepare(`CREATE TABLE IF NOT EXISTS stripe_events (
      event_id TEXT PRIMARY KEY,
      processed_at TEXT NOT NULL
    )`)
  ]);
}

export function planFromPriceId(priceId, env) {
  const prices = {
    [env.STRIPE_PRICE_PREMIUM_MONTHLY]: 'premium',
    [env.STRIPE_PRICE_PREMIUM_YEARLY]: 'premium',
    [env.STRIPE_PRICE_PRO_MONTHLY]: 'pro',
    [env.STRIPE_PRICE_PRO_YEARLY]: 'pro'
  };
  return prices[priceId] || 'free';
}

export function priceIdFor(plan, interval, env) {
  const key = `STRIPE_PRICE_${String(plan).toUpperCase()}_${String(interval).toUpperCase()}`;
  return env[key] || '';
}

export async function resolveBillingUser(request, env, body = {}) {
  const session = await readSession(request, env);
  if (session?.email) {
    return {
      userId: session.email,
      email: session.email,
      name: String(session.name || '').trim(),
      method: 'google'
    };
  }

  const username = normalizeUsername(body.username);
  const authHash = String(body.authHash ?? '');
  if (!username || !/^[a-f0-9]{64}$/.test(authHash) || !env.DB) return null;

  const user = await env.DB.prepare('SELECT auth_hash FROM vault_users WHERE username = ?')
    .bind(username)
    .first();
  // Same attempt limits as vault sign-in; a locked username gets null (401) here.
  const attempt = await verifyPinAttempt(env, request, {
    username,
    authHash,
    storedHash: user?.auth_hash,
    exists: Boolean(user)
  });
  if (!attempt.ok) return null;

  return { userId: username, email: username.includes('@') ? username : '', name: '', method: 'username' };
}

export async function getEntitlement(env, userId) {
  const cacheKey = `entitlement:${normalizeUsername(userId)}`;
  const cached = memoryGet(cacheKey, env);
  if (cached) return cached;
  await ensureBillingTables(env);
  const [subscription, usage] = await Promise.all([
    env.DB.prepare(`SELECT plan, status, current_period_end, cancel_at_period_end, stripe_customer_id
      FROM vault_subscriptions WHERE user_id = ?`)
      .bind(userId)
      .first(),
    env.DB.prepare('SELECT account_count FROM vault_usage WHERE user_id = ?')
      .bind(userId)
      .first()
  ]);

  const paid = subscription && isEntitledBillingStatus(subscription.status);
  let plan = paid && (subscription.plan === 'premium' || subscription.plan === 'pro')
    ? subscription.plan
    : 'free';
  let status = subscription?.status || 'inactive';

  // Automatic complimentary Premium via FREE_PREMIUM_ALLOWLIST (no Stripe).
  if (plan === 'free' && isFreePremiumIdentity(env, userId)) {
    plan = 'premium';
    status = 'active';
  }

  const entitlement = {
    plan,
    status,
    limit: PLAN_LIMITS[plan],
    usage: Number(usage?.account_count || 0),
    usageTracked: Boolean(usage),
    currentPeriodEnd: subscription?.current_period_end || null,
    cancelAtPeriodEnd: Boolean(subscription?.cancel_at_period_end),
    hasBillingAccount: Boolean(subscription?.stripe_customer_id),
    complimentary: Boolean(
      (subscription && String(subscription.stripe_subscription_id || '').startsWith('comp:')) ||
        (plan !== 'free' && isFreePremiumIdentity(env, userId) && !paid)
    )
  };
  memorySet(cacheKey, entitlement, MAIL_LIST_TTL_MS, env);
  return entitlement;
}

export async function recordVaultUsage(env, userId, accountCount) {
  await ensureBillingTables(env);
  const now = new Date().toISOString();
  await env.DB.prepare(`INSERT INTO vault_usage (user_id, account_count, updated_at)
    VALUES (?, ?, ?)
    ON CONFLICT(user_id) DO UPDATE SET account_count = excluded.account_count, updated_at = excluded.updated_at`)
    .bind(userId, accountCount, now)
    .run();
}

export async function canStoreAccountCount(env, userId, accountCount) {
  const entitlement = await getEntitlement(env, userId);
  const limit = entitlement.limit;
  if (limit === null || accountCount <= limit) return { allowed: true, entitlement };

  // New vaults do not have a usage row yet. They still need to respect the
  // Free-plan limit on their first cloud save or registration.
  if (!entitlement.usageTracked) return { allowed: false, entitlement };

  // A downgrade never traps existing entries. Saving is allowed when the user is
  // not increasing their previously recorded count, while new entries stay blocked.
  return {
    allowed: accountCount <= entitlement.usage,
    entitlement
  };
}

export async function stripeRequest(env, path, params) {
  return stripeApi(env, 'POST', path, params);
}

/** Any Stripe call; GET/DELETE params go in the query string. */
export async function stripeApi(env, method, path, params = {}) {
  if (!env.STRIPE_SECRET_KEY) {
    const error = new Error('Stripe billing is not configured yet.');
    error.status = 503;
    throw error;
  }

  const query = new URLSearchParams(params);
  const hasBody = method === 'POST';
  const search = hasBody ? '' : query.toString();
  const url = `https://api.stripe.com/v1/${path}${search ? `?${search}` : ''}`;
  const response = await fetch(url, {
    method,
    headers: {
      authorization: `Bearer ${env.STRIPE_SECRET_KEY}`,
      ...(hasBody ? { 'content-type': 'application/x-www-form-urlencoded' } : {})
    },
    ...(hasBody ? { body: query } : {})
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    const error = new Error(data?.error?.message || 'Stripe could not complete that request.');
    error.status = response.status;
    throw error;
  }
  return data;
}

export function billingError(error) {
  return json({ error: error.message || 'Billing is temporarily unavailable.' }, error.status || 500);
}

/**
 * Ended events for a different Stripe subscription must not cancel an
 * entitled row. Rows are keyed by user_id, so a canceled unpaid checkout
 * (`sub_OTHER`) would otherwise overwrite a live trial (`sub_idswap`).
 */
export function isEndedEventForOtherSubscription(existing, incomingSubscriptionId, incomingStatus) {
  if (!existing || !isEntitledBillingStatus(existing.status)) return false;
  if (!['canceled', 'incomplete_expired'].includes(incomingStatus)) return false;
  const tracked = String(existing.stripe_subscription_id || '').trim();
  const incoming = String(incomingSubscriptionId || '').trim();
  return Boolean(tracked && incoming && tracked !== incoming);
}

export async function upsertSubscription(env, values) {
  await ensureBillingTables(env);
  if (values.userId && ['canceled', 'incomplete_expired'].includes(values.status)) {
    const existing = await env.DB.prepare(
      `SELECT stripe_subscription_id, status FROM vault_subscriptions WHERE user_id = ?`
    )
      .bind(values.userId)
      .first();
    if (isEndedEventForOtherSubscription(existing, values.subscriptionId, values.status)) {
      return;
    }
  }
  await env.DB.prepare(`INSERT INTO vault_subscriptions (
      user_id, stripe_customer_id, stripe_subscription_id, plan, status,
      current_period_end, cancel_at_period_end, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT(user_id) DO UPDATE SET
      stripe_customer_id = COALESCE(excluded.stripe_customer_id, vault_subscriptions.stripe_customer_id),
      stripe_subscription_id = COALESCE(excluded.stripe_subscription_id, vault_subscriptions.stripe_subscription_id),
      plan = excluded.plan,
      status = CASE
        WHEN vault_subscriptions.status IN ('active', 'trialing')
         AND excluded.status IN ('incomplete', 'inactive')
        THEN vault_subscriptions.status
        ELSE excluded.status
      END,
      current_period_end = COALESCE(excluded.current_period_end, vault_subscriptions.current_period_end),
      cancel_at_period_end = excluded.cancel_at_period_end,
      updated_at = excluded.updated_at`)
    .bind(
      values.userId,
      values.customerId || null,
      values.subscriptionId || null,
      values.plan || 'free',
      values.status || 'inactive',
      values.currentPeriodEnd || null,
      values.cancelAtPeriodEnd ? 1 : 0,
      new Date().toISOString()
    )
    .run();
}

/**
 * Apply a Checkout Session to vault_subscriptions without clobbering a
 * later (or earlier) `customer.subscription.*` event that already entitled
 * the user. Checkout objects have no period end and used to write
 * `incomplete` for trial (`no_payment_required`) sessions.
 *
 * IDs are fill-if-empty only (`COALESCE(existing, incoming)`). Preferring the
 * incoming checkout subscription would replace a live trial id with a later
 * unpaid session's id, so a cancel for that other sub would drop Premium.
 */
export async function upsertCheckoutSubscription(env, values) {
  await ensureBillingTables(env);
  const existing = await env.DB.prepare(
    `SELECT status FROM vault_subscriptions WHERE user_id = ?`
  )
    .bind(values.userId)
    .first();

  if (existing && isEntitledBillingStatus(existing.status)) {
    await env.DB.prepare(
      `UPDATE vault_subscriptions
       SET stripe_customer_id = COALESCE(NULLIF(stripe_customer_id, ''), ?),
           stripe_subscription_id = COALESCE(NULLIF(stripe_subscription_id, ''), ?),
           updated_at = ?
       WHERE user_id = ?`
    )
      .bind(
        values.customerId || null,
        values.subscriptionId || null,
        new Date().toISOString(),
        values.userId
      )
      .run();
    return;
  }

  await upsertSubscription(env, values);
}
