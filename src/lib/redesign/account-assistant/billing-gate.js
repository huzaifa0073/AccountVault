function isPaidPlan(plan) {
  return plan === 'premium' || plan === 'pro';
}

/**
 * Same billingReady pattern as PR #52 / #53:
 * only treat a vault as Free after billing loaded successfully.
 * Unknown or failed status is Retry, never a paywall or mint.
 *
 * billingStatusError is checked first so a failed load still shows Retry
 * even when billingReady stays false.
 *
 * @param {{
 *   billingReady?: boolean,
 *   billingStatusError?: string,
 *   billing?: { plan?: string, status?: string }
 * }} snap
 */
export function assistantPlanAccess(snap = {}) {
  const ready = Boolean(snap.billingReady);
  const error = String(snap.billingStatusError || '').trim();
  const plan = String(snap.billing?.plan || '');
  const status = String(snap.billing?.status || '');
  const paid = isPaidPlan(plan) || status === 'trialing';

  if (error) {
    return {
      mode: 'retry',
      canMint: false,
      isFree: false,
      showPaywall: false,
      planLabel: 'unknown',
      code: 'billing_retry'
    };
  }

  if (!ready) {
    return {
      mode: 'loading',
      canMint: false,
      isFree: false,
      showPaywall: false,
      planLabel: '',
      code: 'billing_loading'
    };
  }

  if (paid) {
    return {
      mode: 'paid',
      canMint: true,
      isFree: false,
      showPaywall: false,
      planLabel: plan || 'Premium',
      code: ''
    };
  }

  if (plan === 'free') {
    return {
      mode: 'free',
      canMint: false,
      isFree: true,
      showPaywall: true,
      planLabel: 'Free',
      code: 'E001'
    };
  }

  return {
    mode: 'retry',
    canMint: false,
    isFree: false,
    showPaywall: false,
    planLabel: 'unknown',
    code: 'billing_retry'
  };
}

/**
 * Client gate for POST /api/mail/temp. Premium/Pro (and trialing) only, and
 * only after billing has loaded successfully. Unknown or failed status must
 * not call the inbox API. Minting stays opt-in at each call site.
 */
export function canCallVaultTempMail(snap = {}) {
  return assistantPlanAccess(snap).canMint;
}
