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
 * Matches `code: 'account_limit'` and the 402 Payment Required status the API uses.
 * @param {unknown} error
 */
export function isAccountLimitError(error) {
  if (!error || typeof error !== 'object') return false;
  const code = /** @type {{ code?: unknown }} */ (error).code;
  if (code === ACCOUNT_LIMIT_CODE) return true;
  const status = Number(/** @type {{ status?: unknown }} */ (error).status);
  return status === 402;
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
    cta: `Try Premium free for ${PREMIUM_YEARLY_TRIAL_DAYS} days`,
    dismiss: 'Not now',
    finePrint: `The ${PREMIUM_YEARLY_TRIAL_DAYS}-day trial is on the yearly plan (${yearly}/year) and asks for a card. Cancel before the trial ends and you won't be charged.`
  };
}
