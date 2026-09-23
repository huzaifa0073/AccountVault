import { IMPORT_ONBOARDING_KEY } from './constants.js';

/** Empty library: no saved cards. A vault with any account skips this screen. */
export const IMPORT_ONBOARDING_MAX_ACCOUNTS = 0;

/**
 * @param {Storage | { getItem: (key: string) => string | null, setItem: (key: string, value: string) => void }} [storage]
 */
function readMap(storage) {
  try {
    const raw = storage.getItem(IMPORT_ONBOARDING_KEY);
    const parsed = raw ? JSON.parse(raw) : {};
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

/**
 * @param {string} identity
 */
export function importOnboardingIdentity(identity) {
  return String(identity || '').trim().toLowerCase();
}

/**
 * @param {string} identity
 * @param {Storage | { getItem: (key: string) => string | null }} [storage]
 */
export function readImportOnboardingDone(identity, storage = globalThis.localStorage) {
  const id = importOnboardingIdentity(identity);
  if (!id || !storage) return false;
  return readMap(storage)[id] === 'complete';
}

/**
 * @param {string} identity
 * @param {Storage | { getItem: (key: string) => string | null, setItem: (key: string, value: string) => void }} [storage]
 */
export function markImportOnboardingDone(identity, storage = globalThis.localStorage) {
  const id = importOnboardingIdentity(identity);
  if (!id || !storage) return false;
  const next = { ...readMap(storage), [id]: 'complete' };
  storage.setItem(IMPORT_ONBOARDING_KEY, JSON.stringify(next));
  return true;
}

/**
 * Show the import-first screen only for the first empty-vault unlock.
 * Returning users who skipped or finished import are stored per identity.
 * @param {{ accountCount?: number, completed?: boolean }} input
 */
export function shouldOfferImportOnboarding({ accountCount = 0, completed = false } = {}) {
  if (completed) return false;
  return Number(accountCount) <= IMPORT_ONBOARDING_MAX_ACCOUNTS;
}
