/**
 * The device caches one encrypted vault in localStorage. These rules decide when
 * a username + PIN sign-in may use that cached copy.
 */

/**
 * The cached vault counts as this user's copy only when it was last opened under
 * the same username. An empty owner means a legacy local-only vault.
 * @template T
 * @param {T | null} cachedVault
 * @param {string} localOwner  the username stored with the cache (any case)
 * @param {string} username    the normalized username being signed in
 * @returns {T | null}
 */
export function cachedVaultForUser(cachedVault, localOwner, username) {
  if (!cachedVault) return null;
  const owner = String(localOwner ?? '').trim().toLowerCase();
  return !owner || owner === String(username ?? '').trim().toLowerCase() ? cachedVault : null;
}

/**
 * Whether a failed cloud sign-in may fall back to the cached copy. A 404 means the
 * server has no vault for this username (typo or deleted account), so a cached copy
 * must not reopen under it, except for legacy vaults that never had an owner.
 * @param {{ status?: number } | null} cloudError
 * @param {string} localOwner
 */
export function mayOpenCachedVault(cloudError, localOwner) {
  if (cloudError?.status === 404 && String(localOwner ?? '').trim()) return false;
  return true;
}
