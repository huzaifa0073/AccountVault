/**
 * Accounts signed in on this device, for the account switcher. The page only
 * ever sees names, emails and pictures: the signed sign-ins stay in an HttpOnly
 * cookie that scripts cannot read.
 */

export const PROVIDER_NAMES = Object.freeze({
  google: 'Google',
  apple: 'Apple',
  discord: 'Discord',
  microsoft: 'Microsoft',
  email: 'email'
});

/** Accounts kept on one device at a time (matches the server). */
export const MAX_DEVICE_ACCOUNTS = 5;

/**
 * @typedef {{ email: string, name: string, picture: string, provider: string, current: boolean }} DeviceAccount
 */

/** @returns {DeviceAccount[]} */
export function normalizeDeviceAccounts(list) {
  if (!Array.isArray(list)) return [];
  const seen = new Set();
  const out = [];
  for (const item of list) {
    const email = String(item?.email ?? '').trim().toLowerCase();
    if (!email || seen.has(email)) continue;
    seen.add(email);
    const picture = String(item?.picture ?? '').trim();
    out.push({
      email,
      name: String(item?.name ?? '').trim().slice(0, 120),
      picture: /^https:\/\//i.test(picture) ? picture : '',
      provider: PROVIDER_NAMES[item?.provider] ? item.provider : 'google',
      current: Boolean(item?.current)
    });
  }
  return out.slice(0, MAX_DEVICE_ACCOUNTS);
}

/** The other accounts on this device, newest first. */
export function otherDeviceAccounts(list, currentEmail = '') {
  const current = String(currentEmail ?? '').trim().toLowerCase();
  return normalizeDeviceAccounts(list).filter((item) => !item.current && item.email !== current);
}

export function deviceAccountName(account) {
  return account?.name || String(account?.email ?? '').split('@')[0] || 'Account';
}

export function providerName(id) {
  return PROVIDER_NAMES[id] || PROVIDER_NAMES.google;
}

/** Room for one more account on this device? */
export function canAddDeviceAccount(list) {
  return normalizeDeviceAccounts(list).length < MAX_DEVICE_ACCOUNTS;
}
