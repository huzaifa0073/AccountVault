import { PROFILE_CACHE_KEY } from './constants.js';
import { blankProfile, normalizeProfile } from './accounts.js';

export function displayNameFromIdentity(value) {
  const identity = String(value ?? '').trim();
  if (!identity) return 'Vault user';
  const beforeAt = identity.includes('@') ? identity.split('@')[0] : identity;
  return (
    beforeAt
      .replace(/[._-]+/g, ' ')
      .replace(/\s+/g, ' ')
      .trim()
      .replace(/\b\w/g, (letter) => letter.toUpperCase()) || identity
  );
}

export function loadCachedProfile(usernameKey) {
  try {
    const cache = JSON.parse(localStorage.getItem(PROFILE_CACHE_KEY) ?? '{}');
    return normalizeProfile(cache[usernameKey]);
  } catch {
    return blankProfile();
  }
}

export function saveCachedProfile(usernameKey, nextProfile) {
  try {
    const cache = JSON.parse(localStorage.getItem(PROFILE_CACHE_KEY) ?? '{}');
    cache[usernameKey] = normalizeProfile(nextProfile);
    localStorage.setItem(PROFILE_CACHE_KEY, JSON.stringify(cache));
  } catch {
    // The encrypted vault is still the source of truth if profile cache is unavailable.
  }
}

export function removeCachedProfilePicture(usernameKey) {
  const cached = loadCachedProfile(usernameKey);
  saveCachedProfile(usernameKey, { ...cached, avatarUrl: '' });
}

/** Pure merge of vault profile with cached/access fallbacks (no App state closures). */
export function mergeCachedProfile(nextProfile, { accessProfileName = '', usernameForDisplay = '', cachedProfile } = {}) {
  const normalized = normalizeProfile(nextProfile);
  const cached = normalizeProfile(cachedProfile ?? {});
  return normalizeProfile({
    displayName:
      normalized.displayName ||
      cached.displayName ||
      accessProfileName ||
      displayNameFromIdentity(usernameForDisplay),
    avatarUrl: normalized.avatarUrl || cached.avatarUrl,
    appearance: normalized.appearance || cached.appearance,
    appearanceUpdatedAt:
      normalized.appearanceUpdatedAt || cached.appearanceUpdatedAt || ''
  });
}
