import { createSessionCookie, identityMatchesAllowlist, normalizeUsername, parseAllowlist, signValue } from './auth.js';
import { sendSystemEmail } from './outbound-mail.js';
import { sameVerifier, verifyGuardedAttempt, clientAddress } from './pin-guard.js';
import { ensureSchema } from './schema-meta.js';

/**
 * Email + password sign-in for people who don't use Google, Apple, Discord or Microsoft.
 *
 * - An address only gets a password after a 6-digit code sent to it is entered, which
 *   proves the person reads that inbox. The same code flow resets a forgotten password.
 *   Without it, anyone could claim someone else's email and open that person's vault.
 * - Passwords are stored as an HMAC keyed with a server secret and a per-user salt, like
 *   admin-password.js: Workers' 10 ms CPU limit rules out slow hashes. Sign-in attempts
 *   are limited per email, per network, and per email + network (pin-guard.js).
 * - A successful sign-in mints the same av_session as the other providers (provider
 *   'email'), so vaults, billing and the account switcher work unchanged.
 * - LoginScout's own inbox domains can't be used (those mailboxes are handed out to
 *   users), and neither can admin or owner addresses (they keep Google sign-in).
 */

export const PASSWORD_MIN = 8;
export const PASSWORD_MAX = 200;
export const CODE_TTL_MS = 10 * 60 * 1000;
export const CODE_MAX_ATTEMPTS = 5;
export const CODE_SENDS_PER_HOUR = Object.freeze({ email: 5, ip: 20 });
export const PASSWORD_LOGIN_LIMITS = Object.freeze({ pair: 5, user: 10, ip: 20 });
export const PASSWORD_LOCK_SCOPE = 'pw';
export const SYSTEM_FROM = 'LoginScout <hello@loginscout.com>';

const BLOCKED_DOMAINS = ['loginscout.com', 'privatesolution.org'];
const EMAIL_RE = /^[^\s@]{1,64}@[^\s@]+\.[^\s@]{2,}$/;
const MISMATCH = "That email and password don't match.";

function fail(message, status = 400, code = '') {
  const error = new Error(message);
  error.status = status;
  if (code) error.code = code;
  throw error;
}

export async function ensurePasswordTables(env) {
  if (!env?.DB) fail('Email sign-in is not available right now.', 503, 'not_configured');
  return ensureSchema(env, 'password-auth', 1, async () => {
    await env.DB.batch([
      env.DB.prepare(`CREATE TABLE IF NOT EXISTS password_users (
        email TEXT PRIMARY KEY,
        salt TEXT NOT NULL,
        hash TEXT NOT NULL,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL,
        last_login_at TEXT NOT NULL DEFAULT ''
      )`),
      env.DB.prepare(`CREATE TABLE IF NOT EXISTS email_codes (
        email TEXT PRIMARY KEY,
        code_hash TEXT NOT NULL,
        attempts INTEGER NOT NULL DEFAULT 0,
        expires_at INTEGER NOT NULL,
        created_at INTEGER NOT NULL
      )`),
      env.DB.prepare(`CREATE TABLE IF NOT EXISTS email_code_sends (
        bucket TEXT NOT NULL,
        window_start INTEGER NOT NULL,
        count INTEGER NOT NULL DEFAULT 0,
        PRIMARY KEY (bucket, window_start)
      )`)
    ]);
  });
}

/** Why this address can't use a password, or '' if it can. */
export function passwordEmailProblem(env, email) {
  const address = normalizeUsername(email);
  if (address.length > 254 || !EMAIL_RE.test(address)) return 'Enter a valid email address.';
  const domain = address.slice(address.lastIndexOf('@') + 1);
  if (BLOCKED_DOMAINS.some((blocked) => domain === blocked || domain.endsWith(`.${blocked}`))) {
    return "LoginScout inboxes can't sign in with a password. Use an email you own outside LoginScout.";
  }
  const admins = parseAllowlist(env?.ADMIN_EMAILS || env?.ADMIN_USERNAMES || '');
  const owners = parseAllowlist(env?.OWNER_EMAILS || '');
  if (identityMatchesAllowlist(admins, address) || identityMatchesAllowlist(owners, address)) {
    return 'This email signs in with Google. Use Continue with Google.';
  }
  return '';
}

/** Why this password is not allowed, or '' if it is. */
export function passwordProblem(password) {
  const text = String(password ?? '');
  if (text.length < PASSWORD_MIN) return `Use at least ${PASSWORD_MIN} characters for your password.`;
  if (text.length > PASSWORD_MAX) return `Use at most ${PASSWORD_MAX} characters for your password.`;
  return '';
}

