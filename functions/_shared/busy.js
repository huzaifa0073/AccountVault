/**
 * Friendly answers when the platform, not the visitor, is the problem.
 *
 * D1 refuses queries when the account hits a quota (e.g. the free tier's
 * daily row-read limit) or is overloaded. Unhandled, that surfaces as
 * Cloudflare's bare "Error 1101 Worker threw exception" page, and handlers
 * that catch it can leak the raw "upgrade to a paid plan" text to customers.
 */

// Quota and overload wording only. A plain D1_ERROR (e.g. "no such table") is
// a bug, not a busy platform, and stays a 500.
const CAPACITY_PATTERN =
  /exceeded D1|row (read|write) limit|D1 DB is overloaded|too many requests queued|storage limit|exceeded (its|the) (daily|request|cpu)|D1 DB reset|network connection lost/i;

export const BUSY_MESSAGE =
  'LoginScout is temporarily busy. Your data is safe. Please try again in a little while.';
export const ERROR_MESSAGE = 'Something went wrong on our side. Your data is safe. Please try again.';

/** @param {unknown} value an Error or response text */
export function isCapacityError(value) {
  const text = value instanceof Error ? `${value.name}: ${value.message} ${value.cause?.message || ''}` : String(value ?? '');
  return CAPACITY_PATTERN.test(text);
}

/** Daily D1 quotas reset at midnight UTC. */
export function secondsUntilUtcMidnight(now = Date.now()) {
  const day = 86400;
  return Math.max(60, day - Math.floor(now / 1000) % day);
}

function retryAfterSeconds(value, now) {
  return /daily|per day|tomorrow/i.test(String(value?.message ?? value ?? '')) ? secondsUntilUtcMidnight(now) : 60;
}

/** AI connector endpoints are only called by programs (MCP clients), never browsers showing a page. */
function isConnectorPath(pathname) {
  return pathname === '/mcp' || pathname.startsWith('/oauth/') || pathname.startsWith('/.well-known/oauth-');
}

function wantsJson(request, pathname) {
  if (pathname.startsWith('/api/') || isConnectorPath(pathname)) return true;
  const accept = request.headers.get('accept') || '';
  return accept.includes('application/json') && !accept.includes('text/html');
}

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, (ch) => `&#${ch.charCodeAt(0)};`);
}

export function busyHtml(message) {
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex">
<title>LoginScout is busy</title>
<style>
  :root { color-scheme: light dark; --bg: #f6f8f4; --card: #ffffff; --ink: #0f1a0f; --mute: #5b6b5b; --line: #dfe6dc; --accent: #2fb344; }
  @media (prefers-color-scheme: dark) { :root { --bg: #0a130a; --card: #111c11; --ink: #eef5ec; --mute: #9aaa98; --line: #213021; } }
  body { margin: 0; min-height: 100vh; display: grid; place-items: center; background: var(--bg); color: var(--ink);
    font: 15px/1.5 system-ui, -apple-system, "Segoe UI", sans-serif; padding: 16px; box-sizing: border-box; }
  main { max-width: 420px; width: 100%; background: var(--card); border: 1px solid var(--line); border-radius: 18px; padding: 28px; text-align: center; }
  .dot { width: 44px; height: 44px; margin: 0 auto 14px; border-radius: 50%; background: color-mix(in oklab, var(--accent) 18%, transparent);
    display: grid; place-items: center; color: var(--accent); font-size: 22px; }
  h1 { font-size: 20px; margin: 0 0 8px; letter-spacing: -0.02em; }
  p { margin: 0 0 20px; color: var(--mute); }
  a { display: inline-block; background: var(--accent); color: #fff; text-decoration: none; font-weight: 600; padding: 10px 20px; border-radius: 999px; }
</style>
</head>
<body>
<main>
  <div class="dot" aria-hidden="true">&#8987;</div>
  <h1>We'll be right back</h1>
  <p>${escapeHtml(message)}</p>
  <a href="">Try again</a>
</main>
</body>
</html>`;
}

/**
 * Turns an unhandled exception into a branded 503 (capacity) or 500 response.
 * @param {Request} request
 * @param {string} pathname
 * @param {unknown} error
 */
export function friendlyErrorResponse(request, pathname, error, now = Date.now()) {
  const busy = isCapacityError(error);
  const status = busy ? 503 : 500;
  const message = busy ? BUSY_MESSAGE : ERROR_MESSAGE;
  const headers = { 'cache-control': 'no-store, max-age=0' };
  if (busy) headers['retry-after'] = String(retryAfterSeconds(error, now));

  if (isConnectorPath(pathname)) {
    // MCP clients may run in a browser (CORS) and expect JSON-RPC from /mcp.
    const body =
      pathname === '/mcp'
        ? { jsonrpc: '2.0', id: null, error: { code: -32603, message } }
        : { error: busy ? 'temporarily_unavailable' : 'server_error', error_description: message };
    return new Response(JSON.stringify(body), {
      status,
      headers: { ...headers, 'content-type': 'application/json; charset=utf-8', 'access-control-allow-origin': '*' }
    });
  }
  if (wantsJson(request, pathname)) {
    return new Response(JSON.stringify({ error: message, code: busy ? 'service_busy' : 'server_error' }), {
      status,
      headers: { ...headers, 'content-type': 'application/json; charset=utf-8' }
    });
  }
  return new Response(busyHtml(message), {
    status,
    headers: { ...headers, 'content-type': 'text/html; charset=utf-8', 'x-robots-tag': 'noindex' }
  });
}

/**
 * Handlers that catch a D1 error often echo its message. Replace that with
 * the friendly text so customers never see quota or upgrade wording.
 * @param {Response} response
 */
export async function softenCapacityErrorResponse(response, now = Date.now()) {
  if (response.status < 400) return response;
  const type = response.headers.get('content-type') || '';
  if (!type.includes('application/json')) return response;
  const length = Number(response.headers.get('content-length') || 0);
  if (length > 16384) return response;

  const text = await response.clone().text().catch(() => '');
  if (!isCapacityError(text)) return response;

  // Replace the whole body: any other field could carry the same raw text.
  const headers = new Headers(response.headers);
  headers.delete('content-length');
  headers.set('cache-control', 'no-store, max-age=0');
  headers.set('retry-after', String(retryAfterSeconds(text, now)));
  return new Response(JSON.stringify({ error: BUSY_MESSAGE, code: 'service_busy' }), {
    status: 503,
    headers
  });
}
