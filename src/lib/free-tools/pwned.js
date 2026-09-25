/**
 * Have I Been Pwned "Pwned Passwords" range check (k-anonymity).
 * Only the first 5 hex characters of the SHA-1 hash leave the browser;
 * the match happens locally against the returned suffix list.
 */

const RANGE_URL = 'https://api.pwnedpasswords.com/range/';

/** @param {string} text */
export async function sha1Hex(text) {
  const digest = await globalThis.crypto.subtle.digest('SHA-1', new TextEncoder().encode(text));
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, '0')).join('').toUpperCase();
}

/**
 * @param {string} body  Response text: one "SUFFIX:COUNT" per line.
 * @param {string} suffix  35-character uppercase hash suffix.
 */
export function countFromRange(body, suffix) {
  for (const line of String(body || '').split(/\r?\n/)) {
    const [hashSuffix, count] = line.trim().split(':');
    if (hashSuffix?.toUpperCase() === suffix) return Number(count) || 0;
  }
  return 0;
}

/**
 * How many times this password appears in known breaches (0 = not found).
 * @param {string} password
 * @param {typeof fetch} [fetcher]
 */
export async function pwnedCount(password, fetcher = globalThis.fetch) {
  const hash = await sha1Hex(password);
  const prefix = hash.slice(0, 5);
  const response = await fetcher(`${RANGE_URL}${prefix}`, { headers: { 'Add-Padding': 'true' } });
  if (!response.ok) throw new Error(`Breach check failed (${response.status})`);
  return countFromRange(await response.text(), hash.slice(5));
}
