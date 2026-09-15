/**
 * IndexNow delta helpers. Submit only public indexable URLs that were created,
 * updated, or deleted since the last successful ping. Never private/app URLs.
 */
import { isPrivatePath, uniquePublicCatalog } from './seo-catalog.js';
import { SITE_URL, canonicalUrl } from './seo.js';

const PUBLIC_HOSTS = new Set(['loginscout.com', 'www.loginscout.com']);

/** @param {string} url */
export function isIndexNowUrl(url) {
  try {
    const parsed = new URL(String(url || ''));
    if (!PUBLIC_HOSTS.has(parsed.hostname)) return false;
    if (parsed.protocol !== 'https:') return false;
    return !isPrivatePath(parsed.pathname);
  } catch {
    return false;
  }
}

/** @param {import('./seo-catalog.js').CatalogEntry[]} [catalog] */
export function catalogUrlMap(catalog = uniquePublicCatalog) {
  /** @type {Record<string, string>} */
  const map = {};
  for (const entry of catalog) {
    if (isPrivatePath(entry.path)) continue;
    const url = canonicalUrl(entry.path);
    if (!isIndexNowUrl(url)) continue;
    map[url] = entry.lastmod;
  }
  return map;
}

/**
 * @param {Record<string, string>} current
 * @param {Record<string, string>} previous
 */
export function indexNowUrlList(current, previous = {}) {
  const urls = new Set();
  for (const [url, lastmod] of Object.entries(current || {})) {
    if (!isIndexNowUrl(url)) continue;
    if (previous[url] !== lastmod) urls.add(url);
  }
  for (const url of Object.keys(previous || {})) {
    if (!isIndexNowUrl(url)) continue;
    if (!Object.prototype.hasOwnProperty.call(current || {}, url)) urls.add(url);
  }
  return [...urls];
}

export const INDEXNOW_HOST = 'loginscout.com';
export const INDEXNOW_ENDPOINT = 'https://api.indexnow.org/indexnow';
export const DEFAULT_INDEXNOW_KEY = 'b19ceec9e553ed0b257ac6e5a0289c1a';

/** @param {string} key */
export function indexNowKeyLocation(key, host = INDEXNOW_HOST) {
  return `https://${host}/${key}.txt`;
}

export { SITE_URL };
