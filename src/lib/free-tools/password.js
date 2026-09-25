/**
 * Password and passphrase generation plus a pattern-aware strength estimate.
 * Pure functions: nothing here touches the network or storage.
 */
import { COMMON_PASSWORDS, COMMON_WORDS } from './common-passwords.js';
import { pick, randomInt } from './random.js';
import { PASSPHRASE_WORDS } from './wordlist.js';

export const CHARSETS = Object.freeze({
  lower: 'abcdefghijklmnopqrstuvwxyz',
  upper: 'ABCDEFGHIJKLMNOPQRSTUVWXYZ',
  digits: '0123456789',
  // Symbols most sign-up forms accept. Quotes, slashes, and brackets trip some.
  symbols: '!@#$%^&*-_=+?.'
});

const AMBIGUOUS = new Set('Il1O0o'.split(''));

export const PASSWORD_MIN_LENGTH = 4;
export const PASSWORD_MAX_LENGTH = 64;
export const PASSPHRASE_MIN_WORDS = 3;
export const PASSPHRASE_MAX_WORDS = 8;

/**
 * @typedef {{ length?: number, lower?: boolean, upper?: boolean, digits?: boolean, symbols?: boolean, avoidAmbiguous?: boolean }} PasswordOptions
 */

/** @param {PasswordOptions} options */
export function passwordSets(options = {}) {
  const { lower = true, upper = true, digits = true, symbols = true, avoidAmbiguous = false } = options;
  const chosen = [];
  if (lower) chosen.push(CHARSETS.lower);
  if (upper) chosen.push(CHARSETS.upper);
  if (digits) chosen.push(CHARSETS.digits);
  if (symbols) chosen.push(CHARSETS.symbols);
  const sets = chosen.map((set) => (avoidAmbiguous ? [...set].filter((ch) => !AMBIGUOUS.has(ch)).join('') : set));
  return sets.length ? sets : [CHARSETS.lower];
}

/** @param {number} value */
function clampLength(value) {
  const n = Math.round(Number(value) || 16);
  return Math.min(PASSWORD_MAX_LENGTH, Math.max(PASSWORD_MIN_LENGTH, n));
}

/**
 * Random password with at least one character from every chosen set.
 * Rejection sampling keeps every valid password equally likely.
 * @param {PasswordOptions} options
 */
export function generatePassword(options = {}) {
  const length = clampLength(options.length ?? 16);
  const sets = passwordSets(options);
  const pool = sets.join('');
  for (let attempt = 0; attempt < 10_000; attempt += 1) {
    let out = '';
    for (let i = 0; i < length; i += 1) out += pool[randomInt(pool.length)];
    if (sets.every((set) => [...out].some((ch) => set.includes(ch)))) return out;
  }
  throw new Error('Could not build a password with those settings.');
}

/** Bits of entropy for a generated password (the pool is public; only the picks are secret). */
export function passwordEntropy(options = {}) {
  const length = clampLength(options.length ?? 16);
  const pool = passwordSets(options).join('').length;
  return length * Math.log2(pool);
}

/**
 * @typedef {{ words?: number, separator?: string, capitalize?: boolean, number?: boolean }} PassphraseOptions
 */

/** @param {number} value */
function clampWords(value) {
  const n = Math.round(Number(value) || 5);
  return Math.min(PASSPHRASE_MAX_WORDS, Math.max(PASSPHRASE_MIN_WORDS, n));
}

/** @param {PassphraseOptions} options */
export function generatePassphrase(options = {}) {
  const count = clampWords(options.words ?? 5);
  const separator = options.separator ?? '-';
  const capitalize = options.capitalize ?? true;
  const words = Array.from({ length: count }, () => {
    const word = pick(PASSPHRASE_WORDS);
    return capitalize ? word[0].toUpperCase() + word.slice(1) : word;
  });
  if (options.number ?? true) {
    const slot = randomInt(words.length);
    words[slot] = `${words[slot]}${randomInt(100)}`;
  }
  return words.join(separator);
}

/** @param {PassphraseOptions} options */
export function passphraseEntropy(options = {}) {
  const count = clampWords(options.words ?? 5);
  let bits = count * Math.log2(PASSPHRASE_WORDS.length);
  if (options.number ?? true) bits += Math.log2(100) + Math.log2(count);
  return bits;
}

/* ------------------------------------------------------------------ */
/* Strength estimate                                                   */
/* ------------------------------------------------------------------ */

const LEET = /** @type {Record<string, string>} */ ({
  '0': 'o',
  '1': 'i',
  '3': 'e',
  '4': 'a',
  '5': 's',
  '7': 't',
  '8': 'b',
  '9': 'g',
  '@': 'a',
  $: 's',
  '!': 'i',
  '|': 'l',
  '+': 't'
});

