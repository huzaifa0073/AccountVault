const encoder = new TextEncoder();
const decoder = new TextDecoder();

export function json(body, status = 200, headers = {}) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      'content-type': 'application/json; charset=utf-8',
      ...headers
    }
  });
}

export function normalizeUsername(username) {
  return String(username ?? '').trim().toLowerCase();
}

/** Parse comma-separated allowlists (emails or usernames). */
export function parseAllowlist(value) {
  return new Set(
    String(value || '')
      .split(',')
      .map((entry) => normalizeUsername(entry))
      .filter(Boolean)
  );
}

const GMAIL_DOMAINS = new Set(['gmail.com', 'googlemail.com']);

/**
 * Matches an identity against an allowlist of usernames and emails.
 *
 * A bare entry ("hatchenberg") also covers that exact Gmail address, because a
 * Gmail local part belongs to one Google account. It never covers any other
 * domain: anyone can register "hatchenberg@their-domain" as a username, or
 * verify that address on a Google account.
 */
export function identityMatchesAllowlist(allowlist, userId) {
  const id = normalizeUsername(userId);
  if (!id || !allowlist?.size) return false;
  if (allowlist.has(id)) return true;
  const at = id.lastIndexOf('@');
  if (at <= 0) return false;
  return GMAIL_DOMAINS.has(id.slice(at + 1)) && allowlist.has(id.slice(0, at));
}

export function parseCookies(request) {
  return Object.fromEntries(
    (request.headers.get('cookie') ?? '')
      .split(';')
      .map((cookie) => cookie.trim())
      .filter(Boolean)
      .map((cookie) => {
        const index = cookie.indexOf('=');
        return index === -1
          ? [cookie, '']
          : [cookie.slice(0, index), decodeURIComponent(cookie.slice(index + 1))];
      })
  );
}

export function base64UrlEncode(input) {
  const bytes = typeof input === 'string' ? encoder.encode(input) : input;
  let binary = '';
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

export function base64UrlDecode(value) {
  const padded = value.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((value.length + 3) % 4);
  const binary = atob(padded);
  return Uint8Array.from(binary, (char) => char.charCodeAt(0));
}

async function importHmacKey(secret) {
  return crypto.subtle.importKey('raw', encoder.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, [
    'sign',
    'verify'
  ]);
}

export async function signValue(value, secret) {
  const key = await importHmacKey(secret);
  const signature = await crypto.subtle.sign('HMAC', key, encoder.encode(value));
  return base64UrlEncode(new Uint8Array(signature));
}

function normalizeSessionName(value) {
  return String(value ?? '').trim().slice(0, 120);
}

function normalizeSessionPicture(value) {
  try {
    const url = new URL(String(value ?? '').trim());
    return url.protocol === 'https:' ? url.toString().slice(0, 2048) : '';
  } catch {
    return '';
  }
}

/**
 * Sign-in providers that can mint a session. Cookies from before this field existed are Google.
 * 'email' is email + password (password-auth.js).
 */
export const SESSION_PROVIDERS = ['google', 'apple', 'discord', 'microsoft', 'email'];

function normalizeSessionProvider(value) {
  return SESSION_PROVIDERS.includes(value) ? value : 'google';
}

export async function createSessionCookie(email, secret, identity = {}) {
  const session = {
    email: normalizeUsername(email),
    exp: Math.floor(Date.now() / 1000) + 60 * 60 * 24 * 30,
    provider: normalizeSessionProvider(identity.provider)
  };
  const name = normalizeSessionName(identity.name);
  const picture = normalizeSessionPicture(identity.picture);
  if (name) session.name = name;
  if (picture) session.picture = picture;

  const payload = base64UrlEncode(JSON.stringify(session));
  const signature = await signValue(payload, secret);
  return `${payload}.${signature}`;
}

/**
 * Check a signed session value (the av_session format) and read it.
 * @returns {Promise<{ email: string, name: string, picture: string, provider: string } | null>}
 */
export async function verifySessionToken(token, secret) {
  const value = String(token ?? '');
  if (!secret || !value || !value.includes('.')) return null;

  const [payload, signature] = value.split('.');
  const expected = await signValue(payload, secret);
  if (signature !== expected) return null;

  try {
    const session = JSON.parse(decoder.decode(base64UrlDecode(payload)));
    if (!session.email || session.exp < Math.floor(Date.now() / 1000)) return null;
    return {
      email: normalizeUsername(session.email),
      name: normalizeSessionName(session.name),
      picture: normalizeSessionPicture(session.picture),
      provider: normalizeSessionProvider(session.provider)
    };
  } catch {
    return null;
  }
}

export async function readSession(request, env) {
  return verifySessionToken(parseCookies(request).av_session, env.SESSION_SECRET);
}

/**
 * Sign-ins kept on this device for the account switcher. The cookie holds the same
 * signed values as av_session, newest first, so switching never needs a new sign-in
 * while one is still valid. HttpOnly like av_session: page scripts cannot read it.
 */
export const DEVICE_ACCOUNTS_COOKIE = 'av_accounts';
export const MAX_DEVICE_ACCOUNTS = 5;
const DEVICE_ACCOUNTS_MAX_LENGTH = 3600;

/**
 * Every valid sign-in on this device, newest first, one per email. Tampered or
 * expired values drop out.
 * @returns {Promise<Array<{ email: string, name: string, picture: string, provider: string, token: string }>>}
 */
export async function readDeviceSessions(request, env) {
  const raw = String(parseCookies(request)[DEVICE_ACCOUNTS_COOKIE] || '');
  if (!raw || !env.SESSION_SECRET) return [];
  const found = [];
  for (const token of raw.split('~').slice(0, MAX_DEVICE_ACCOUNTS * 2)) {
    const session = await verifySessionToken(token, env.SESSION_SECRET);
    if (session && !found.some((item) => item.email === session.email)) found.push({ ...session, token });
    if (found.length >= MAX_DEVICE_ACCOUNTS) break;
  }
  return found;
}

/** Set-Cookie for the device account list. Oldest sign-ins drop first if it gets too big. */
export function deviceAccountsCookieHeader(tokens = []) {
  const list = tokens.filter(Boolean).slice(0, MAX_DEVICE_ACCOUNTS);
  let value = encodeURIComponent(list.join('~'));
  while (list.length > 1 && value.length > DEVICE_ACCOUNTS_MAX_LENGTH) {
    list.pop();
    value = encodeURIComponent(list.join('~'));
  }
  if (!list.length || value.length > DEVICE_ACCOUNTS_MAX_LENGTH) return clearCookieHeader(DEVICE_ACCOUNTS_COOKIE);
  return `${DEVICE_ACCOUNTS_COOKIE}=${value}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=2592000`;
}

/** What the account switcher may show about a device sign-in. Never the signed value. */
export function publicDeviceAccount(session, currentEmail = '') {
  return {
    email: session.email,
    name: session.name || '',
    picture: session.picture || '',
    provider: session.provider || 'google',
    current: Boolean(currentEmail) && session.email === currentEmail
  };
}

export function sessionCookieHeader(value) {
  return `av_session=${encodeURIComponent(value)}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=2592000`;
}

export function clearCookieHeader(name) {
  return `${name}=; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=0`;
}
