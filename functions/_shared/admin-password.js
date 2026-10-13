import {
  base64UrlDecode,
  base64UrlEncode,
  identityMatchesAllowlist,
  normalizeUsername,
  parseAllowlist,
  parseCookies,
  signValue
} from './auth.js';
import { ensureSchema } from './schema-meta.js';
import { sameVerifier, verifyGuardedAttempt } from './pin-guard.js';

/**
 * Emergency admin logins: an email + password that opens /admin when Google sign-in
 * isn't available. Created, reset and revoked by Google admins only.
 *
 * - Passwords are generated (20 characters from a 32-letter alphabet, about 100 bits)
 *   unless the admin types their own. Generated ones forgive case, dashes and spaces;
 *   custom ones must match exactly. Both are stored as an HMAC keyed with a server
 *   secret, which fits the free plan's 10 ms CPU limit; short custom passwords rely on
 *   the attempt limits and that secret, so the admin UI warns about them.
 * - The cookie (av_admin) is separate from av_session: it is only read by requireAdmin,
 *   so it can never open a vault or act as a customer.
 * - Every request re-checks the login row, so revoke and reset take effect at once, and a
 *   login only works while the Google admin who created it is still on ADMIN_EMAILS.
 * - Logins can't use an address that already signs in as an admin or owner with Google,
 *   so a password holder never inherits owner perks or another admin's identity.
 */

export const ADMIN_COOKIE = 'av_admin';
export const ADMIN_COOKIE_PATH = '/api';
export const ADMIN_SESSION_MS = 12 * 60 * 60 * 1000;
/**
 * pair (email + network) and ip lock attackers out of their own networks. A per-email
 * lock would let anyone who knows the address lock the real holder out, so generated
 * passwords (too strong to guess) skip it; custom ones keep it, since a short custom
 * password could otherwise be guessed from many networks. Resets clear it.
 */
export const ADMIN_LOGIN_LIMITS = Object.freeze({ pair: 5, user: Infinity, ip: 20 });
export const ADMIN_CUSTOM_LOGIN_LIMITS = Object.freeze({ pair: 5, user: 10, ip: 20 });
export const ADMIN_LOGIN_EXPIRY_DAYS = Object.freeze([1, 7, 30, 0]); // 0 = no expiry
export const ADMIN_PASSWORD_MAX = 200;

// 32 lowercase characters with no l/1 or o/0 lookalikes: easy to read aloud or retype on a phone.
const ALPHABET = 'abcdefghijkmnpqrstuvwxyz23456789';
const EMAIL_RE = /^[^\s@]{1,64}@[^\s@]+\.[^\s@]{2,}$/;
const LOGIN_COLUMNS = 'id, email, label, kind, version, created_by, created_at, expires_at, last_used_at, revoked_at';

function fail(message, status = 400, code = '') {
  const error = new Error(message);
  error.status = status;
  if (code) error.code = code;
  throw error;
}

async function ensureAdminPasswordTables(env) {
  return ensureSchema(env, 'admin-password-logins', 1, async () => {
    await env.DB.prepare(
      `CREATE TABLE IF NOT EXISTS admin_password_logins (
        id TEXT PRIMARY KEY,
        email TEXT NOT NULL UNIQUE,
        label TEXT NOT NULL DEFAULT '',
        salt TEXT NOT NULL,
        hash TEXT NOT NULL,
        kind TEXT NOT NULL DEFAULT 'generated',
        version INTEGER NOT NULL DEFAULT 1,
        created_by TEXT NOT NULL DEFAULT '',
        created_at TEXT NOT NULL,
        expires_at TEXT NOT NULL DEFAULT '',
        last_used_at TEXT NOT NULL DEFAULT '',
        revoked_at TEXT NOT NULL DEFAULT ''
      )`
    ).run();
  });
}

function adminAllowlistOf(env) {
  return parseAllowlist(env?.ADMIN_EMAILS || env?.ADMIN_USERNAMES || '');
}

/** Whether this address already gets admin or owner rights through Google sign-in. */
function signsInWithGoogle(env, address) {
  return (
    identityMatchesAllowlist(adminAllowlistOf(env), address) ||
    identityMatchesAllowlist(parseAllowlist(env?.OWNER_EMAILS || ''), address)
  );
}