const COMMON_RANK = new Map(COMMON_PASSWORDS.map((word, index) => [word, index + 1]));
const DICTIONARY = new Set([...COMMON_PASSWORDS, ...COMMON_WORDS, ...PASSPHRASE_WORDS].filter((w) => /^[a-z]{3,}$/.test(w)));
const COMMON_BITS = Math.log2(COMMON_PASSWORDS.length + COMMON_WORDS.length);
const DICTIONARY_BITS = Math.log2(DICTIONARY.size);
const MAX_WORD = 12;

/** Bits for a word-like chunk that is not in our dictionary (~40k-word attacker list). */
const WORDLIKE_BITS = Math.log2(40_000);
const RARE_BIGRAMS = /q(?!u)|jq|qj|qx|xq|zx|xz|vq|qv|jz|zj|fq|qf|wq|gq|pq|kq|jx|xj|vx|xv|bx|xb|cx|fx|xf|kx|xk|mx|xm|px|xp|qz|zq|vj|jv|wx/;

/** English-looking chunk: sane vowel mix and consonant clusters. @param {string} word */
function isWordLike(word) {
  if (!/^[a-z]{4,8}$/.test(word)) return false;
  const vowels = [...word].filter((ch) => 'aeiouy'.includes(ch)).length;
  const ratio = vowels / word.length;
  if (ratio < 0.25 || ratio > 0.65) return false;
  if (/[^aeiouy]{4,}/.test(word) || /[aeiou]{4,}/.test(word)) return false;
  return !RARE_BIGRAMS.test(word);
}

const KEYBOARD_ROWS = ['qwertyuiop', 'asdfghjkl', 'zxcvbnm', '1234567890', 'qazwsxedcrfvtgbyhnujmikolp', '1qaz2wsx3edc4rfv5tgb'];

/** @param {string} ch */
function charClass(ch) {
  if (/[a-z]/.test(ch)) return 'lower';
  if (/[A-Z]/.test(ch)) return 'upper';
  if (/[0-9]/.test(ch)) return 'digit';
  if (/[\x20-\x7e]/.test(ch)) return 'symbol';
  return 'other';
}

const CLASS_POOL = { lower: 26, upper: 26, digit: 10, symbol: 33, other: 100 };

/** @param {string} password */
export function bruteForcePool(password) {
  const classes = new Set([...password].map(charClass));
  let pool = 0;
  for (const cls of classes) pool += CLASS_POOL[/** @type {keyof typeof CLASS_POOL} */ (cls)];
  return Math.max(pool, 1);
}

/** @param {string} text */
function unleet(text) {
  let subs = 0;
  let out = '';
  for (const ch of text.toLowerCase()) {
    if (LEET[ch]) {
      out += LEET[ch];
      subs += 1;
    } else out += ch;
  }
  return { word: out, subs };
}

/** Bits for capitalization beyond all-lowercase. @param {string} text */
function caseBits(text) {
  const uppers = [...text].filter((ch) => /[A-Z]/.test(ch)).length;
  const letters = [...text].filter((ch) => /[A-Za-z]/.test(ch)).length;
  if (!uppers) return 0;
  if (uppers === letters) return 1;
  if (uppers === 1 && /^[A-Z]/.test(text)) return 1;
  // Choose which letters are capitalized.
  let combos = 0;
  let c = 1;
  for (let k = 0; k <= Math.min(uppers, letters - uppers); k += 1) {
    if (k > 0) c = (c * (letters - k + 1)) / k;
    combos += c;
  }
  return Math.log2(Math.max(combos, 2));
}

/** @param {string} text */
function isSequence(text) {
  if (text.length < 3) return false;
  const codes = [...text.toLowerCase()].map((ch) => ch.charCodeAt(0));
  const step = codes[1] - codes[0];
  if (Math.abs(step) !== 1) return false;
  return codes.every((code, i) => i === 0 || code - codes[i - 1] === step);
}

/** @param {string} text */
function isKeyboardRun(text) {
  if (text.length < 4) return false;
  const lower = text.toLowerCase();
  return KEYBOARD_ROWS.some((row) => row.includes(lower) || [...row].reverse().join('').includes(lower));
}

/**
 * @typedef {{ type: 'common' | 'word' | 'wordlike' | 'leet' | 'sequence' | 'keyboard' | 'repeat' | 'year' | 'random', token: string, bits: number }} Segment
 */

/**
 * Cheapest way to describe `password` as a chain of guessable pieces.
 * Returns bits of guesswork and the pieces used.
 * @param {string} password
 * @returns {{ bits: number, segments: Segment[] }}
 */
