/**
 * Cloudflare Pages serves the SPA shell (200.html / index.html) for unknown
 * paths. When a deploy races or a tab asks for a deleted hashed chunk, that
 * HTML is returned for `/_app/immutable/*.js` and our asset Cache-Control
 * marks it immutable — browsers then refuse the module (MIME text/html).
 *
 * Convert those mistaken HTML responses into real 404s that must not be cached.
 */
export async function onRequest(context) {
  const response = await context.next();
  const { pathname } = new URL(context.request.url);
  const contentType = response.headers.get('content-type') || '';

  const isAppAsset =
    pathname.startsWith('/_app/') &&
    (pathname.endsWith('.js') ||
      pathname.endsWith('.mjs') ||
      pathname.endsWith('.css') ||
      pathname.endsWith('.wasm') ||
      pathname.endsWith('.map'));

  if (isAppAsset && contentType.includes('text/html')) {
    return new Response('Not found', {
      status: 404,
      headers: {
        'content-type': 'text/plain; charset=utf-8',
        'cache-control': 'no-store',
        'x-content-type-options': 'nosniff'
      }
    });
  }

  return response;
}
