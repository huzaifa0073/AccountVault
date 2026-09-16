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
 */
import { htmlCacheControl, htmlRobotsTag, isVaultPath, VAULT_HTML_CACHE } from './_shared/html-cache.js';
import {
  crawlerCriticalFallback,
  isCrawlerCriticalPath,
  serveSitemap
} from './_shared/sitemap.js';

function requestPathname(request) {
  try {
    return new URL(request.url).pathname || '/';
  } catch {
    return '/';
  }
}

export async function onRequest(context) {
  const pathname = requestPathname(context.request);

  try {
    const incoming = new URL(context.request.url);
    const previewHost =
      incoming.hostname.endsWith('.pages.dev') || incoming.hostname.endsWith('.workers.dev');

    if (incoming.hostname === 'www.loginscout.com') {
      const dest = new URL(incoming.toString());
      dest.hostname = 'loginscout.com';
      // Never send Google from www onto a noindex/robots-blocked vault URL.
      // That shows up in Search Console as "Redirect error".
      if (isVaultPath(dest.pathname)) {
        dest.pathname = '/';
        dest.search = '';
        dest.hash = '';
      }
      return Response.redirect(dest.toString(), 301);
    }

    // Dedicated handler also lives at functions/sitemap.xml.js. Short-circuit
    // here so a later HTML rewrite cannot run if content-type is wrong.
    if (incoming.pathname === '/sitemap.xml') {
      return serveSitemap(context);
    }

    const response = await context.next();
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
    throw err;
  }
}