/** A login is only honoured while the Google admin who created it is still an admin. */
function creatorStillAdmin(env, row) {
  return Boolean(row?.created_by) && identityMatchesAllowlist(adminAllowlistOf(env), row.created_by);
}

/** 20 random characters in four groups of five, e.g. "k7qxm-pz9wd-…". */
export function generateAdminPassword() {
  const chars = [];
  const bytes = new Uint8Array(20);
  crypto.getRandomValues(bytes);
  for (const byte of bytes) chars.push(ALPHABET[byte & 31]); // 256 is a multiple of 32: no bias
  return [0, 5, 10, 15].map((i) => chars.slice(i, i + 5).join('')).join('-');
}

function normalizePassword(value, kind = 'generated') {
  const text = String(value ?? '').normalize('NFC');
  // Custom passwords must match exactly, as typed.
  if (kind === 'custom') return text;
  // Generated ones work with or without dashes and spaces, in any case (phones capitalize the first letter).
  return text.replace(/[\s-]/g, '').toLowerCase();
}

function hexBytes(length) {
  const bytes = new Uint8Array(length);
  crypto.getRandomValues(bytes);
  return [...bytes].map((b) => b.toString(16).padStart(2, '0')).join('');
}

async function passwordHash(env, salt, password, kind = 'generated') {
  const secret = String(env?.SESSION_SECRET || '');
  if (!secret) fail('Admin sign-in is not configured.', 503, 'not_configured');
  return signValue(`${kind}:${salt}:${normalizePassword(password, kind)}`, `${secret}:admin-password`);
}

function expiryFor(days, now) {
  const n =
    typeof days === 'number' ? days : typeof days === 'string' && /^\d+$/.test(days.trim()) ? Number(days) : NaN;
  if (!ADMIN_LOGIN_EXPIRY_DAYS.includes(n)) fail('Choose 1, 7 or 30 days, or no expiry.');
  return n === 0 ? '' : new Date(now + n * 86_400_000).toISOString();
}

function isExpired(row, now) {
  return Boolean(row?.expires_at) && Date.parse(row.expires_at) <= now;
}

function isUsable(env, row, now) {
  return Boolean(row) && !row.revoked_at && !isExpired(row, now) && creatorStillAdmin(env, row);
}

function publicLogin(row, now = Date.now()) {
  return {
    id: row.id,
    email: row.email,
    label: row.label || '',
    custom: row.kind === 'custom',
    createdBy: row.created_by || '',
    createdAt: row.created_at,
    expiresAt: row.expires_at || null,
    expired: isExpired(row, now),
    lastUsedAt: row.last_used_at || null
  };
}

/** Clear a login's per-email lock (custom passwords) so a reset gives its holder a clean start. */
async function clearEmailLock(env, address) {
  await env.DB.prepare('DELETE FROM pin_attempts WHERE key = ?')
    .bind(`adminpw:user:${address}`)
    .run()
    .catch(() => {}); // pin_attempts may not exist yet
}

export async function listAdminLogins(env, { now = Date.now() } = {}) {
  await ensureAdminPasswordTables(env);
  const { results = [] } = await env.DB.prepare(
    `SELECT ${LOGIN_COLUMNS} FROM admin_password_logins WHERE revoked_at = '' ORDER BY created_at DESC LIMIT 100`
  ).all();
  return results.map((row) => publicLogin(row, now));
}

/**
 * Create a login, or give an existing email a new password (which also signs out
 * everyone using the old one). With no `password`, one is generated and returned once;
 * a custom password is never echoed back. Only its hash is stored.
 */