function secretFor(env, purpose) {
  const secret = String(env?.SESSION_SECRET || '');
  if (!secret) fail('Email sign-in is not configured.', 503, 'not_configured');
  return `${secret}:${purpose}`;
}

function randomHex(length) {
  const bytes = new Uint8Array(length);
  crypto.getRandomValues(bytes);
  return [...bytes].map((byte) => byte.toString(16).padStart(2, '0')).join('');
}

export function newEmailCode() {
  const value = crypto.getRandomValues(new Uint32Array(1))[0] % 1_000_000;
  return String(value).padStart(6, '0');
}

async function hashPassword(env, salt, password) {
  return signValue(`${salt}:${String(password ?? '').normalize('NFC')}`, secretFor(env, 'customer-password'));
}

async function hashCode(env, email, code) {
  return signValue(`${email}:${code}`, secretFor(env, 'email-code'));
}

/** One more send in this hour's window, if the cap allows it. */
async function consumeSend(env, bucket, cap, now) {
  const windowStart = Math.floor(now / 3_600_000) * 3_600_000;
  await env.DB.prepare(
    `INSERT INTO email_code_sends (bucket, window_start, count) VALUES (?, ?, 0)
     ON CONFLICT(bucket, window_start) DO NOTHING`
  )
    .bind(bucket, windowStart)
    .run();
  const result = await env.DB.prepare(
    `UPDATE email_code_sends SET count = count + 1 WHERE bucket = ? AND window_start = ? AND count < ?`
  )
    .bind(bucket, windowStart, cap)
    .run();
  return Number(result?.meta?.changes || 0) > 0;
}

export function codeEmail(code) {
  const text = [
    `Your LoginScout code is ${code}.`,
    '',
    'Enter it to finish signing in with this email. It expires in 10 minutes.',
    '',
    "If you didn't ask for this code, ignore this email. Nobody can sign in without it."
  ].join('\n');
  const html = `<div style="font-family:system-ui,-apple-system,Segoe UI,Roboto,sans-serif;max-width:480px;margin:0 auto;padding:24px;color:#0a1404">
  <p style="margin:0 0 16px;font-size:16px">Your LoginScout code is:</p>
  <p style="margin:0 0 20px;font-size:32px;font-weight:700;letter-spacing:6px">${code}</p>
  <p style="margin:0 0 12px;font-size:14px;color:#3f4c37">Enter it to finish signing in with this email. It expires in 10 minutes.</p>
  <p style="margin:0;font-size:13px;color:#5f6f55">If you didn't ask for this code, ignore this email. Nobody can sign in without it.</p>
</div>`;
  return { subject: `${code} is your LoginScout code`, text, html };
}

/**
 * Email a 6-digit code to an address. Used both to create a password and to reset one,
 * so the reply never says whether the address already has a password.
 */
export async function sendEmailCode(env, request, { email, now = Date.now(), deliver = sendSystemEmail } = {}) {
  const address = normalizeUsername(email);
  const problem = passwordEmailProblem(env, address);
  if (problem) fail(problem, 400, 'invalid_email');
  await ensurePasswordTables(env);

  const ip = clientAddress(request);
  const ipOk = await consumeSend(env, `ip:${ip}`, CODE_SENDS_PER_HOUR.ip, now);
  const emailOk = ipOk && (await consumeSend(env, `email:${address}`, CODE_SENDS_PER_HOUR.email, now));
  if (!ipOk || !emailOk) fail('Too many codes asked for. Wait a little, then try again.', 429, 'rate_limited');
  await env.DB.prepare('DELETE FROM email_code_sends WHERE window_start < ?')
    .bind(now - 24 * 3_600_000)
    .run()
    .catch(() => {});

  const code = newEmailCode();
  await env.DB.prepare(
    `INSERT INTO email_codes (email, code_hash, attempts, expires_at, created_at) VALUES (?, ?, 0, ?, ?)
     ON CONFLICT(email) DO UPDATE SET code_hash = excluded.code_hash, attempts = 0,
       expires_at = excluded.expires_at, created_at = excluded.created_at`
  )
    .bind(address, await hashCode(env, address, code), now + CODE_TTL_MS, now)
    .run();

  try {
    await deliver(env, { from: SYSTEM_FROM, to: [address], ...codeEmail(code) });
  } catch (error) {
    console.error('password-auth: code email failed', error?.message || String(error));
    fail("We couldn't send the email. Try again in a minute.", 502, 'send_failed');
  }
  return { ok: true };
}

