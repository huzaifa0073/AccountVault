/**
 * Cloudflare Pages serves the SPA shell (200.html / index.html) for unknown
 * paths. When a deploy races or a tab asks for a deleted hashed chunk, that
 * HTML is returned for `/_app/immutable/*.js` and our asset Cache-Control
 * marks it immutable — browsers then refuse the module (MIME text/html).
 *
 * Convert those mistaken HTML responses into real 404s that must not be cached.
 * Also keep HTML documents uncacheable so tabs pick up new chunk hashes quickly.
 */
const VAULT_PREFIXES = ['/login', '/signup', '/onboarding', '/admin', '/app', '/redesign'];

function isVaultPath(pathname) {
  return VAULT_PREFIXES.some((prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`));
}

export async function onRequest(context) {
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

  const response = await context.next();
  const { pathname } = incoming;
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

  // Document shells must always revalidate after deploys.
  if (contentType.includes('text/html')) {
    const headers = new Headers(response.headers);
    headers.set('cache-control', 'no-store, no-cache, must-revalidate');
    headers.set('pragma', 'no-cache');
    if (previewHost) {
      headers.set('x-robots-tag', 'noindex, nofollow');
    }
    return new Response(response.body, {
      status: response.status,
      statusText: response.statusText,
      headers
    });
  }

  return response;
}
