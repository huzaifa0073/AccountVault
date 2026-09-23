import { clearCookieHeader } from './auth.js';

const OAUTH_COOKIE_ATTRS = 'Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=600';

export function providerCallbackUrl(request, provider) {
  const url = new URL(request.url);
  return `${url.origin}/api/auth/${provider}/callback`;
}

export function redirectToAuthScreen(request, errorCode, cookieHeader = '') {
  const requestUrl = new URL(request.url);
  const destination = new URL('/', requestUrl.origin);
  destination.searchParams.set('auth_error', errorCode);

  const headers = new Headers({ location: destination.toString() });
  if (cookieHeader) headers.append('set-cookie', cookieHeader);

  return new Response(null, {
    status: 302,
    headers
  });
}

export function safeNextPath(value) {
  const next = String(value || '').trim();
  if (!next.startsWith('/') || next.startsWith('//') || next.includes('\\')) return '';
  return next.slice(0, 200);
}

export function oauthStateCookie(state) {
  return `av_oauth_state=${encodeURIComponent(state)}; ${OAUTH_COOKIE_ATTRS}`;
}

export function oauthNextCookie(next) {
  return `av_oauth_next=${encodeURIComponent(next)}; ${OAUTH_COOKIE_ATTRS}`;
}

export function applyOAuthCookies(headers, { state, next }) {
  headers.append('set-cookie', oauthStateCookie(state));
  headers.append('set-cookie', next ? oauthNextCookie(next) : clearCookieHeader('av_oauth_next'));
}

export function readOAuthNext(cookies) {
  return safeNextPath(cookies?.av_oauth_next) || '/';
}