function cheapestPath(password) {
  const chars = [...password];
  const n = chars.length;
  const poolBits = Math.log2(bruteForcePool(password));
  /** @type {{ bits: number, from: number, segment: Segment | null }[]} */
  const best = Array.from({ length: n + 1 }, () => ({ bits: Infinity, from: -1, segment: null }));
  best[0] = { bits: 0, from: -1, segment: null };

  const firstSeen = new Map();
  chars.forEach((ch, i) => {
    if (!firstSeen.has(ch)) firstSeen.set(ch, i);
  });

  for (let i = 0; i < n; i += 1) {
    if (!Number.isFinite(best[i].bits)) continue;
    /** @param {number} j @param {Segment} segment */
    const relax = (j, segment) => {
      const bits = best[i].bits + segment.bits;
      if (bits < best[j].bits) best[j] = { bits, from: i, segment };
    };

    // One random character. A separator reused later in the password costs ~1 bit.
    const ch = chars[i];
    const reused = charClass(ch) === 'symbol' && firstSeen.get(ch) < i;
    relax(i + 1, { type: 'random', token: ch, bits: reused ? 1 : poolBits });

    for (let j = i + 3; j <= Math.min(n, i + 32); j += 1) {
      const token = chars.slice(i, j).join('');

      if (/^(.)\1+$/u.test(token)) {
        relax(j, { type: 'repeat', token, bits: Math.log2(CLASS_POOL[charClass(ch)]) + Math.log2(token.length) });
      }
      if (isSequence(token)) {
        relax(j, { type: 'sequence', token, bits: Math.log2(26) + 1 + Math.log2(token.length) });
      }
      if (isKeyboardRun(token)) {
        relax(j, { type: 'keyboard', token, bits: 5 + Math.log2(token.length) });
      }
      if (token.length === 4 && /^(19|20)\d\d$/.test(token) && Number(token) <= 2039) {
        relax(j, { type: 'year', token, bits: Math.log2(140) });
      }
      if (token.length <= MAX_WORD) {
        const { word, subs } = unleet(token);
        if (/^[a-z]+$/.test(word)) {
          const rank = COMMON_RANK.get(word);
          const extra = caseBits(token) + Math.min(subs, 3);
          if (rank) {
            relax(j, { type: subs ? 'leet' : 'common', token, bits: Math.log2(rank + 1) + extra });
          } else if (DICTIONARY.has(word)) {
            const base = COMMON_WORDS.includes(word) ? COMMON_BITS : DICTIONARY_BITS;
            relax(j, { type: subs ? 'leet' : 'word', token, bits: base + extra });
          } else if (!subs && isWordLike(word)) {
            relax(j, { type: 'wordlike', token, bits: WORDLIKE_BITS + extra });
          }
        }
      }
    }
  }

  /** @type {Segment[]} */
  const segments = [];
  for (let at = n; at > 0; at = best[at].from) {
    if (best[at].segment) segments.unshift(/** @type {Segment} */ (best[at].segment));
  }
  return { bits: best[n].bits, segments };
}

export const GUESS_RATES = Object.freeze([
  {
    id: 'online',
    label: 'Guessing at a login page',
    detail: 'About 10 guesses a second, before rate limits kick in.',
    perSecond: 10
  },
  {
    id: 'slow-hash',
    label: 'Leaked database, strong hashing',
    detail: 'About 100,000 guesses a second against bcrypt on a GPU rig.',
    perSecond: 1e5
  },
  {
    id: 'fast-hash',
    label: 'Leaked database, weak hashing',
    detail: 'About a trillion guesses a second against MD5 or SHA-1 on a multi-GPU rig.',
    perSecond: 1e12
  }
]);

export const STRENGTH_LABELS = ['Very weak', 'Weak', 'Fair', 'Strong', 'Very strong'];

/** @param {number} bits */
export function scoreFromBits(bits) {
  if (bits < 28) return 0;
  if (bits < 40) return 1;
  if (bits < 60) return 2;
  if (bits < 80) return 3;
  return 4;
}

/** Average seconds to find a secret with `bits` of entropy at `perSecond` guesses. */
export function secondsToCrack(bits, perSecond) {
  return 2 ** Math.max(bits - 1, 0) / perSecond;
}

const UNIVERSE_SECONDS = 4.35e17;

/** @param {number} seconds */
export function formatDuration(seconds) {
  if (!Number.isFinite(seconds) || seconds >= UNIVERSE_SECONDS) return 'Longer than the age of the universe';
  if (seconds < 1) return 'Instantly';
  const units = [
    ['year', 31_557_600],
    ['month', 2_629_800],
    ['day', 86_400],
    ['hour', 3_600],
    ['minute', 60],
    ['second', 1]
  ];
  for (const [name, size] of units) {
    const value = seconds / /** @type {number} */ (size);
    if (value >= 1) {
      if (name === 'year' && value >= 1000) return `${bigNumber(value)} years`;
      const rounded = Math.floor(value);
      return `${rounded} ${name}${rounded === 1 ? '' : 's'}`;
    }
  }
  return 'Instantly';
}

