import { clearCookieHeader, parseCookies } from './auth.js';
import { connectReturnUrl } from './oauth.js';

export function googleCallbackUrl(request) {
  const url = new URL(request.url);
  return `${url.origin}/api/auth/google/callback`;
}

/** Where a finished Google sign-in goes: the `next` cookie if it is a safe local path, else the vault. */
export function postSignInPath(rawNext) {
  const next = String(rawNext || '').trim();
  if (!next.startsWith('/') || next.startsWith('//') || next.includes('\\')) return '/app';
  // Browsers drop tabs and newlines in URLs, so '/<tab>/evil.example' would become '//evil.example'.
  if (/[\u0000-\x20\u007f]/.test(next)) return '/app';
  return next.slice(0, 200);
}

/**
 * Failed Google sign-ins go back to /login, where the vault app shows the error. One
 * started from the AI-connector consent page goes back there instead, keeping the request.
 */
export function redirectToAuthScreen(request, errorCode, cookieHeader = '') {
  const requestUrl = new URL(request.url);
  const connect = connectReturnUrl(request, parseCookies(request).av_oauth_next, errorCode);
  const destination = new URL(connect || '/login', requestUrl.origin);
  if (!connect) destination.searchParams.set('auth_error', errorCode);

  const headers = new Headers({ location: destination.toString() });
  if (cookieHeader) headers.append('set-cookie', cookieHeader);
  if (connect) headers.append('set-cookie', clearCookieHeader('av_oauth_next'));

  return new Response(null, {
    status: 302,
    headers
  });
}
