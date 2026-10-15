import { writable, get } from 'svelte/store';
import { PLAN_DETAILS, SESSION_AUTH_KEY } from '../constants.js';
import { createBillingClient } from '../billing-service.js';
import { ACCOUNT_LIMIT_UPGRADE_REASON } from './account-limit.js';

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
  const billingInterval = writable('yearly');

  const billingApi = createBillingClient({ getCredentials });

  async function loadBillingStatus() {
    billingLoading.set(true);
    try {
      const next = await billingApi('status');
      billing.set(next);
      const message = get(billingMessage);
      if (message.includes('Payment received') && next.plan !== 'free') {
        billingMessage.set(`${PLAN_DETAILS[next.plan]?.name || 'Paid'} is active.`);
      }
      return next;
    } catch (error) {
      billingMessage.set(
        error.status === 503
          ? 'Billing setup is not finished yet. Your vault remains on the Free plan.'
          : 'Could not refresh your plan. Try again shortly.'
      );
      return get(billing);
    } finally {
      billingLoading.set(false);
      billingReady.set(true);
    }
  }

  function resetBilling() {
    billing.set(initialBilling());
    billingReady.set(false);
    billingLoading.set(false);
    upgradeOpen.set(false);
    accountLimitPromptOpen.set(false);
  }

  /**
   * Open the upgrade UI. Pass `'account_limit'` for the Free-plan "out of room"
   * prompt (yearly trial CTA). Any other reason still opens the full paywall.
   * @param {string} [reason]
   */
  function openUpgrade(reason = '') {
    billingMessage.set('');
    if (reason === ACCOUNT_LIMIT_UPGRADE_REASON) {
      accountLimitPromptOpen.set(true);
      return;
    }
    upgradeOpen.set(true);
  }

  function closeUpgrade() {
    if (get(billingBusy)) return;
    upgradeOpen.set(false);
    accountLimitPromptOpen.set(false);
  }

  async function beginCheckout(requestedPlan, requestedInterval = get(billingInterval)) {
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
