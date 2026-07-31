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

/**
 * @param {Uint8Array} key
 * @param {number} counter
 */
async function hotp(key, counter) {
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
    { name: 'HMAC', hash: 'SHA-1' },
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
  return (code % 1_000_000).toString().padStart(6, '0');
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
 * @returns {{ issuer: string, label: string, secret: string } | null}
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
    return { issuer: issuer || 'MFA', label: label || 'Account', secret };
  } catch {
    return null;
  }
}

/**
 * @param {{ issuer?: string, label?: string, secret: string }} entry
 */
export function toOtpAuthUri(entry) {
  const issuer = encodeURIComponent(entry.issuer || 'Account Vault');
  const label = encodeURIComponent(entry.label || 'Account');
  const secret = encodeURIComponent(entry.secret);
  return `otpauth://totp/${issuer}:${label}?secret=${secret}&issuer=${issuer}&algorithm=SHA1&digits=6&period=30`;
}
