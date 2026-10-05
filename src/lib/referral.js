/**
 * "Invite a friend" links look like /signup?ref=CODE (any page works). The
 * code is remembered for 30 days so a friend can look around first, then it
 * is sent once with vault registration. The newest invite wins.
 */
export const REFERRAL_KEY = 'loginscout.referral.v1';
export const REFERRAL_MAX_AGE_MS = 30 * 24 * 60 * 60 * 1000;
const CODE_PATTERN = /^[A-Z2-9]{6,12}$/;

function defaultStorage() {
  try {
    return typeof localStorage === 'undefined' ? null : localStorage;
  } catch {
    return null;
  }
}

export function referralCodeFromHref(href) {
  try {
    const code = String(new URL(href).searchParams.get('ref') || '').trim().toUpperCase();
    return CODE_PATTERN.test(code) ? code : '';
  } catch {
    return '';
  }
}

export function captureReferral({ href, storage = defaultStorage(), now = Date.now() }) {
  const code = referralCodeFromHref(href);
  if (!code || !storage) return '';
  try {
    storage.setItem(REFERRAL_KEY, JSON.stringify({ code, at: now }));
  } catch {
    return '';
  }
  return code;
}

export function readReferral(storage = defaultStorage(), now = Date.now()) {
  if (!storage) return '';
  try {
    const saved = JSON.parse(storage.getItem(REFERRAL_KEY) || 'null');
    const code = String(saved?.code || '');
    if (!CODE_PATTERN.test(code) || !(now - Number(saved?.at) <= REFERRAL_MAX_AGE_MS)) {
      storage.removeItem(REFERRAL_KEY);
      return '';
    }
    return code;
  } catch {
    return '';
  }
}

export function clearReferral(storage = defaultStorage()) {
  try {
    storage?.removeItem(REFERRAL_KEY);
  } catch {
    // Nothing to clear.
  }
}
