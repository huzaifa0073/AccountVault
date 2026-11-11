/**
 * Shared pieces for the non-Google sign-in providers (Apple, Discord, Microsoft).
 *
 * Every provider ends the same way as Google: a signed av_session cookie for a
 * verified email. The vault API treats any such session as a server-key
 * ("Google mode") vault, so providers only differ in how they prove the email.
 * A provider stays hidden until all of its environment variables are set.
 */
import {
  base64UrlDecode,
  base64UrlEncode,
  clearCookieHeader,
  createSessionCookie,
  parseCookies,
  sessionCookieHeader
} from './auth.js';
import { clearAdminCookieHeader } from './admin-password.js';

const encoder = new TextEncoder();
const decoder = new TextDecoder();

export const OAUTH_PROVIDERS = {
  google: { env: ['GOOGLE_CLIENT_ID', 'GOOGLE_CLIENT_SECRET'] },
  apple: { env: ['APPLE_CLIENT_ID', 'APPLE_TEAM_ID', 'APPLE_KEY_ID', 'APPLE_PRIVATE_KEY'] },
  discord: { env: ['DISCORD_CLIENT_ID', 'DISCORD_CLIENT_SECRET'] },
  microsoft: { env: ['MICROSOFT_CLIENT_ID', 'MICROSOFT_CLIENT_SECRET'] }
};

/** @returns {string[]} providers whose credentials (and the session secret) are configured */
export function configuredProviders(env = {}) {
  if (!env.SESSION_SECRET) return [];
  return Object.entries(OAUTH_PROVIDERS)
    .filter(([, provider]) => provider.env.every((name) => String(env[name] ?? '').trim()))
    .map(([id]) => id);
}

export function isProviderConfigured(env, id) {
  return configuredProviders(env).includes(id);
}

export function callbackUrl(request, provider) {
  return `${new URL(request.url).origin}/api/auth/${provider}/callback`;
}

export function safeNextPath(value) {
  const next = String(value || '').trim();
  if (!next.startsWith('/') || next.startsWith('//') || next.includes('\\')) return '';
  // Browsers drop tabs and newlines in URLs, so '/<tab>/evil.example' would become '//evil.example'.
  if (/[\u0000-\x20\u007f]/.test(next)) return '';
  return next.slice(0, 200);
}

export function randomToken(bytes = 24) {
  return base64UrlEncode(crypto.getRandomValues(new Uint8Array(bytes)));
}

/**
 * Short-lived cookie for OAuth state. Apple posts its callback cross-site
 * (response_mode=form_post), which SameSite=Lax cookies would not survive.
 */
export function flowCookie(name, value, { crossSitePost = false } = {}) {
  const sameSite = crossSitePost ? 'None' : 'Lax';
  return `${name}=${encodeURIComponent(value)}; Path=/api/auth; HttpOnly; Secure; SameSite=${sameSite}; Max-Age=600`;
}

export function clearFlowCookie(name, { crossSitePost = false } = {}) {
  const sameSite = crossSitePost ? 'None' : 'Lax';
  return `${name}=; Path=/api/auth; HttpOnly; Secure; SameSite=${sameSite}; Max-Age=0`;
}

const FLOW_COOKIES = ['av_oauth_state', 'av_oauth_next', 'av_oauth_nonce'];

/** Where a finished sign-in lands when no `next` was asked for: the vault, which creates itself on first visit. */
export const SIGNED_IN_HOME = '/app';

/** Redirect to the provider with fresh state (and nonce) cookies. */
export function startFlow(request, authorizeUrl, { state, nonce = '', crossSitePost = false }) {
  const next = safeNextPath(new URL(request.url).searchParams.get('next'));
  const headers = new Headers({ location: authorizeUrl });
  headers.append('set-cookie', flowCookie('av_oauth_state', state, { crossSitePost }));
  if (nonce) headers.append('set-cookie', flowCookie('av_oauth_nonce', nonce, { crossSitePost }));
  if (next) headers.append('set-cookie', flowCookie('av_oauth_next', next, { crossSitePost }));
  return new Response(null, { status: 302, headers });
}

function clearFlow(headers, crossSitePost) {
  for (const name of FLOW_COOKIES) headers.append('set-cookie', clearFlowCookie(name, { crossSitePost }));
  // Google's flow still sets its state cookie at Path=/.
  headers.append('set-cookie', clearCookieHeader('av_oauth_state'));
}

/**
 * A sign-in started from the AI-connector consent page goes back there when it fails,
 * so the request isn't lost. Returns that page with `auth_error` added, or ''.
 */
export function connectReturnUrl(request, rawNext, code) {
  const next = safeNextPath(rawNext);
  if (!next.startsWith('/connect?request=')) return '';
  const destination = new URL(next, new URL(request.url).origin);
  destination.searchParams.set('auth_error', code);
  return destination.toString();
}

/** Send the visitor back to sign-in with an error code the app turns into a message. */
export function failFlow(request, code, { crossSitePost = false } = {}) {
  const connect = connectReturnUrl(request, parseCookies(request).av_oauth_next, code);
  const destination = new URL(connect || '/login', new URL(request.url).origin);
  if (!connect) destination.searchParams.set('auth_error', code);
  const headers = new Headers({ location: destination.toString() });
  clearFlow(headers, crossSitePost);
  return new Response(null, { status: 303, headers });
}

