function isPaidPlan(plan) {
  return plan === 'premium' || plan === 'pro';
}

/**
 * Same billingReady pattern as PR #52 / #53:
 * only treat a vault as Free after billing loaded successfully.
 * Unknown or failed status is not a paywall.
 *
 * @param {{
 *   billingReady?: boolean,
 *   billingError?: string,
 *   billing?: { plan?: string, status?: string }
 * }} snap
 */
export function assistantPlanAccess(snap = {}) {
  const ready = Boolean(snap.billingReady);
  const error = String(snap.billingError || '').trim();
  const plan = String(snap.billing?.plan || '');
  const status = String(snap.billing?.status || '');
  const paid = isPaidPlan(plan) || status === 'trialing';

  if (!ready) {
    return {
      mode: error ? 'retry' : 'loading',
      canMint: false,
      isFree: false,
      showPaywall: false,
      planLabel: error ? 'unknown' : '',
      code: error ? 'billing_retry' : 'billing_loading'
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
