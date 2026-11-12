import {
  LEGACY_STORAGE_KEY,
  ONBOARDING_KEY,
  ONBOARDING_RESUME_KEY,
  PENDING_SYNC_KEY,
  PROFILE_CACHE_KEY,
  RESTORE_PENDING_KEY,
  SESSION_AUTH_KEY,
  SESSION_PIN_KEY,
  STORAGE_KEY,
  USERNAME_KEY
} from '../constants.js';
import { NEW_VAULT_SESSION_KEY } from './new-vault-greeting.js';

/**
 * Everything this browser keeps for a signed-in account. Theme, layout and
 * appearance preferences are device settings, so they stay.
 */
export const ACCOUNT_LOCAL_KEYS = Object.freeze([
  STORAGE_KEY,
  LEGACY_STORAGE_KEY,
  USERNAME_KEY,
  PENDING_SYNC_KEY,
  RESTORE_PENDING_KEY,
  ONBOARDING_KEY,
  ONBOARDING_RESUME_KEY,
  'account-vault.mfa.v1',
  'account-vault.notes.v1',
  'account-vault.burner.orders.v1',
  'loginscout.first-account.v1',
  'loginscout.auth-session.v1',
  'loginscout.auth-method.v1'
]);

/** One-time flag the sign-in page reads to confirm the deletion. */
export const ACCOUNT_DELETED_NOTICE_KEY = 'loginscout.account-deleted.v1';

/** @param {Storage | null | undefined} session */
export function takeAccountDeletedNotice(session) {
  try {
    if (session?.getItem(ACCOUNT_DELETED_NOTICE_KEY) !== '1') return false;
    session.removeItem(ACCOUNT_DELETED_NOTICE_KEY);
    return true;
  } catch {
    return false;
  }
}

/**
 * Why the vault was locked, shown once on the sign-in page. The locked session is discarded when
 * the app moves to /login, so the reason travels through sessionStorage.
 */
export const LOCK_NOTICE_KEY = 'loginscout.lock-notice.v1';

/** @param {Storage | null | undefined} session @param {string} message */
export function leaveLockNotice(session, message) {
  quietly(() => session?.setItem(LOCK_NOTICE_KEY, String(message)));
}

/** @param {Storage | null | undefined} session */
export function takeLockNotice(session) {
  try {
    const message = session?.getItem(LOCK_NOTICE_KEY) || '';
    if (message) session.removeItem(LOCK_NOTICE_KEY);
    return message;
  } catch {
    return '';
  }
}

export const ACCOUNT_SESSION_KEYS =Object.freeze([SESSION_PIN_KEY, SESSION_AUTH_KEY, NEW_VAULT_SESSION_KEY]);

function quietly(fn) {
  try {
    fn();
  } catch {
    // Blocked storage: nothing to wipe there.
  }
}

/**
 * Removes a deleted account's data from this browser.
 * @param {{ local?: Storage | null, session?: Storage | null, usernames?: string[] }} options
 */
export function wipeLocalAccountData({ local, session, usernames = [] } = {}) {
  for (const key of ACCOUNT_LOCAL_KEYS) quietly(() => local?.removeItem(key));
  for (const key of ACCOUNT_SESSION_KEYS) quietly(() => session?.removeItem(key));
  quietly(() => {
    const cache = JSON.parse(local?.getItem(PROFILE_CACHE_KEY) ?? '{}');
    for (const name of usernames) delete cache[String(name || '').trim().toLowerCase()];
    delete cache.local;
    if (Object.keys(cache).length) local?.setItem(PROFILE_CACHE_KEY, JSON.stringify(cache));
    else local?.removeItem(PROFILE_CACHE_KEY);
  });
  quietly(() => session?.setItem(ACCOUNT_DELETED_NOTICE_KEY, '1'));
}
