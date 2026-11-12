/**
 * Cloudflare Pages serves the SPA shell (200.html / index.html) for unknown
 * paths. When a deploy races or a tab asks for a deleted hashed chunk, that
 * HTML is returned for `/_app/immutable/*.js` and our asset Cache-Control
 * marks it immutable — browsers then refuse the module (MIME text/html).
 *
 * Convert those mistaken HTML responses into real 404s that must not be cached.
 * Vault/app HTML stays uncacheable; public marketing HTML may be cached briefly.
 *
 * `/sitemap.xml` (and robots / IndexNow key) must never 500: crawlers treat
 * that as "couldn't fetch". Fail soft to a valid urlset instead.
 *
 * Host/slash canonicalization: www and trailing slashes 301 to
 * https://loginscout.com/<path> in one hop. Keep those redirects — do not
 * serve www or slash variants as 200.
 */
import { htmlCacheControl, htmlRobotsTag, isCollapsedWwwPath, VAULT_HTML_CACHE } from './_shared/html-cache.js';
import {
  crawlerCriticalFallback,
  isCrawlerCriticalPath,
  serveSitemap
} from './_shared/sitemap.js';
import { canonicalUrl } from '../src/lib/seo.js';
import { friendlyErrorResponse, softenCapacityErrorResponse } from './_shared/busy.js';

function requestPathname(request) {
  try {
    return new URL(request.url).pathname || '/';
  } catch {
    return '/';
  }
}

/**
 * www → apex, http → https (if the worker sees it), trailing slash → no slash.
 * Preview hosts are not rewritten to the production apex.
 * @param {URL} incoming
 * @param {{ previewHost?: boolean }} [opts]
 * @returns {URL | null}
 */
export function marketingApexRedirect(incoming, opts = {}) {
  const dest = new URL(incoming.toString());
  let changed = false;
  // Local `wrangler pages dev` serves plain http and rewrites redirects back to
  // it, so upgrading there loops forever. Production is always https.
  const localHost = ['localhost', '127.0.0.1', '[::1]'].includes(dest.hostname);

  if (dest.protocol === 'http:' && !localHost) {
    dest.protocol = 'https:';
    changed = true;
  }

  if (!opts.previewHost && dest.hostname === 'www.loginscout.com') {
    dest.hostname = 'loginscout.com';
    changed = true;
    // Collapse only signed-in app shells. /signup and /login keep path + query
    // so ad and trial links (www.loginscout.com/signup?plan=premium) survive.
    if (isCollapsedWwwPath(dest.pathname)) {
      dest.pathname = '/';
      dest.search = '';
      dest.hash = '';
    }
  }

  if (dest.pathname.length > 1 && dest.pathname.endsWith('/')) {
    dest.pathname = dest.pathname.replace(/\/+$/, '') || '/';
    changed = true;
  }

  if (!changed || dest.href === incoming.href) return null;
  return dest;
}

const CONNECTOR_PATH = /^\/(?:mcp|oauth\/[a-z]+|\.well-known\/oauth-(?:authorization-server|protected-resource)(?:\/mcp)?)\/*$/;

/**
 * AI-connector endpoints are called by programs, not browsers. A 301 would turn an AI
 * app's POST into a GET and drop its Authorization header across hosts, and its OAuth
 * metadata must match the exact URL the person typed. So variants (www, a slash at the
 * end, http) get a clear error naming the one address that works, never a redirect.
 * @param {URL} incoming
 * @returns {Response | null}
 */
export function connectorVariantResponse(incoming, opts = {}) {
  if (!CONNECTOR_PATH.test(incoming.pathname)) return null;
  const localHost = ['localhost', '127.0.0.1', '[::1]'].includes(incoming.hostname);
  const www = !opts.previewHost && incoming.hostname === 'www.loginscout.com';
  const slash = incoming.pathname.endsWith('/');
  const http = incoming.protocol === 'http:' && !localHost;
  if (!www && !slash && !http) return null;
  const host = www ? 'loginscout.com' : incoming.host;
  const exact = `https://${host}${incoming.pathname.replace(/\/+$/, '')}`;
  const message = `Use the exact address ${exact} (no www and no slash at the end).`;
  const body = incoming.pathname.startsWith('/mcp')
    ? { jsonrpc: '2.0', id: null, error: { code: -32600, message } }
    : { error: 'invalid_request', error_description: message };
  return new Response(JSON.stringify(body), {
    status: 400,
    headers: { 'content-type': 'application/json', 'access-control-allow-origin': '*', 'cache-control': 'no-store' }
  });
}

export async function onRequest(context) {
  const pathname = requestPathname(context.request);

  try {
    const incoming = new URL(context.request.url);
    const previewHost =
      incoming.hostname.endsWith('.pages.dev') || incoming.hostname.endsWith('.workers.dev');

    const connectorVariant = connectorVariantResponse(incoming, { previewHost });
    if (connectorVariant) return connectorVariant;

    const apexDest = marketingApexRedirect(incoming, { previewHost });
    if (apexDest) {
      return Response.redirect(apexDest.toString(), 301);
    }

    // Dedicated handler also lives at functions/sitemap.xml.js. Short-circuit
    // here so a later HTML rewrite cannot run if content-type is wrong.
    if (incoming.pathname === '/sitemap.xml') {
      return serveSitemap(context);
    }

    const response = pathname.startsWith('/api/')
      ? await softenCapacityErrorResponse(await context.next())
      : await context.next();
    const contentType = response.headers.get('content-type') || '';

    const isAppAsset =
      pathname.startsWith('/_app/') &&
      (pathname.endsWith('.js') ||
        pathname.endsWith('.mjs') ||
        pathname.endsWith('.css') ||
        pathname.endsWith('.wasm') ||
        pathname.endsWith('.map'));

    if (isAppAsset && (contentType.includes('text/html') || response.status === 404)) {
      return new Response('Not found', {
        status: 404,
        headers: {
          'content-type': 'text/plain; charset=utf-8',
          'cache-control': 'no-store, max-age=0',
          'x-content-type-options': 'nosniff'
        }
      });
    }

    if (contentType.includes('text/html')) {
      const headers = new Headers(response.headers);
      const cacheControl = htmlCacheControl(pathname);
      headers.set('cache-control', cacheControl);
      if (cacheControl === VAULT_HTML_CACHE) {
        headers.set('pragma', 'no-cache');
      } else {
        headers.delete('pragma');
      }
      const robotsTag = htmlRobotsTag(pathname, { previewHost });
      if (robotsTag) {
        headers.set('x-robots-tag', robotsTag);
      } else if (!previewHost) {
        headers.set('Link', `<${canonicalUrl(pathname)}>; rel="canonical"`);
      }
      return new Response(response.body, {
        status: response.status,
        statusText: response.statusText,
        headers
      });
    }

    return response;
  } catch (err) {
    if (isCrawlerCriticalPath(pathname)) {
      return crawlerCriticalFallback(pathname);
    }
    // Instead of Cloudflare's bare "Error 1101", answer with a branded page/JSON.
    console.error('unhandled request error', pathname, err?.message || err);
    return friendlyErrorResponse(context.request, pathname, err);
  }
}
