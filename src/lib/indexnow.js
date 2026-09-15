/**
 * IndexNow delta helpers. Submit only public indexable URLs that were created,
 * updated, or deleted since the last successful ping. Never private/app URLs.
 */
import { createHash } from 'node:crypto';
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

/**
 * Stable IndexNow fingerprint from prerendered HTML so same-day copy/schema
 * edits still notify Bing even when sitemap lastmod is date-only.
 * @param {string} html
 */
export function htmlContentFingerprint(html) {
  const source = String(html || '');
  const title = (source.match(/<title>([^<]*)<\/title>/i) || [])[1] || '';
  const canonical = (source.match(/rel="canonical" href="([^"]+)"/i) || [])[1] || '';
  const h1 = (source.match(/<h1\b[^>]*>([\s\S]*?)<\/h1>/i) || [])[1] || '';
  const ld = [...source.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/gi)]
    .map((match) => match[1])
    .join('\n');
  const visible = source
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 4000);
  return createHash('sha256')
    .update(`${title}\n${canonical}\n${h1}\n${ld}\n${visible}`)
    .digest('hex')
    .slice(0, 16);
}

/**
 * @param {import('./seo-catalog.js').CatalogEntry[]} [catalog]
 * @param {Record<string, string>} [fingerprints] per-URL or per-path content hashes
 */
export function catalogUrlMap(catalog = uniquePublicCatalog, fingerprints = {}) {
  /** @type {Record<string, string>} */
  const map = {};
  for (const entry of catalog) {
    if (isPrivatePath(entry.path)) continue;
    const url = canonicalUrl(entry.path);
    if (!isIndexNowUrl(url)) continue;
    const fingerprint = fingerprints[url] || fingerprints[entry.path] || '';
    map[url] = fingerprint ? `${entry.lastmod}:${fingerprint}` : entry.lastmod;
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