export async function createAdminLogin(
  env,
  creator,
  { email, label = '', expiresInDays = 7, password: chosen = '', now = Date.now() } = {}
) {
  await ensureAdminPasswordTables(env);
  const address = normalizeUsername(typeof email === 'string' ? email : '');
  if (!EMAIL_RE.test(address) || address.length > 120) fail('Enter a valid email address.');
  if (signsInWithGoogle(env, address)) {
    fail('That address already has admin access through Google sign-in. Use a different email for the emergency login.');
  }
  const name = String(typeof label === 'string' ? label : '').replace(/[\r\n<>]/g, ' ').trim().slice(0, 60);
  const expiresAt = expiryFor(expiresInDays, now);
  if (chosen != null && typeof chosen !== 'string') fail('The password must be text.');
  const custom = typeof chosen === 'string' && chosen.length > 0;
  if (custom && !chosen.trim()) fail('The password cannot be only spaces.');
  if (custom && chosen.length > ADMIN_PASSWORD_MAX) fail(`Use at most ${ADMIN_PASSWORD_MAX} characters.`);
  const kind = custom ? 'custom' : 'generated';
  const password = custom ? chosen : generateAdminPassword();
  const salt = hexBytes(16);
  const hash = await passwordHash(env, salt, password, kind);
  const created = new Date(now).toISOString();
  const by = normalizeUsername(creator?.email);

  // One statement, so concurrent creates/resets can't race into a duplicate-key error
  // or a stale password. A revoked row for this email is brought back to life.
  const row = await env.DB.prepare(
    `INSERT INTO admin_password_logins
       (id, email, label, salt, hash, kind, version, created_by, created_at, expires_at, last_used_at, revoked_at)
     VALUES (?, ?, ?, ?, ?, ?, 1, ?, ?, ?, '', '')
     ON CONFLICT(email) DO UPDATE SET
       label = excluded.label, salt = excluded.salt, hash = excluded.hash, kind = excluded.kind,
       version = admin_password_logins.version + 1, created_by = excluded.created_by,
       created_at = excluded.created_at, expires_at = excluded.expires_at, last_used_at = '', revoked_at = ''
     RETURNING ${LOGIN_COLUMNS}`
  )
    .bind(crypto.randomUUID(), address, name, salt, hash, kind, by, created, expiresAt)
    .first();
  await clearEmailLock(env, address);
  return {
    login: publicLogin(row, now),
    // The creator typed a custom password themselves; only a generated one needs showing.
    password: custom ? null : password,
    custom,
    replaced: Number(row.version) > 1
  };
}

/**
 * Revoke a login. The row is kept (marked revoked) so audit trails can still tell who
 * created it; anyone signed in with it loses access on their next request.
 */
/**
 * Change an existing login's password and keep its name and expiry. Blank generates a
 * strong one. Anyone signed in with the old password is signed out (version bump).
 */
export async function changeAdminLoginPassword(env, id, { password: chosen = '', now = Date.now() } = {}) {
  await ensureAdminPasswordTables(env);
  if (chosen != null && typeof chosen !== 'string') fail('The password must be text.');
  const custom = typeof chosen === 'string' && chosen.length > 0;
  if (custom && !chosen.trim()) fail('The password cannot be only spaces.');
  if (custom && chosen.length > ADMIN_PASSWORD_MAX) fail(`Use at most ${ADMIN_PASSWORD_MAX} characters.`);
  const kind = custom ? 'custom' : 'generated';
  const password = custom ? chosen : generateAdminPassword();
  const salt = hexBytes(16);
  const hash = await passwordHash(env, salt, password, kind);
  const row = await env.DB.prepare(
    `UPDATE admin_password_logins SET salt = ?, hash = ?, kind = ?, version = version + 1
     WHERE id = ? AND revoked_at = '' RETURNING ${LOGIN_COLUMNS}`
  )
    .bind(salt, hash, kind, String(id ?? ''))
    .first();
  if (!row) fail('That login no longer exists.', 404);
  await clearEmailLock(env, row.email);
  return { login: publicLogin(row, now), password: custom ? null : password, custom, replaced: true };
}

export async function revokeAdminLogin(env, id, { now = Date.now() } = {}) {
  await ensureAdminPasswordTables(env);
  const row = await env.DB.prepare(
    `UPDATE admin_password_logins SET revoked_at = ?, version = version + 1
     WHERE id = ? AND revoked_at = '' RETURNING email`
  )
    .bind(new Date(now).toISOString(), String(id ?? ''))
    .first();
  if (!row) fail('That login no longer exists.', 404);
  await clearEmailLock(env, row.email);
  return { id: String(id), revoked: true };
}