/** @param {number} value */
function bigNumber(value) {
  const steps = [
    [1e15, 'quadrillion'],
    [1e12, 'trillion'],
    [1e9, 'billion'],
    [1e6, 'million'],
    [1e3, 'thousand']
  ];
  for (const [size, word] of steps) {
    if (value >= /** @type {number} */ (size)) {
      const n = value / /** @type {number} */ (size);
      return `${n >= 100 ? Math.round(n) : Number(n.toPrecision(2))} ${word}`;
    }
  }
  return String(Math.round(value));
}

/**
 * @param {string} password
 */
export function estimateStrength(password) {
  const value = [...String(password || '')].slice(0, 128).join('');
  const length = [...value].length;
  if (!length) {
    return { bits: 0, score: 0, label: STRENGTH_LABELS[0], length: 0, segments: [], feedback: [], crackTimes: [] };
  }
  const bruteBits = length * Math.log2(bruteForcePool(value));
  const whole = COMMON_RANK.get(value.toLowerCase()) ?? COMMON_RANK.get(unleet(value).word);
  const path = cheapestPath(value);
  let bits = Math.min(path.bits, bruteBits);
  /** @type {Segment[]} */
  let segments = path.segments;
  if (whole) {
    const wholeBits = Math.log2(whole + 1) + caseBits(value);
    if (wholeBits < bits) {
      bits = wholeBits;
      segments = [{ type: 'common', token: value, bits: wholeBits }];
    }
  }
  const score = scoreFromBits(bits);
  return {
    bits,
    score,
    label: STRENGTH_LABELS[score],
    length,
    segments,
    feedback: feedbackFor(segments, length, score),
    crackTimes: GUESS_RATES.map((rate) => {
      const seconds = secondsToCrack(bits, rate.perSecond);
      return { ...rate, seconds, display: formatDuration(seconds) };
    })
  };
}

/**
 * @param {Segment[]} segments
 * @param {number} length
 * @param {number} score
 */
function feedbackFor(segments, length, score) {
  const tips = [];
  const types = new Set(segments.map((s) => s.type));
  const words = segments.filter((s) => s.type === 'word' || s.type === 'common' || s.type === 'leet');
  if (segments.length === 1 && types.has('common')) {
    tips.push('This is one of the most-used passwords. Attackers try it in the first few seconds.');
  } else if (words.length) {
    const list = words
      .slice(0, 3)
      .map((s) => `“${s.token}”`)
      .join(', ');
    tips.push(`Contains ${words.length === 1 ? 'a common word' : 'common words'} (${list}). Word lists and AI-trained guessers try real words and names first.`);
  }
  if (!words.length && segments.filter((s) => s.type === 'wordlike').length >= 2) {
    tips.push('Looks like it is built from real words. That works when the words are random and there are five or more.');
  }
  if (types.has('leet')) tips.push('Swapping letters for look-alike symbols (p@ssw0rd) does not slow modern guessers down.');
  if (types.has('year')) tips.push('Contains a year. Birth years and dates are some of the first things guessed.');
  if (types.has('sequence') || types.has('keyboard')) tips.push('Contains a sequence or keyboard pattern like abc, 1234, or qwerty.');
  if (types.has('repeat')) tips.push('Repeated characters add almost no strength.');
  if (length < 12) tips.push('Use at least 12 characters, or four or more random words.');
  if (score >= 3 && !tips.length) tips.push('No common patterns found. Keep it unique to one account.');
  if (score >= 3) tips.push('Save it in a password manager so you never have to reuse it.');
  return tips;
}

/* ------------------------------------------------------------------ */
/* Crack-time table                                                    */
/* ------------------------------------------------------------------ */

export const TABLE_CHARSETS = Object.freeze([
  { id: 'digits', label: 'Numbers only', pool: 10 },
  { id: 'lower', label: 'Lowercase letters', pool: 26 },
  { id: 'letters', label: 'Upper and lowercase', pool: 52 },
  { id: 'alnum', label: 'Letters and numbers', pool: 62 },
  { id: 'all', label: 'Letters, numbers, and symbols', pool: 95 }
]);

export const TABLE_LENGTHS = Object.freeze([6, 8, 10, 12, 14, 16, 18, 20]);

/**
 * Time to try every combination of a truly random password at `perSecond`.
 * Human-chosen passwords fall much faster; this is the best case for length.
 * @param {number} [perSecond]
 */
export function crackTimeTable(perSecond = 1e12) {
  return TABLE_LENGTHS.map((length) => ({
    length,
    cells: TABLE_CHARSETS.map((set) => formatDuration(set.pool ** length / perSecond))
  }));
}
