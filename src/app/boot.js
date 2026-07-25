import { get } from 'svelte/store';
import { SESSION_PIN_KEY, SESSION_AUTH_KEY } from './constants.js';
import { googleAuthErrorMessage } from './auth-messages.js';
import { readOnboardingLocation } from './onboarding-route.js';
import { readSidebarOpen, readInitialTheme, applyTheme } from './ui/panel-shell.js';
import { createTypingFeedback } from './typing-feedback.js';
import { forgetTrustedDevice } from '../lib/trustedDevice.js';

function replaceCleanQuery(authParams) {
  const cleanQuery = authParams.toString();
  window.history.replaceState(
    null,
    '',
    `${window.location.pathname}${cleanQuery ? `?${cleanQuery}` : ''}${window.location.hash}`
  );
}

/**
 * Synchronous launch UI + query-param handling.
 * @returns {{ theme: string, sidebarOpen: boolean, onboardingRoute: boolean, onboardingStartStep: number, rememberedPin: string | null }}
 */
export function prepareAppLaunch({ initFromStorage, setAuthError, setBillingMessage, setSyncStatus }) {
  const theme = readInitialTheme();
  applyTheme(theme);
  const sidebarOpen = readSidebarOpen();
  initFromStorage();
  const onboarding = readOnboardingLocation();

  const authParams = new URLSearchParams(window.location.search);
  const googleAuthError = authParams.get('auth_error');
  const billingResult = authParams.get('billing');
  if (googleAuthError) {
    setAuthError(googleAuthErrorMessage(googleAuthError));
    authParams.delete('auth_error');
    replaceCleanQuery(authParams);
  }
  if (billingResult) {
    setBillingMessage(
      billingResult === 'success'
        ? 'Payment received. Your plan will update in a moment.'
        : 'Checkout was closed. Your current plan has not changed.'
    );
    authParams.delete('billing');
    replaceCleanQuery(authParams);
  }

  const rememberedPin = sessionStorage.getItem(SESSION_PIN_KEY);
  const authParamsForReset = new URLSearchParams(window.location.search);
  if (authParamsForReset.get('vault_reset') === 'success') {
    setAuthError('');
    setSyncStatus('Encrypted backup downloaded. Your empty Google vault is ready.');
    authParamsForReset.delete('vault_reset');
    replaceCleanQuery(authParamsForReset);
  }

  return { theme, sidebarOpen, rememberedPin, ...onboarding };
}

/** Async cloud identity / remembered-PIN unlock after prepareAppLaunch. */
export async function bootVaultIdentity({
  rememberedPin,
  loadCloudIdentity,
  loadBillingStatus,
  normalizedCloudUsername,
  sessionStore,
  setupGoogleVault,
  openGoogleVault,
  unlockVault,
  setAppBooting
}) {
  try {
    await loadCloudIdentity();
    if (normalizedCloudUsername()) loadBillingStatus();
    const boot = get(sessionStore);
    if (boot.accessEmail) {
      sessionStorage.removeItem(SESSION_PIN_KEY);
      sessionStorage.removeItem(SESSION_AUTH_KEY);
      await forgetTrustedDevice(boot.accessEmail).catch(() => undefined);
      if (!get(sessionStore).isUnlocked) {
        if (get(sessionStore).vaultMode === 'setup') await setupGoogleVault();
        else await openGoogleVault();
      }
    } else if (rememberedPin && boot.vaultMode === 'unlock' && !boot.isUnlocked) {
      await unlockVault(rememberedPin);
    }
  } finally {
    setAppBooting(false);
  }
}

/**
 * Window/document listeners used while the vault shell is mounted.
 * @returns {() => void} cleanup
 */
export function attachAppRuntimeListeners({
  syncActivePage,
  syncPath,
  closeSortMenuOutside,
  flushEditedAccount,
  flushBeforeLeave,
  refreshWhenActive,
  getPinRevealTimer
}) {
  const typingFeedback = createTypingFeedback();
  window.addEventListener('hashchange', syncActivePage);
  window.addEventListener('popstate', syncPath);
  window.addEventListener('pointerdown', closeSortMenuOutside);
  window.addEventListener('focusout', flushEditedAccount);
  window.addEventListener('input', typingFeedback.onInput, { passive: true });
  window.addEventListener('pagehide', flushBeforeLeave);
  window.addEventListener('focus', refreshWhenActive);
  window.addEventListener('online', refreshWhenActive);
  document.addEventListener('visibilitychange', refreshWhenActive);

  return () => {
    window.removeEventListener('hashchange', syncActivePage);
    window.removeEventListener('popstate', syncPath);
    window.removeEventListener('pointerdown', closeSortMenuOutside);
    window.removeEventListener('focusout', flushEditedAccount);
    window.removeEventListener('input', typingFeedback.onInput);
    window.removeEventListener('pagehide', flushBeforeLeave);
    window.removeEventListener('focus', refreshWhenActive);
    window.removeEventListener('online', refreshWhenActive);
    document.removeEventListener('visibilitychange', refreshWhenActive);
    const pinRevealTimer = getPinRevealTimer?.();
    if (pinRevealTimer) window.clearTimeout(pinRevealTimer);
    typingFeedback.destroy();
    flushBeforeLeave();
  };
}