/** @returns {{ state: string, nonce: string, next: string }} */
export function readFlowCookies(request) {
  const cookies = parseCookies(request);
  return {
    state: String(cookies.av_oauth_state || ''),
    nonce: String(cookies.av_oauth_nonce || ''),
    next: safeNextPath(cookies.av_oauth_next) || SIGNED_IN_HOME
  };
}

/** Constant-time compare for state values. */
export function sameToken(a, b) {
  const left = String(a || '');
  const right = String(b || '');
  if (!left || left.length !== right.length) return false;
  let diff = 0;
  for (let i = 0; i < left.length; i += 1) diff |= left.charCodeAt(i) ^ right.charCodeAt(i);
  return diff === 0;
}

/** Mint the LoginScout session for a verified email and continue to `next`. */
export async function finishFlow(request, env, identity, { next = SIGNED_IN_HOME, crossSitePost = false } = {}) {
  const session = await createSessionCookie(identity.email, env.SESSION_SECRET, {
    name: identity.name,
    picture: identity.picture,
    provider: identity.provider
  });
  const headers = new Headers({ location: next || SIGNED_IN_HOME });
  headers.append('set-cookie', sessionCookieHeader(session));
  // A new sign-in ends any emergency admin login left in this browser.
  headers.append('set-cookie', clearAdminCookieHeader());
  clearFlow(headers, crossSitePost);
  return new Response(null, { status: 303, headers });
}

export function decodeJwtPart(part) {
  return JSON.parse(decoder.decode(base64UrlDecode(part)));
}

// ---------- Microsoft ----------

/**
 * Personal Microsoft accounts only (the same accounts Xbox uses). The /consumers
 * authority avoids work/school tenants, whose email claim is not always verified.
 */
export const MICROSOFT_AUTHORITY = 'https://login.microsoftonline.com/consumers/oauth2/v2.0';

// ---------- Apple ----------

export const APPLE_ISSUER = 'https://appleid.apple.com';

function pemToDer(pem) {
  const body = String(pem || '')
    .replace(/\\n/g, '\n')
    .replace(/-----[^-]+-----/g, '')
    .replace(/\s+/g, '');
  return base64UrlDecode(body.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, ''));
}

/**
 * Apple's client_secret is a short-lived ES256 JWT signed with the .p8 key
 * from the Apple Developer account (Keys → Sign in with Apple).
 */
export async function appleClientSecret(env, now = Math.floor(Date.now() / 1000)) {
  const key = await crypto.subtle.importKey(
    'pkcs8',
    pemToDer(env.APPLE_PRIVATE_KEY),
    { name: 'ECDSA', namedCurve: 'P-256' },
    false,
    ['sign']
  );
  const header = { alg: 'ES256', kid: env.APPLE_KEY_ID };
  const payload = { iss: env.APPLE_TEAM_ID, iat: now, exp: now + 300, aud: APPLE_ISSUER, sub: env.APPLE_CLIENT_ID };
  const input = `${base64UrlEncode(JSON.stringify(header))}.${base64UrlEncode(JSON.stringify(payload))}`;
  // WebCrypto returns ECDSA signatures as raw r||s, which is the JWS encoding.
  const signature = await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, key, encoder.encode(input));
  return `${input}.${base64UrlEncode(new Uint8Array(signature))}`;
}

/**
 * Verify an Apple id_token against Apple's published keys.
 * @returns {Promise<{ sub: string, email: string, emailVerified: boolean }>}
 */
export async function verifyAppleIdToken(idToken, { clientId, nonce = '', fetcher = fetch, now = Math.floor(Date.now() / 1000) }) {
  const parts = String(idToken || '').split('.');
  if (parts.length !== 3) throw new Error('malformed id_token');
  const header = decodeJwtPart(parts[0]);
  const claims = decodeJwtPart(parts[1]);
  if (header.alg !== 'RS256') throw new Error('unexpected id_token algorithm');

  const response = await fetcher(`${APPLE_ISSUER}/auth/keys`);
  const { keys = [] } = await response.json();
  const jwk = keys.find((key) => key.kid === header.kid);
  if (!jwk) throw new Error('unknown id_token key');

  const key = await crypto.subtle.importKey(
    'jwk',
    { kty: jwk.kty, n: jwk.n, e: jwk.e, alg: 'RS256', ext: true },
    { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' },
    false,
    ['verify']
  );
  const valid = await crypto.subtle.verify(
    'RSASSA-PKCS1-v1_5',
    key,
    base64UrlDecode(parts[2]),
    encoder.encode(`${parts[0]}.${parts[1]}`)
  );
  if (!valid) throw new Error('bad id_token signature');
  if (claims.iss !== APPLE_ISSUER) throw new Error('bad id_token issuer');
  const audiences = Array.isArray(claims.aud) ? claims.aud : [claims.aud];
  if (!audiences.includes(clientId)) throw new Error('bad id_token audience');
  if (!(Number(claims.exp) > now)) throw new Error('expired id_token');
  if (nonce && claims.nonce !== nonce) throw new Error('bad id_token nonce');

  return {
    sub: String(claims.sub || ''),
    email: String(claims.email || ''),
    emailVerified: claims.email_verified === true || claims.email_verified === 'true'
  };
}
