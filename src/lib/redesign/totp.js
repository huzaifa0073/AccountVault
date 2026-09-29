/** Minimal TOTP (RFC 6238) helpers for the MFA screen. */

/**
 * @param {string} input
 * @returns {Uint8Array}
 */
export function base32Decode(input) {
  const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
  const cleaned = String(input || '')
    .toUpperCase()
    .replace(/=+$/g, '')
    .replace(/[^A-Z2-7]/g, '');
  let bits = '';
  for (const ch of cleaned) {
    const val = alphabet.indexOf(ch);
    if (val < 0) continue;
    bits += val.toString(2).padStart(5, '0');
  }
  const bytes = [];
  for (let i = 0; i + 8 <= bits.length; i += 8) {
    bytes.push(parseInt(bits.slice(i, i + 8), 2));
  }
  return new Uint8Array(bytes);
}

/**
 * @param {ArrayBuffer} buffer
 */
function bufferToBytes(buffer) {
  return new Uint8Array(buffer);
}

export const TOTP_ALGORITHMS = /** @type {const} */ (['SHA-1', 'SHA-256', 'SHA-512']);

/** Accepts SHA1, sha-256, etc. from otpauth URIs. @param {string} [value] */
export function normalizeAlgorithm(value) {
  const compact = String(value || 'SHA1').toUpperCase().replace(/[^A-Z0-9]/g, '');
  if (compact === 'SHA256') return 'SHA-256';
  if (compact === 'SHA512') return 'SHA-512';
  return 'SHA-1';
}

/**
 * @param {Uint8Array} key
 * @param {number} counter
 * @param {number} [digits]
 * @param {string} [algorithm]
 */
async function hotp(key, counter, digits = 6, algorithm = 'SHA-1') {
  const data = new ArrayBuffer(8);
  const view = new DataView(data);
  // JS bitwise is 32-bit; write as two uint32
  const high = Math.floor(counter / 0x100000000);
  const low = counter >>> 0;
  view.setUint32(0, high, false);
  view.setUint32(4, low, false);

  const cryptoKey = await crypto.subtle.importKey(
    'raw',
    key,
    { name: 'HMAC', hash: normalizeAlgorithm(algorithm) },
    false,
    ['sign']
  );
  const sig = bufferToBytes(await crypto.subtle.sign('HMAC', cryptoKey, data));
  const offset = sig[sig.length - 1] & 0xf;
  const code =
    ((sig[offset] & 0x7f) << 24) |
    ((sig[offset + 1] & 0xff) << 16) |
    ((sig[offset + 2] & 0xff) << 8) |
    (sig[offset + 3] & 0xff);
  return (code % 10 ** digits).toString().padStart(digits, '0');
}

/**
 * TOTP with the full otpauth option set (digits, algorithm, period).
 * @param {{ secret: string, nowMs?: number, period?: number, digits?: number, algorithm?: string }} options
 * @returns {Promise<string>} the code, or '' when the secret is not valid Base32
 */
export async function generateTotp({ secret, nowMs = Date.now(), period = 30, digits = 6, algorithm = 'SHA-1' }) {
  const key = base32Decode(secret);
  if (!key.length) return '';
  const safeDigits = digits === 8 ? 8 : digits === 7 ? 7 : 6;
  const safePeriod = Number.isFinite(period) && period > 0 ? period : 30;
  return hotp(key, Math.floor(nowMs / 1000 / safePeriod), safeDigits, algorithm);
}

/** True when the text decodes to a usable Base32 secret (at least 80 bits). @param {string} input */
export function isValidBase32Secret(input) {
  const cleaned = String(input || '')
    .toUpperCase()
    .replace(/[\s-]/g, '')
    .replace(/=+$/g, '');
  return /^[A-Z2-7]+$/.test(cleaned) && base32Decode(cleaned).length >= 10;
}

/**
 * @param {string} secretBase32
 * @param {number} [nowMs]
 * @param {number} [period]
 */
export async function totpCode(secretBase32, nowMs = Date.now(), period = 30) {
  const key = base32Decode(secretBase32);
  if (!key.length) return '------';
  const counter = Math.floor(nowMs / 1000 / period);
  return hotp(key, counter);
}

/**
 * @param {number} [nowMs]
 * @param {number} [period]
 */
export function totpRemaining(nowMs = Date.now(), period = 30) {
  const elapsed = Math.floor(nowMs / 1000) % period;
  return period - elapsed;
}

/**
 * @param {string} uri
 * @returns {{ issuer: string, label: string, secret: string, algorithm: string, digits: number, period: number } | null}
 */
export function parseOtpAuthUri(uri) {
  const raw = String(uri || '').trim();
  if (!raw.toLowerCase().startsWith('otpauth://')) return null;
  try {
    const url = new URL(raw);
    const secret = url.searchParams.get('secret') || '';
    if (!secret) return null;
    const path = decodeURIComponent(url.pathname.replace(/^\/+/, ''));
    let issuer = url.searchParams.get('issuer') || '';
    let label = path;
    if (path.includes(':')) {
      const [left, ...rest] = path.split(':');
      if (!issuer) issuer = left;
      label = rest.join(':') || left;
    }
    const digits = Number(url.searchParams.get('digits')) || 6;
    const period = Number(url.searchParams.get('period')) || 30;
    return {
      issuer: issuer || 'MFA',
      label: label || 'Account',
      secret,
      algorithm: normalizeAlgorithm(url.searchParams.get('algorithm') || 'SHA1'),
      digits,
      period
    };
  } catch {
    return null;
  }
}

/**
 * @param {{ issuer?: string, label?: string, secret: string }} entry
 */
export function toOtpAuthUri(entry) {
  const issuer = encodeURIComponent(entry.issuer || 'LoginScout');
  const label = encodeURIComponent(entry.label || 'Account');
  const secret = encodeURIComponent(entry.secret);
  return `otpauth://totp/${issuer}:${label}?secret=${secret}&issuer=${issuer}&algorithm=SHA1&digits=6&period=30`;
}
