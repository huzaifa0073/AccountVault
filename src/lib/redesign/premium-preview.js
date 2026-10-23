/**
 * Locked-preview copy and sample content for Premium-only app screens.
 * Display only. This module never talks to mail, phone, or Stripe APIs.
 */
import { PREMIUM_YEARLY_PRICE, PREMIUM_YEARLY_TRIAL_DAYS, formatMoney } from './pricing.js';

/**
 * Monthly burner buys. Must stay equal to BURNER_MONTHLY_LIMITS in
 * functions/_shared/burner-quota.js. Tests pin the two together so this
 * copy cannot drift if the quota changes.
 */
export const FREE_BURNER_MONTHLY = 0;
export const PREMIUM_BURNER_MONTHLY = 1;

export const PREMIUM_PREVIEW_CTA = 'Start 3-day free trial';
export const PREMIUM_PREVIEW_LOCK_LABEL = 'Locked: Premium feature';

export function isPaidVaultPlan(plan) {
  return plan === 'premium' || plan === 'pro';
}

/**
 * Decide what the Premium feature gate should render.
 * Billing starts as plan "free" before /api/billing/status returns, so we wait
 * for a successful load before showing the locked trial preview. A status
 * failure is an error with Retry, even when billingReady is still false.
 * Never a paywall or trial CTA on an unknown or failed plan.
 *
 * @param {{ billingReady?: boolean, billingLoading?: boolean, billingStatusError?: string, plan?: string }} [snap]
 * @returns {'loading' | 'error' | 'live' | 'preview'}
 */
export function premiumFeatureGateMode({
  billingReady = false,
  billingLoading = false,
  billingStatusError = '',
  plan = 'free'
} = {}) {
  if (String(billingStatusError || '').trim()) return 'error';
  if (!billingReady || billingLoading) return 'loading';
  if (isPaidVaultPlan(plan)) return 'live';
  return 'preview';
}

export function premiumPreviewFinePrint() {
  return `Yearly Premium only. Checkout asks for a card. Cancel before the ${PREMIUM_YEARLY_TRIAL_DAYS}-day trial ends and you will not be charged. Then ${formatMoney(PREMIUM_YEARLY_PRICE, { trimZeros: true })}/year.`;
}

export const PREMIUM_PREVIEW_BENEFITS = Object.freeze([
  'A private temp inbox tied to your vault, not a public dump',
  `${PREMIUM_BURNER_MONTHLY} burner number each month for SMS verification`
]);

export const TEMP_MAIL_PREVIEW = Object.freeze({
  feature: 'temp-mail',
  pageTitle: 'Temp inbox',
  pageSubtitle: 'Disposable inboxes for sign-ups and verification codes.',
  headline: 'See your private temp inbox',
  body: 'Premium issues a private mailbox for this vault. Free does not include a LoginScout-issued inbox. You can still save any recovery email on an account card.'
});

export const BURNER_PREVIEW = Object.freeze({
  feature: 'burner',
  pageTitle: 'Burner number',
  pageSubtitle: 'Disposable numbers for SMS verification',
  headline: 'See a burner number in your vault',
  body: `Premium includes ${PREMIUM_BURNER_MONTHLY} burner number per month for SMS verification. Free cannot buy or browse numbers.`
});

export const TEMP_MAIL_PREVIEW_SAMPLE = Object.freeze({
  exampleLabel: 'Example',
  address: 'inbox@example.com',
  local: 'inbox',
  domain: '@example.com',
  messages: Object.freeze([
    Object.freeze({
      id: 'preview-steam',
      from: 'Steam',
      subject: 'Steam Guard code',
      preview: 'Your Steam verification code is 847291.',
      time: '2m',
      unread: true
    }),
    Object.freeze({
      id: 'preview-epic',
      from: 'Epic Games',
      subject: 'Verify your email',
      preview: 'Use this code to finish creating your account.',
      time: '1h',
      unread: false
    }),
    Object.freeze({
      id: 'preview-discord',
      from: 'Discord',
      subject: 'Your Discord verification code',
      preview: 'Do not share this code with anyone.',
      time: 'Yesterday',
      unread: false
    })
  ]),
  reader: Object.freeze({
    from: 'Steam Support <noreply@steampowered.com>',
    subject: 'Steam Guard code',
    code: '847291',
    body: 'Use this code to sign in. LoginScout is showing an example message. This inbox is not real.'
  })
});

export const BURNER_PREVIEW_SAMPLE = Object.freeze({
  exampleLabel: 'Example',
  phone: '+1 (555) 010-0199',
  service: 'Steam',
  country: 'United States',
  status: 'Waiting for SMS',
  code: '482193',
  smsFrom: 'Steam',
  smsText: 'Your Steam verification code is 482193. Do not share it.',
  monthlyRemaining: FREE_BURNER_MONTHLY,
  monthlyLimit: FREE_BURNER_MONTHLY,
  quotaLabel: 'Premium only'
});

/** @param {'temp-mail' | 'burner'} feature */
export function premiumPreviewFor(feature) {
  return feature === 'burner' ? BURNER_PREVIEW : TEMP_MAIL_PREVIEW;
}
