import { writable, get } from 'svelte/store';
import { PLAN_DETAILS, SESSION_AUTH_KEY } from '../constants.js';
import { createBillingClient } from '../billing-service.js';
import { ANDROID_APP_NO_PURCHASE, isAndroidApp } from '../android-app-mode.js';
import { ACCOUNT_LIMIT_UPGRADE_REASON, canOpenAccountLimitPrompt } from './account-limit.js';

/**
 * Normalize checkout arguments. Paywalls dispatch only the interval ('yearly' | 'monthly');
 * treat that as Premium so an interval passed as the plan can never reach the API as a plan.
 * @param {string} plan
 * @param {string} interval
 */
export function checkoutArgs(plan, interval) {
  if (plan === 'yearly' || plan === 'monthly') return { plan: 'premium', interval: plan };
  return { plan: plan === 'pro' ? 'pro' : 'premium', interval: interval === 'monthly' ? 'monthly' : 'yearly' };
}

function initialBilling() {
  return {
    plan: 'free',
    status: 'inactive',
    limit: 5,
    usage: 0,
    currentPeriodEnd: null,
    cancelAtPeriodEnd: false,
    hasBillingAccount: false
  };
}

/**
 * Billing status, checkout, and portal orchestration.
 * @param {{ getCredentials: () => { username: string, authHash: string }, getReturnTo?: () => string }} options
 */
export function createBillingController({ getCredentials, getReturnTo = () => 'settings' }) {
  const billing = writable(initialBilling());
  const billingLoading = writable(false);
  const billingReady = writable(false);
  const billingBusy = writable('');
  const billingMessage = writable('');
  const upgradeOpen = writable(false);
  const accountLimitPromptOpen = writable(false);
  const billingStatusError = writable('');
  const billingInterval = writable('yearly');

  const billingApi = createBillingClient({ getCredentials });

  async function loadBillingStatus() {
    billingLoading.set(true);
    try {
      const next = await billingApi('status');
      billing.set(next);
      billingReady.set(true);
      billingStatusError.set('');
      const message = get(billingMessage);
      if (message.includes('Payment received') && next.plan !== 'free') {
        billingMessage.set(`${PLAN_DETAILS[next.plan]?.name || 'Paid'} is active.`);
      }
      return next;
    } catch (error) {
      billingReady.set(false);
      accountLimitPromptOpen.set(false);
      billingStatusError.set(
        error.status === 503
          ? 'Billing setup is not finished yet. Try again shortly.'
          : 'Could not refresh your plan. Try again shortly.'
      );
      return get(billing);
    } finally {
      billingLoading.set(false);
    }
  }

  function resetBilling() {
    billing.set(initialBilling());
    billingReady.set(false);
    billingLoading.set(false);
    upgradeOpen.set(false);
    accountLimitPromptOpen.set(false);
    billingStatusError.set('');
  }

  /**
   * Open the upgrade UI. Pass `'account_limit'` for the Free-plan "out of room"
   * prompt (yearly trial CTA). Any other reason still opens the full paywall.
   * Paid, trialing, and not-yet-loaded billing never get that prompt.
   * @param {string} [reason]
   * @returns {boolean}
   */
  function openUpgrade(reason = '') {
    if (reason === ACCOUNT_LIMIT_UPGRADE_REASON) {
      if (!canOpenAccountLimitPrompt(get(billingReady), get(billing))) return false;
      billingMessage.set('');
      accountLimitPromptOpen.set(true);
      return true;
    }
    billingMessage.set('');
    upgradeOpen.set(true);
    return true;
  }

  function closeUpgrade() {
    if (get(billingBusy)) return;
    upgradeOpen.set(false);
    accountLimitPromptOpen.set(false);
  }

  async function beginCheckout(requestedPlan, requestedInterval = get(billingInterval)) {
    // Google Play: nothing is sold inside the Android app.
    if (isAndroidApp()) {
      billingMessage.set(ANDROID_APP_NO_PURCHASE);
      return false;
    }
    const { plan, interval } = checkoutArgs(requestedPlan, requestedInterval);
    billingInterval.set(interval);
    billingBusy.set(plan);
    billingMessage.set('');
    try {
      const checkout = await billingApi('checkout', {
        plan,
        interval,
        returnTo: getReturnTo()
      });
      if (!checkout?.url) {
        billingMessage.set('Checkout could not start. Try again.');
        billingBusy.set('');
        return false;
      }
      window.location.assign(checkout.url);
      return true;
    } catch (error) {
      billingMessage.set(error.message);
      billingBusy.set('');
      return false;
    }
  }

  async function openBillingPortal() {
    if (isAndroidApp()) {
      billingMessage.set(ANDROID_APP_NO_PURCHASE);
      return;
    }
    billingBusy.set('portal');
    billingMessage.set('');
    try {
      const portal = await billingApi('portal');
      window.location.assign(portal.url);
    } catch (error) {
      billingMessage.set(error.message);
      billingBusy.set('');
    }
  }

  function setBillingMessage(value) {
    billingMessage.set(value);
  }

  return {
    billing,
    billingLoading,
    billingReady,
    billingBusy,
    billingMessage,
    upgradeOpen,
    accountLimitPromptOpen,
    billingStatusError,
    billingInterval,
    loadBillingStatus,
    resetBilling,
    openUpgrade,
    closeUpgrade,
    beginCheckout,
    openBillingPortal,
    setBillingMessage
  };
}

/** Build billing API credentials from vault session fields. */
export function billingCredentialsFromSession({ username, cloudAuthHash }) {
  return {
    username,
    authHash: cloudAuthHash || sessionStorage.getItem(SESSION_AUTH_KEY) || ''
  };
}
