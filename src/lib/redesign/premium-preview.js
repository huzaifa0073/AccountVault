/**
 * Locked-preview copy and sample content for Premium-only app screens.
 * Display only. This module never talks to mail, phone, or Stripe APIs.
 */
import { PREMIUM_YEARLY_PRICE, PREMIUM_YEARLY_TRIAL_DAYS, formatMoney } from './pricing.js';

/**
 * Premium monthly burner buys. Must stay equal to BURNER_MONTHLY_LIMITS.premium
 * (functions/_shared/burner-quota.js). Tests pin the two together so this
 * copy cannot drift if the quota changes.
 */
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

/** The trial terms, said plainly: the trial is on the yearly plan, and checkout takes a card. */
export function premiumPreviewFinePrint() {
  return `${PREMIUM_YEARLY_TRIAL_DAYS}-day free trial on the yearly plan, then ${formatMoney(PREMIUM_YEARLY_PRICE, { trimZeros: true })}/year. Checkout asks for a card. Cancel before the trial ends and you won't be charged.`;
}

/**
 * Whether a billing message is a problem (shown in red) or just news, like a checkout the
 * person closed themselves (shown plainly).
 */
export function billingNoticeTone(message) {
  return /could not|couldn't|failed|error|try again/i.test(String(message || '')) ? 'error' : 'info';
}

export const TEMP_MAIL_PREVIEW = Object.freeze({
  feature: 'temp-mail',
  pageTitle: 'Temp inbox',
  pageSubtitle: 'Disposable inboxes for sign-ups and verification codes.',
  headline: 'Private inboxes for sign-ups and codes',
  body: 'Premium gives your vault its own email addresses. Sign up anywhere with one, and the verification email lands here instead of your personal inbox.',
  features: Object.freeze([
    Object.freeze({
      icon: 'mail',
      title: 'Inboxes only you can open',
      text: 'Each address belongs to your vault. It is not a shared, public temp-mail box.'
    }),
    Object.freeze({
      icon: 'key',
      title: 'Codes pulled out for you',
      text: 'The verification code sits at the top of each email, ready to copy.'
    }),
    Object.freeze({
      icon: 'plug',
      title: 'Works with your AI apps',
      text: 'Connected AI apps can read the code to finish a sign-in for you.'
    })
  ]),
  alsoIncluded: `Premium also includes ${PREMIUM_BURNER_MONTHLY} burner number a month for SMS codes, and room for 100 accounts.`,
  exampleCaption: 'Example only. Your inboxes get their own private addresses.'
});

export const BURNER_PREVIEW = Object.freeze({
  feature: 'burner',
  pageTitle: 'Burner number',
  pageSubtitle: 'Disposable numbers for SMS verification',
  headline: 'Burner numbers for SMS codes',
  body: 'For sign-ups that insist on a phone number. Get a temporary number for one service, and the text with the code shows up here.',
  features: Object.freeze([
    Object.freeze({
      icon: 'phone',
      title: `${PREMIUM_BURNER_MONTHLY} number every month`,
      text: 'Included with Premium. Pick the country and the service it is for.'
    }),
    Object.freeze({
      icon: 'message',
      title: 'The code, not the noise',
      text: 'The text message appears here once it arrives, with the code picked out.'
    }),
    Object.freeze({
      icon: 'shield',
      title: 'Your own number stays private',
      text: 'The site never sees the phone number you actually use.'
    })
  ]),
  alsoIncluded: 'Premium also includes private temp inboxes and room for 100 accounts.',
  exampleCaption: 'Example only. A real number is issued when you ask for one.'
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
      code: '847291',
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
  monthlyRemaining: PREMIUM_BURNER_MONTHLY,
  monthlyLimit: PREMIUM_BURNER_MONTHLY
});

/** @param {'temp-mail' | 'burner'} feature */
export function premiumPreviewFor(feature) {
  return feature === 'burner' ? BURNER_PREVIEW : TEMP_MAIL_PREVIEW;
}
