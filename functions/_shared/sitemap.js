/**
 * Serve /sitemap.xml without ever throwing a 500.
 * Prefer the build-time static file (full catalog lastmod). If that is missing,
 * HTML (SPA fallback), 5xx, or context.next() throws, return a valid urlset
 * from the static fallback path list.
 */
import {
  CRAWLER_TEXT_CACHE_CONTROL,
  FALLBACK_ROBOTS_TXT,
  INDEXNOW_KEY,
  INDEXNOW_KEY_PATH,
  ROBOTS_PATH,
  SITEMAP_PATH,
  buildSitemapXml,
  fallbackSitemapResponse,
  isCrawlerCriticalPath,
  isValidSitemapXml,
  sitemapResponse
} from '../../src/lib/sitemap-xml.js';

export {
  INDEXNOW_KEY_PATH,
  ROBOTS_PATH,
  SITEMAP_PATH,
  fallbackSitemapResponse,
  isCrawlerCriticalPath
};

const MAX_SITEMAP_BYTES = 512 * 1024;

/**
 * @param {unknown} context
 * @returns {Promise<Response>}
 */
export async function serveSitemap(context) {
  try {
    const next = context?.next;
    if (typeof next === 'function') {
      const upstream = await next.call(context);
      const xml = await readSitemapCandidate(upstream);
      if (xml) return sitemapResponse(xml);
    }
  } catch {
    // Asset pipeline / isolate errors must not become crawler 500s.
  }
  try {
    return sitemapResponse(buildSitemapXml());
  } catch {
    return fallbackSitemapResponse();
  }
}

/**
 * @param {Response} response
 * @returns {Promise<string | null>}
 */
async function readSitemapCandidate(response) {
  if (!response) return null;
  if (response.status >= 500) return null;
  const type = String(response.headers?.get?.('content-type') || '').toLowerCase();
  if (type.includes('text/html')) return null;
  const length = Number(response.headers?.get?.('content-length') || 0);
  if (length > MAX_SITEMAP_BYTES) return null;
  const body = await response.text();
  if (body.length > MAX_SITEMAP_BYTES) return null;
  if (!isValidSitemapXml(body)) return null;
  return body;
}

/**
 * Last-resort 200 for robots.txt / IndexNow key when the Worker catch path
 * cannot reach static assets. Sitemap is handled by serveSitemap.
 * @param {string} pathname
 * @returns {Response | null}
 */
export function crawlerCriticalFallback(pathname) {
  const path = String(pathname || '').split('?')[0];
  if (path === SITEMAP_PATH) return fallbackSitemapResponse();
  if (path === ROBOTS_PATH) {
    return new Response(FALLBACK_ROBOTS_TXT, {
      status: 200,
      headers: {
        'content-type': 'text/plain; charset=utf-8',
        'cache-control': CRAWLER_TEXT_CACHE_CONTROL,
        'x-content-type-options': 'nosniff'
      }
    });
  }
  if (path === INDEXNOW_KEY_PATH) {
    return new Response(`${INDEXNOW_KEY}\n`, {
      status: 200,
      headers: {
        'content-type': 'text/plain; charset=utf-8',
        'cache-control': CRAWLER_TEXT_CACHE_CONTROL,
        'x-content-type-options': 'nosniff'
      }
    });
  }
  return null;
}
