/** Unbiased randomness for the free tools. Everything runs in the browser. */

/** @returns {Crypto} */
function cryptoSource() {
  if (typeof globalThis.crypto?.getRandomValues !== 'function') {
    throw new Error('Secure random numbers are not available in this browser.');
  }
  return globalThis.crypto;
}

/**
 * Uniform integer in [0, max) using rejection sampling, so no value is favored.
 * @param {number} max
 */
export function randomInt(max) {
  if (!Number.isInteger(max) || max <= 0) throw new RangeError('max must be a positive integer');
  if (max === 1) return 0;
  const limit = Math.floor(0x100000000 / max) * max;
  const buffer = new Uint32Array(1);
  const source = cryptoSource();
  for (;;) {
    source.getRandomValues(buffer);
    if (buffer[0] < limit) return buffer[0] % max;
  }
}

/**
 * @template T
 * @param {ArrayLike<T>} items
 * @returns {T}
 */
export function pick(items) {
  return items[randomInt(items.length)];
}

/**
 * Fisher–Yates shuffle into a new array.
 * @template T
 * @param {T[]} items
 */
export function shuffle(items) {
  const out = [...items];
  for (let i = out.length - 1; i > 0; i -= 1) {
    const j = randomInt(i + 1);
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}