/**
 * Check an email + password with attempt limiting. Every address is counted the same
 * way, so the lockout doesn't reveal which emails have logins.
 * @returns {Promise<{ ok: true, row: any } | { ok: false, locked: boolean, retryAfterSeconds: number }>}
 */
export async function verifyAdminPassword(env, request, { email, password, now = Date.now() }) {
  await ensureAdminPasswordTables(env);
  const address = normalizeUsername(email);
  const row = EMAIL_RE.test(address)
    ? await env.DB.prepare(`SELECT ${LOGIN_COLUMNS}, salt, hash FROM admin_password_logins WHERE email = ?`).bind(address).first()
    : null;
  const usable = isUsable(env, row, now);
  const kind = row?.kind === 'custom' ? 'custom' : 'generated';
  // Hash even for unknown emails so response time doesn't reveal which logins exist.
  const candidate = await passwordHash(env, row?.salt || '00', password, kind);
  const result = await verifyGuardedAttempt(env, request, {
    scope: 'adminpw',
    username: address || '-',
    exists: true,
    limits: usable && kind === 'custom' ? ADMIN_CUSTOM_LOGIN_LIMITS : ADMIN_LOGIN_LIMITS,
    now,
    check: () => usable && sameVerifier(row.hash, candidate)
  });
  if (!result.ok) return result;
  await env.DB.prepare('UPDATE admin_password_logins SET last_used_at = ? WHERE id = ?')
    .bind(new Date(now).toISOString(), row.id)
    .run();
  return { ok: true, row };
}

/** Signed cookie value: login id, its password version, and an expiry. */
export async function createAdminCookie(env, row, { now = Date.now() } = {}) {
  const loginExpiry = row.expires_at ? Date.parse(row.expires_at) : Infinity;
  const exp = Math.min(now + ADMIN_SESSION_MS, loginExpiry);
  const payload = base64UrlEncode(JSON.stringify({ id: row.id, v: Number(row.version) || 1, exp }));
  const signature = await signValue(payload, `${env.SESSION_SECRET}:admin-cookie`);
  return { value: `${payload}.${signature}`, exp };
}

/**
 * No Max-Age: the cookie ends when the browser closes (shared computers), and the signed
 * `exp` claim still caps it at 12 hours on the server.
 */
export function adminCookieHeader(value) {
  return `${ADMIN_COOKIE}=${encodeURIComponent(value)}; Path=${ADMIN_COOKIE_PATH}; HttpOnly; Secure; SameSite=Strict`;
}

export function clearAdminCookieHeader() {
  return `${ADMIN_COOKIE}=; Path=${ADMIN_COOKIE_PATH}; HttpOnly; Secure; SameSite=Strict; Max-Age=0`;
}

/**
 * The admin identity behind a valid av_admin cookie, or null. Database errors are
 * thrown (not treated as "signed out") so callers can answer 503 during an outage.
 * @returns {Promise<null | { email: string, name: string, picture: null, provider: 'password', delegated: true, loginId: string, createdBy: string }>}
 */
export async function readAdminPasswordSession(request, env, { now = Date.now() } = {}) {
  const secret = env?.SESSION_SECRET;
  if (!secret || !env?.DB) return null;
  const raw = parseCookies(request)[ADMIN_COOKIE];
  if (!raw || !raw.includes('.')) return null;
  const [payload, signature] = raw.split('.');
  if (!sameVerifier(signature, await signValue(payload, `${secret}:admin-cookie`))) return null;
  let claims;
  try {
    claims = JSON.parse(new TextDecoder().decode(base64UrlDecode(payload)));
  } catch {
    return null;
  }
  if (!claims || typeof claims.id !== 'string' || !(Number(claims.exp) > now)) return null;
  await ensureAdminPasswordTables(env);
  const row = await env.DB.prepare(`SELECT ${LOGIN_COLUMNS} FROM admin_password_logins WHERE id = ?`).bind(claims.id).first();
  if (!isUsable(env, row, now) || Number(row.version) !== Number(claims.v)) return null;
  return {
    email: row.email,
    name: row.label || '',
    picture: null,
    provider: 'password',
    delegated: true,
    loginId: row.id,
    createdBy: row.created_by
  };
}
