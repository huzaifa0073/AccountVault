/**
 * Pricing page data and math.
 *
 * Prices here are display copy only. The Stripe price actually charged is
 * resolved server-side in functions/api/billing/checkout.js from env vars,
 * so this module never talks to Stripe and never starts a purchase.
 */

export const PREMIUM_MONTHLY_PRICE = 4.99;
export const PREMIUM_YEARLY_PRICE = 49;
export const PREMIUM_YEARLY_TRIAL_DAYS = 3;
/** Private number add-on (any plan). Charged via STRIPE_PRICE_PRIVATE_NUMBER_MONTHLY. */
export const PRIVATE_NUMBER_MONTHLY_PRICE = 2.99;

/** @typedef {'monthly' | 'yearly'} BillingInterval */

export const BILLING_INTERVALS = /** @type {const} */ (['monthly', 'yearly']);
export const DEFAULT_BILLING_INTERVAL = /** @type {BillingInterval} */ ('yearly');

/** @param {unknown} value */
export function isBillingInterval(value) {
  return value === 'monthly' || value === 'yearly';
}

/** @param {number} value */
export function formatMoney(value, { trimZeros = false } = {}) {
  const fixed = value.toFixed(2);
  if (trimZeros && fixed.endsWith('.00')) return `$${fixed.slice(0, -3)}`;
  return `$${fixed}`;
}

/**
 * Everything the pricing UI needs to describe Premium for a billing interval.
 * Monthly:  $4.99 / month
 * Yearly:   $4.08 / month, billed $49 annually, saves $10.88 (≈18%).
 */
export function premiumPricing(interval = DEFAULT_BILLING_INTERVAL) {
  const yearlyAtMonthlyRate = PREMIUM_MONTHLY_PRICE * 12;
  const yearlySavings = yearlyAtMonthlyRate - PREMIUM_YEARLY_PRICE;
  const savingsPercent = Math.round((yearlySavings / yearlyAtMonthlyRate) * 100);
  const yearlyPerMonth = PREMIUM_YEARLY_PRICE / 12;

  const shared = {
    savingsPercent,
    savingsLabel: `Save ${savingsPercent}%`,
    yearlySavings,
    yearlySavingsLabel: `Save ${formatMoney(yearlySavings)}/year`,
    trialDays: PREMIUM_YEARLY_TRIAL_DAYS
  };

  if (interval === 'yearly') {
    return {
      ...shared,
      interval: 'yearly',
      perMonth: yearlyPerMonth,
      perMonthLabel: formatMoney(yearlyPerMonth),
      billedLabel: `Billed ${formatMoney(PREMIUM_YEARLY_PRICE, { trimZeros: true })} annually`,
      ctaLabel: 'Upgrade to Premium',
      ctaHint: `${PREMIUM_YEARLY_TRIAL_DAYS}-day free trial, then ${formatMoney(PREMIUM_YEARLY_PRICE, { trimZeros: true })}/year · Cancel anytime`
    };
  }

  return {
    ...shared,
    interval: 'monthly',
    perMonth: PREMIUM_MONTHLY_PRICE,
    perMonthLabel: formatMoney(PREMIUM_MONTHLY_PRICE),
    billedLabel: 'Billed monthly',
    ctaLabel: 'Upgrade to Premium',
    ctaHint: 'Cancel anytime · Secured by Stripe'
  };
}

/** Plan copy for the pricing page. Feature lists mirror the documented product (see core-pages.js). */
export const pricingPlans = [
  {
    id: 'free',
    name: 'Free',
    tagline: 'A private place to start with the accounts you use most.',
    featured: false,
    features: [
      { label: 'Up to 5 accounts' },
      { label: 'Local encryption' },
      { label: 'Notes & authenticator codes' },
      { label: 'Encrypted backups' }
    ],
    ctaLabel: 'Start free',
    ctaHint: 'No card required'
  },
  {
    id: 'premium',
    name: 'Premium',
    tagline: 'The full LoginScout experience for a library that keeps growing.',
    featured: true,
    badge: 'Recommended',
    features: [
      { label: 'Everything in Free' },
      { label: 'Up to 100 accounts', highlight: true },
      { label: 'Encrypted cloud sync' },
      { label: 'Private temp mailbox', detail: 'custom addresses' },
      { label: 'Quick links' },
      { label: 'Burner SMS numbers', detail: 'monthly quota' }
    ]
  }
];

/**
 * Side-by-side comparison rows. Values are either booleans or short strings.
 * @type {{ label: string, free: boolean | string, premium: boolean | string }[]}
 */
export const comparisonRows = [
  { label: 'Accounts in your vault', free: '5', premium: '100' },
  { label: 'Local encryption', free: true, premium: true },
  { label: 'Encrypted backups', free: true, premium: true },
  { label: 'Notes and authenticator codes', free: true, premium: true },
  { label: 'Store recovery email on the card', free: true, premium: true },
  { label: 'Private temp mailbox', free: false, premium: true },
  { label: 'Custom, pinned, and permanent addresses', free: false, premium: true },
  { label: 'Encrypted cloud sync', free: false, premium: true },
  { label: 'Quick links', free: false, premium: true },
  { label: 'Burner SMS numbers', free: false, premium: 'Monthly quota' },
  { label: 'Free trial', free: false, premium: `${PREMIUM_YEARLY_TRIAL_DAYS} days on annual` }
];

/**
 * Where a plan CTA sends the visitor. Both plans go through the existing
 * signup → onboarding → Stripe checkout flow; the query string only records
 * intent so onboarding can preselect the same interval. Nothing is charged here.
 * @param {'free' | 'premium'} plan
 * @param {BillingInterval} [interval]
 */
export function signupHrefFor(plan, interval = DEFAULT_BILLING_INTERVAL) {
  if (plan !== 'premium') return '/signup';
  const safeInterval = isBillingInterval(interval) ? interval : DEFAULT_BILLING_INTERVAL;
  return `/signup?plan=premium&interval=${safeInterval}`;
}

export const CHECKOUT_INTENT_KEY = 'loginscout.checkout-intent.v1';

/**
 * Remember which plan/interval the visitor picked on the marketing site so the
 * onboarding plan step can preselect it. Storage failures are ignored.
 * @param {{ plan: 'premium', interval: BillingInterval }} intent
 * @param {Storage | null | undefined} [storage]
 */
export function saveCheckoutIntent(intent, storage = defaultStorage()) {
  if (!storage || intent?.plan !== 'premium' || !isBillingInterval(intent.interval)) return false;
  try {
    storage.setItem(
      CHECKOUT_INTENT_KEY,
      JSON.stringify({ plan: 'premium', interval: intent.interval, at: Date.now() })
    );
    return true;
  } catch {
    return false;
  }
}

/**
 * @param {Storage | null | undefined} [storage]
 * @returns {{ plan: 'premium', interval: BillingInterval } | null}
 */
export function readCheckoutIntent(storage = defaultStorage()) {
  if (!storage) return null;
  try {
    const raw = storage.getItem(CHECKOUT_INTENT_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (parsed?.plan !== 'premium' || !isBillingInterval(parsed.interval)) return null;
    return { plan: 'premium', interval: parsed.interval };
  } catch {
    return null;
  }
}

/** @param {Storage | null | undefined} [storage] */
export function clearCheckoutIntent(storage = defaultStorage()) {
  if (!storage) return;
  try {
    storage.removeItem(CHECKOUT_INTENT_KEY);
  } catch {
    /* ignore */
  }
}

function defaultStorage() {
  try {
    return typeof sessionStorage === 'undefined' ? null : sessionStorage;
  } catch {
    return null;
  }
}
