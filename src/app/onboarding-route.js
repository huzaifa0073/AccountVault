import { ONBOARDING_KEY, ONBOARDING_RESUME_KEY } from './constants.js';

/** Read onboarding route state from the current location. */
export function readOnboardingLocation(location = window.location) {
  return {
    onboardingRoute: location.pathname === '/onboarding',
    onboardingStartStep: Number(new URLSearchParams(location.search).get('step')) || 0
  };
}

/**
 * Navigate into the onboarding flow.
 * @param {number} step
 * @param {{ setOnboardingRoute?: (v: boolean) => void, setOnboardingStartStep?: (v: number) => void }} [setters]
 * @returns {{ onboardingRoute: true, onboardingStartStep: number }}
 */
export function openOnboarding(step = 0, setters = {}) {
  setters.setOnboardingStartStep?.(step);
  setters.setOnboardingRoute?.(true);
  window.history.pushState(null, '', `/onboarding?step=${step}`);
  return { onboardingRoute: true, onboardingStartStep: step };
}

/**
 * Leave onboarding to create a vault, remembering the step to resume.
 * @param {number} resumeStep
 * @param {{ setOnboardingRoute: (v: boolean) => void, setVaultMode: (v: string) => void, setAuthError: (v: string) => void }} setters
 */
export function createVaultFromOnboarding(resumeStep = 5, setters) {
  sessionStorage.setItem(ONBOARDING_RESUME_KEY, String(resumeStep));
  setters.setOnboardingRoute(false);
  setters.setVaultMode('setup');
  setters.setAuthError('');
  window.history.pushState(null, '', '/signup');
}

/**
 * Mark onboarding complete and optionally open the add-account flow.
 * @param {boolean} addFirstAccount
 * @param {{ isUnlocked: boolean, setOnboardingRoute: (v: boolean) => void, onAddFirstAccount?: () => void }} options
 */
export function finishOnboarding(addFirstAccount = false, { isUnlocked, setOnboardingRoute, onAddFirstAccount }) {
  localStorage.setItem(ONBOARDING_KEY, 'complete');
  setOnboardingRoute(false);
  window.history.pushState(null, '', addFirstAccount && isUnlocked ? '/app?add=1' : '/app');
  if (addFirstAccount && isUnlocked) {
    onAddFirstAccount?.();
  }
}

/**
 * Resume onboarding after vault setup if a resume step was stored.
 * @param {(step: number) => void} openOnboardingFn
 */
export function resumeOnboardingIfNeeded(openOnboardingFn) {
  const resumeStep = Number(sessionStorage.getItem(ONBOARDING_RESUME_KEY));
  if (!resumeStep) return;
  sessionStorage.removeItem(ONBOARDING_RESUME_KEY);
  openOnboardingFn(resumeStep);
}

/** `?source=` value the Android app adds to its start URL. */
export const ANDROID_APP_SOURCE = 'android';

/**
 * The Android app always opens on /onboarding. Returning users who already
 * finished the tour should land in their vault instead.
 * @param {{ search: string }} location
 * @param {{ getItem: (key: string) => string | null }} storage
 */
export function shouldSkipOnboardingForAppLaunch(location, storage) {
  const fromApp = new URLSearchParams(location.search).get('source') === ANDROID_APP_SOURCE;
  return fromApp && storage.getItem(ONBOARDING_KEY) === 'complete';
}
