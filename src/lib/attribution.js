/**
 * First-touch attribution for signups. The first page view that carries UTM tags, an ad
 * click ID or an outside referrer is remembered in localStorage for 30 days, then sent
 * once with vault registration. Only the kind of ad click is kept, never the click ID,
 * and only the referring site's host, never the full referring URL.
 */

export const FIRST_TOUCH_KEY = 'loginscout.first-touch.v1';
export const FIRST_TOUCH_MAX_AGE_MS = 30 * 24 * 60 * 60 * 1000;

const CLICK_PARAMS = ['gclid', 'gbraid', 'wbraid', 'fbclid', 'ttclid', 'msclkid', 'twclid', 'rdt_cid', 'li_fat_id', 'sccid'];
const OWN_HOSTS = /(^|\.)loginscout\.com$|^localhost$|^127\.0\.0\.1$/;

function defaultStorage() {
  try {
    return typeof localStorage === 'undefined' ? null : localStorage;
  } catch {
    return null;
  }
}

/**
 * What this page view says about where the visitor came from, or null for a plain visit.
 * @param {string} href
 * @param {string} [referrer]
 */
export function touchFromVisit(href, referrer = '') {
  let url;
  try {
    url = new URL(href);
  } catch {
    return null;
  }
  const params = url.searchParams;
  const get = (name) => (params.get(name) || '').trim().slice(0, 100);
  const touch = {
    source: get('utm_source'),
    medium: get('utm_medium'),
    campaign: get('utm_campaign'),
    content: get('utm_content'),
    term: get('utm_term'),
    click: CLICK_PARAMS.find((name) => params.has(name)) || '',
    referrer: ''
  };
  try {
    const ref = referrer ? new URL(referrer).hostname.toLowerCase() : '';
    if (ref && !OWN_HOSTS.test(ref)) touch.referrer = ref;
  } catch {
    /* unreadable referrer */
  }
  if (!touch.source && !touch.click && !touch.referrer) return null;
  return { ...touch, landing: url.pathname.slice(0, 160) };
}

/**
 * Remember the first meaningful touch; later visits never overwrite it while it is fresh.
 * @param {{ href: string, referrer?: string, storage?: Storage | null, now?: number }} visit
 */
export function captureFirstTouch({ href, referrer = '', storage = defaultStorage(), now = Date.now() }) {
  if (!storage) return null;
  if (readFirstTouch(storage, now)) return null;
  const touch = touchFromVisit(href, referrer);
  if (!touch) return null;
  try {
    storage.setItem(FIRST_TOUCH_KEY, JSON.stringify({ ...touch, at: now }));
  } catch {
    return null;
  }
  return touch;
}

/** The remembered first touch, or null when none or older than 30 days. */
export function readFirstTouch(storage = defaultStorage(), now = Date.now()) {
  if (!storage) return null;
  try {
    const raw = storage.getItem(FIRST_TOUCH_KEY);
    if (!raw) return null;
    const touch = JSON.parse(raw);
    const at = Number(touch?.at);
    if (!Number.isFinite(at) || now - at > FIRST_TOUCH_MAX_AGE_MS) {
      storage.removeItem(FIRST_TOUCH_KEY);
      return null;
    }
    const { at: _at, ...fields } = touch;
    return fields;
  } catch {
    return null;
  }
}
