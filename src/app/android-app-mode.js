import { readable } from 'svelte/store';
import { ANDROID_APP_SOURCE } from './onboarding-route.js';

/**
 * "Android app mode". The Google Play app (a Trusted Web Activity) shows this
 * website, and Google Play does not allow it to sell plans or show prices unless
 * it uses Play Billing. So inside the app people use the Premium they already
 * have, and every way to buy is hidden.
 */

/** Package name of the Android app. */
export const ANDROID_APP_PACKAGE = 'com.loginscout.app';

/**
 * Remembers app mode for this tab. sessionStorage, not localStorage: the app
 * shares storage with the user's normal Chrome, which must stay the normal website.
 */
export const ANDROID_APP_KEY = 'loginscout.android-app.v1';

/** Sent with billing calls so the server can refuse purchases from the app. Keep in sync with functions/_shared/app-mode.js. */
export const ANDROID_APP_HEADER = 'x-loginscout-app';

/** Shown in the app wherever the website would offer Premium. No button or link. */
export const ANDROID_APP_PREMIUM_NOTE = 'This is part of LoginScout Premium.';

/** Shown if something in the app still tries to start a purchase. */
export const ANDROID_APP_NO_PURCHASE = 'Plans can’t be bought or changed in the app.';

/**
 * Pages outside the vault that stay open in the app. Everything else goes to /app.
 * src/app.html repeats these lists so a page opened straight from a link never shows.
 */
export const ANDROID_APP_OPEN_PAGES = Object.freeze(['/privacy', '/terms', '/contact', '/delete-account', '/help', '/faq']);

/** The vault itself (and everything under it), plus the AI-connector consent page. */
export const ANDROID_APP_VAULT_PAGES = Object.freeze(['/app', '/login', '/signup', '/onboarding', '/admin', '/connect']);

/** Vault pages the app leaves out. The burner number buys numbers. */
export const ANDROID_APP_HIDDEN_PAGES = Object.freeze(['/app/burner']);

/** App nav entries the app leaves out. The burner number buys numbers. */
export const ANDROID_APP_HIDDEN_NAV = Object.freeze(['burner']);

/**
 * True when this visit comes from the Android app: its start URL has
 * `?source=android`, Chrome reports the app as the referrer, or an earlier page
 * in this tab already said so.
 * @param {{ search?: string, referrer?: string, storage?: { getItem: (key: string) => string | null, setItem: (key: string, value: string) => void } | null }} [input]
 */
export function detectAndroidApp({ search = '', referrer = '', storage = null } = {}) {
  let remembered = false;
  try {
    remembered = storage?.getItem(ANDROID_APP_KEY) === '1';
  } catch {
    /* Blocked storage: the URL and referrer still decide. */
  }
  const fromApp =
    remembered ||
    new URLSearchParams(search).get('source') === ANDROID_APP_SOURCE ||
    String(referrer || '').startsWith(`android-app://${ANDROID_APP_PACKAGE}`);
  if (fromApp && !remembered) {
    try {
      storage?.setItem(ANDROID_APP_KEY, '1');
    } catch {
      /* Still true for this page load. */
    }
  }
  return fromApp;
}

let knownApp = false;

/** Plain check for the current tab. Always false on the server. */
export function isAndroidApp() {
  if (typeof window === 'undefined') return false;
  if (knownApp) return true;
  let storage = null;
  try {
    storage = window.sessionStorage;
  } catch {
    storage = null;
  }
  knownApp = detectAndroidApp({
    search: window.location?.search || '',
    referrer: typeof document === 'undefined' ? '' : document.referrer,
    storage
  });
  return knownApp;
}

/**
 * Store version for components. Starts false (like the prerendered HTML) and
 * switches right after the first render, so hydration matches the server.
 */
export const androidApp = readable(false, (set) => {
  if (typeof window === 'undefined') return;
  queueMicrotask(() => set(isAndroidApp()));
});

/** Extra request headers that mark a call as coming from the app. */
export function androidAppHeaders(inApp = isAndroidApp()) {
  return inApp ? { [ANDROID_APP_HEADER]: ANDROID_APP_SOURCE } : {};
}

function pathOf(href) {
  try {
    return new URL(String(href || '/'), 'https://loginscout.com').pathname.replace(/\/+$/, '') || '/';
  } catch {
    return '/';
  }
}

/**
 * Where to send a page the app does not show, or '' to stay. Marketing pages
 * (pricing, features, blog, free tools, ...) go to the vault; the burner number too.
 * @param {string} pathname
 * @param {boolean} [inApp]
 */
export function androidAppRedirect(pathname, inApp = isAndroidApp()) {
  if (!inApp) return '';
  const path = pathOf(pathname);
  const under = (base) => path === base || path.startsWith(`${base}/`);
  if (ANDROID_APP_HIDDEN_PAGES.some(under)) return '/app';
  if (ANDROID_APP_VAULT_PAGES.some(under)) return '';
  if (ANDROID_APP_OPEN_PAGES.includes(path)) return '';
  return '/app';
}

/**
 * Links the app can open. Off-site links (Instagram, mail) stay.
 * @template {{ href: string }} T
 * @param {T[]} links
 * @param {boolean} [inApp]
 * @returns {T[]}
 */
export function androidAppLinks(links, inApp = isAndroidApp()) {
  const list = Array.isArray(links) ? links : [];
  if (!inApp) return list;
  return list.filter((link) => {
    const href = String(link?.href || '');
    if (/^[a-z][a-z0-9+.-]*:/i.test(href) && !href.startsWith('https://loginscout.com')) return true;
    return !androidAppRedirect(href, true);
  });
}

/**
 * App nav without the entries the app hides.
 * @template {{ id?: string }} T
 * @param {T[]} nav
 * @param {boolean} [inApp]
 * @returns {T[]}
 */
export function androidAppNav(nav, inApp = isAndroidApp()) {
  const items = Array.isArray(nav) ? nav : [];
  return inApp ? items.filter((item) => !ANDROID_APP_HIDDEN_NAV.includes(String(item?.id || ''))) : items;
}