/** Clear this address's password lock, e.g. after it proved ownership with a code. */
async function clearPasswordLock(env, address) {
  await env.DB.prepare(
    `DELETE FROM pin_attempts WHERE key = ? OR substr(key, 1, length(?)) = ?`
  )
    .bind(`${PASSWORD_LOCK_SCOPE}:user:${address}`, `${PASSWORD_LOCK_SCOPE}:pair:${address}|`, `${PASSWORD_LOCK_SCOPE}:pair:${address}|`)
    .run()
    .catch(() => {}); // pin_attempts may not exist yet
}

/**
 * Check the emailed code and set the password (creates the login, or resets it).
 * @returns {Promise<{ email: string, session: string }>}
 */
export async function verifyEmailCode(env, request, { email, code, password, now = Date.now() } = {}) {
  const address = normalizeUsername(email);
  const problem = passwordEmailProblem(env, address);
  if (problem) fail(problem, 400, 'invalid_email');
  const weak = passwordProblem(password);
  if (weak) fail(weak, 400, 'weak_password');
  await ensurePasswordTables(env);

  const row = await env.DB.prepare('SELECT code_hash, attempts, expires_at FROM email_codes WHERE email = ?')
    .bind(address)
    .first();
  if (!row || Number(row.expires_at) <= now || Number(row.attempts) >= CODE_MAX_ATTEMPTS) {
    fail('That code has expired. Ask for a new one.', 400, 'code_expired');
  }
  const digits = String(code ?? '').replace(/\D/g, '');
  const matches = digits.length === 6 && sameVerifier(row.code_hash, await hashCode(env, address, digits));
  if (!matches) {
    await env.DB.prepare('UPDATE email_codes SET attempts = attempts + 1 WHERE email = ?').bind(address).run();
    fail("That code doesn't match. Check the email and try again.", 400, 'code_mismatch');
  }

  await env.DB.prepare('DELETE FROM email_codes WHERE email = ?').bind(address).run();
  const salt = randomHex(16);
  const stamp = new Date(now).toISOString();
  await env.DB.prepare(
    `INSERT INTO password_users (email, salt, hash, created_at, updated_at, last_login_at) VALUES (?, ?, ?, ?, ?, ?)
     ON CONFLICT(email) DO UPDATE SET salt = excluded.salt, hash = excluded.hash,
       updated_at = excluded.updated_at, last_login_at = excluded.last_login_at`
  )
    .bind(address, salt, await hashPassword(env, salt, password), stamp, stamp, stamp)
    .run();
  await clearPasswordLock(env, address);
  return { email: address, session: await createSessionCookie(address, env.SESSION_SECRET, { provider: 'email' }) };
}

export function passwordLockedMessage(retryAfterSeconds) {
  const minutes = Math.max(1, Math.ceil(Number(retryAfterSeconds || 0) / 60));
  return `Too many wrong passwords. Try again in ${minutes} minute${minutes === 1 ? '' : 's'}, or reset your password.`;
}

/**
 * Sign in with an email and password.
 * @returns {Promise<{ email: string, session: string }>}
 */
export async function signInWithPassword(env, request, { email, password, now = Date.now() } = {}) {
  const address = normalizeUsername(email);
  if (passwordEmailProblem(env, address) || !password) fail(MISMATCH, 401, 'bad_credentials');
  await ensurePasswordTables(env);
  const row = await env.DB.prepare('SELECT salt, hash FROM password_users WHERE email = ?').bind(address).first();
  const result = await verifyGuardedAttempt(env, request, {
    username: address,
    exists: Boolean(row),
    scope: PASSWORD_LOCK_SCOPE,
    limits: PASSWORD_LOGIN_LIMITS,
    now,
    check: async () => sameVerifier(row.hash, await hashPassword(env, row.salt, password))
  });
  if (!result.ok) {
    if (result.locked) fail(passwordLockedMessage(result.retryAfterSeconds), 429, 'locked');
    fail(MISMATCH, 401, 'bad_credentials');
  }
  await env.DB.prepare('UPDATE password_users SET last_login_at = ? WHERE email = ?')
    .bind(new Date(now).toISOString(), address)
    .run();
  return { email: address, session: await createSessionCookie(address, env.SESSION_SECRET, { provider: 'email' }) };
}
