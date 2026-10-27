import { PLAN_DETAILS } from '../constants.js';
import { PREMIUM_YEARLY_PRICE, PREMIUM_YEARLY_TRIAL_DAYS, formatMoney } from '../../lib/redesign/pricing.js';

/** Vault API `code` when a save/register is over the plan's account cap. */
export const ACCOUNT_LIMIT_CODE = 'account_limit';

/** `openUpgrade(reason)` value that opens the friendly Free-limit prompt. */
export const ACCOUNT_LIMIT_UPGRADE_REASON = 'account_limit';

export const ACCOUNT_LIMIT_CHECKOUT_PLAN = 'premium';
export const ACCOUNT_LIMIT_CHECKOUT_INTERVAL = 'yearly';

/**
 * True when the vault API rejected a write because the plan is full.
 * Only `code: 'account_limit'` counts — a bare 402 is not enough.
 * @param {unknown} error
 */
export function isAccountLimitError(error) {
  if (!error || typeof error !== 'object') return false;
  return /** @type {{ code?: unknown }} */ (error).code === ACCOUNT_LIMIT_CODE;
}

/**
 * Premium, Pro, or a Stripe trial. Defaults (`plan: 'free'`) are not paid.
 * @param {{ plan?: unknown, status?: unknown } | null | undefined} billing
 */
export function isPaidOrTrialingPlan(billing) {
  const plan = String(billing?.plan || '');
  if (plan === 'premium' || plan === 'pro') return true;
  return String(billing?.status || '') === 'trialing';
}

/**
 * The Free-cap prompt is only for a successfully loaded Free plan.
 * While billing is loading or failed, the server enforces the cap.
 * @param {boolean} billingReady
 * @param {{ plan?: unknown, status?: unknown } | null | undefined} billing
 */
export function canOpenAccountLimitPrompt(billingReady, billing) {
  if (isPaidOrTrialingPlan(billing)) return false;
  return Boolean(billingReady) && billing?.plan === 'free';
}

/**
 * Client-side "vault is full" — only after a successful status load on Free.
 * @param {{
 *   billingReady?: boolean,
 *   plan?: unknown,
 *   status?: unknown,
 *   limit?: number | null,
 *   accountCount?: number
 * }} opts
 */
export function isConfirmedFreeAtLimit({
  billingReady = false,
  plan = 'free',
  status = 'inactive',
  limit = PLAN_DETAILS.free.limit,
  accountCount = 0
} = {}) {
  if (!canOpenAccountLimitPrompt(billingReady, { plan, status })) return false;
  const cap = limit === null ? Infinity : Number(limit);
  return Number.isFinite(cap) && Number(accountCount) >= cap;
}

/**
 * Copy for the Free-plan "out of room" prompt. Limits come from PLAN_DETAILS
 * (kept in lockstep with PLAN_LIMITS by tests) — this does not change caps.
 * @param {typeof PLAN_DETAILS} [details]
 */
export function accountLimitPromptCopy(details = PLAN_DETAILS) {
  const freeLimit = details.free.limit;
  const premiumLimit = details.premium.limit;
  const yearly = formatMoney(PREMIUM_YEARLY_PRICE, { trimZeros: true });
  return {
    headline: "You're out of room",
    body: `The Free plan holds ${freeLimit} accounts. Premium holds ${premiumLimit}, so every alt gets a spot.`,
    /** Android app (Google Play): no trial, price, or checkout. */
    appBody: `The Free plan holds ${freeLimit} accounts. Room for ${premiumLimit} accounts is part of LoginScout Premium.`,
    cta: `Try Premium free for ${PREMIUM_YEARLY_TRIAL_DAYS} days`,
    dismiss: 'Not now',
    finePrint: `The ${PREMIUM_YEARLY_TRIAL_DAYS}-day trial is on the yearly plan (${yearly}/year) and asks for a card. Cancel before the trial ends and you won't be charged.`
  };
}
