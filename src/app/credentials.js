const LOWER = 'abcdefghijkmnopqrstuvwxyz';
const UPPER = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
const DIGITS = '23456789';
const SYMBOLS = '!@#$%^&*_-+=?';
const ALL = `${LOWER}${UPPER}${DIGITS}${SYMBOLS}`;

function randomInt(max) {
  const values = new Uint32Array(1);
  crypto.getRandomValues(values);
  return values[0] % max;
}

function pick(charset) {
  return charset[randomInt(charset.length)];
}

function shuffle(chars) {
  const next = [...chars];
  for (let index = next.length - 1; index > 0; index -= 1) {
    const swapIndex = randomInt(index + 1);
    [next[index], next[swapIndex]] = [next[swapIndex], next[index]];
  }
  return next;
}

/** Strong random password with mixed case, digits, and symbols. */
export function generateStrongPassword(length = 20) {
  const size = Math.max(12, Math.min(64, Number(length) || 20));
  const required = [pick(LOWER), pick(UPPER), pick(DIGITS), pick(SYMBOLS)];
  const rest = Array.from({ length: size - required.length }, () => pick(ALL));
  return shuffle([...required, ...rest]).join('');
}

/** Local-part derived from the vault username / Google identity. */
export function vaultEmailLocalPart(vaultIdentity = '') {
  const raw = String(
    typeof vaultIdentity === 'string' || typeof vaultIdentity === 'number'
      ? vaultIdentity
      : vaultIdentity?.email || vaultIdentity?.username || vaultIdentity?.name || ''
  )
    .trim()
    .toLowerCase();
  if (!raw || raw === '[object object]') return 'account';
  const beforeAt = raw.includes('@') ? raw.split('@')[0] : raw;
  const cleaned = beforeAt
    .replace(/[^a-z0-9._+-]+/g, '')
    .replace(/[._+-]{2,}/g, '.')
    .replace(/^[._+-]+|[._+-]+$/g, '');
  return cleaned || 'account';
}

/**
 * Suggest a login email from the Account Vault username.
 * Uses Gmail plus-addressing so each generate stays unique.
 */
export function generateVaultEmail(vaultIdentity = '', { domain = 'gmail.com' } = {}) {
  const local = vaultEmailLocalPart(vaultIdentity);
  const tag = Array.from({ length: 4 }, () => pick(LOWER + DIGITS)).join('');
  return `${local}+${tag}@${domain}`;
}
