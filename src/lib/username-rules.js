/**
 * Vault username rules, shared by the sign-up form and /api/vault so both say
 * the same thing. Usernames are compared lowercased and trimmed.
 */
export const USERNAME_MIN_LENGTH = 3;
export const USERNAME_MAX_LENGTH = 64;

export const USERNAME_RULES_MESSAGE =
  'Usernames need 3–64 characters: letters, numbers, dots (.), dashes (-) or underscores (_), with no spaces.';

const USERNAME_PATTERN = /^[a-z0-9._-]{3,64}$/;
const EMAIL_KEY_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** @param {unknown} value */
export function normalizeVaultUsername(value) {
  return String(value ?? '').trim().toLowerCase();
}

/** True for a plain username or an email-style key (Google vaults). @param {unknown} value */
export function isValidVaultUsername(value) {
  const username = normalizeVaultUsername(value);
  return USERNAME_PATTERN.test(username) || EMAIL_KEY_PATTERN.test(username);
}

/**
 * A specific reason the username was refused, or '' when it is fine.
 * @param {unknown} value
 */
export function usernameProblem(value) {
  const username = normalizeVaultUsername(value);
  if (isValidVaultUsername(username)) return '';
  if (!username) return 'Choose a username for your vault.';
  if (/\s/.test(username)) return `Usernames can't contain spaces. ${USERNAME_RULES_MESSAGE}`;
  if (username.length < USERNAME_MIN_LENGTH) return `That username is too short. ${USERNAME_RULES_MESSAGE}`;
  if (username.length > USERNAME_MAX_LENGTH) return `That username is too long. ${USERNAME_RULES_MESSAGE}`;
  return `That username has characters we can't use. ${USERNAME_RULES_MESSAGE}`;
}
