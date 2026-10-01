/**
 * Remembers, for this tab only, that the vault was created in this session so
 * the sidebar greets a brand-new user with "Welcome" instead of "Welcome back".
 * Locking or signing out clears it; the next unlock is a genuine return.
 */
export const NEW_VAULT_SESSION_KEY = 'loginscout.new-vault-session.v1';

/** @param {Storage | undefined} [storage] */
function sessionStore(storage) {
  if (storage) return storage;
  try {
    return typeof sessionStorage === 'undefined' ? null : sessionStorage;
  } catch {
    return null;
  }
}

/** @param {Storage} [storage] */
export function markVaultCreatedThisSession(storage) {
  try {
    sessionStore(storage)?.setItem(NEW_VAULT_SESSION_KEY, '1');
  } catch {
    // Storage can be blocked; the greeting just falls back to "Welcome back".
  }
}

/** @param {Storage} [storage] */
export function clearVaultCreatedThisSession(storage) {
  try {
    sessionStore(storage)?.removeItem(NEW_VAULT_SESSION_KEY);
  } catch {
    // Nothing to clear.
  }
}

/** @param {Storage} [storage] */
export function vaultCreatedThisSession(storage) {
  try {
    return sessionStore(storage)?.getItem(NEW_VAULT_SESSION_KEY) === '1';
  } catch {
    return false;
  }
}

/** @param {boolean} isNewVault */
export function sidebarGreeting(isNewVault) {
  return isNewVault ? 'Welcome' : 'Welcome back';
}
