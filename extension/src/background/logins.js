/**
 * Turns a submitted sign-in or sign-up form into a vault change. Pure functions
 * over a decrypted vault payload, so they can be tested without a browser.
 */
import { normalizeAccount, normalizeDeleted } from '../../../src/app/accounts.js';
import { EMAIL_PATTERN } from '../../../src/app/constants.js';
import { matchAccounts, platformForUrl, sameLogin } from './match.js';

/** Sort what was typed into the account's username and login email. */
export function identityFromCapture({ username = '', email = '' } = {}) {
  const user = String(username || '').trim();
  const mail = String(email || '').trim();
  if (mail) return { username: user.toLowerCase() === mail.toLowerCase() ? '' : user, loginEmail: mail };
  if (EMAIL_PATTERN.test(user)) return { username: '', loginEmail: user };
  return { username: user, loginEmail: '' };
}

/** A vault account for a login typed on `pageUrl`, shaped exactly like the web app saves one. */
export function newLoginAccount({ pageUrl, username = '', loginEmail = '', password = '', now, id }) {
  const platform = platformForUrl(pageUrl);
  return normalizeAccount({
    id: id || crypto.randomUUID(),
    gameName: platform.name,
    category: platform.category,
    username,
    loginEmail,
    email: loginEmail,
    password,
    websiteUrl: platform.websiteUrl,
    status: 'Active',
    updatedAt: now || new Date().toISOString()
  });
}

function pick(account, fields) {
  return Object.fromEntries(fields.map((field) => [field, account[field]]));
}

/**
 * Applies a captured login to `draft` (a decrypted vault payload) in place.
 *
 * - same login, same password → nothing to do
 * - same login, new password → password updated
 * - unknown login → new account
 * - a login LoginScout generated in this tab → that entry follows what was finally submitted ('completed')
 *
 * @returns {{ changed: boolean, status: 'saved'|'updated'|'completed'|'exists'|'ignored', account?: object, undo?: object }}
 */
export function applyCapture(draft, capture, { now = new Date().toISOString() } = {}) {
  const password = String(capture?.password || '');
  if (!password) return { changed: false, status: 'ignored' };
  const { username, loginEmail } = identityFromCapture(capture);

  if (capture.generatedId) {
    const generated = draft.accounts.find((account) => account.id === capture.generatedId);
    // Only the sign-up itself (or that same password) belongs to the generated login; a later
    // sign-in to some other account on the site is its own login.
    if (generated && (capture.kind === 'signup' || generated.password === password)) {
      const next = {
        username: username || generated.username,
        loginEmail: loginEmail || generated.loginEmail,
        email: loginEmail || generated.email,
        password
      };
      const fields = Object.keys(next);
      if (fields.every((field) => (generated[field] || '') === next[field])) {
        return { changed: false, status: 'exists', account: generated };
      }
      Object.assign(generated, next, { updatedAt: now });
      return { changed: true, status: 'completed', account: generated };
    }
  }

  const matches = matchAccounts(draft.accounts, capture.url);
  const identifiers = [loginEmail, username].filter(Boolean);

  if (!identifiers.length) {
    // A password with no username (re-auth prompts, change-password pages): only
    // safe to act on when there is exactly one login for this site.
    if (matches.length !== 1) return { changed: false, status: 'ignored' };
    const only = matches[0];
    if (only.password === password) return { changed: false, status: 'exists', account: only };
    if (capture.kind !== 'change') return { changed: false, status: 'ignored' };
    const before = pick(only, ['password', 'updatedAt']);
    Object.assign(only, { password, updatedAt: now });
    return { changed: true, status: 'updated', account: only, undo: { type: 'restore', id: only.id, fields: before } };
  }

  const existing = matches.find((account) => identifiers.some((value) => sameLogin(account, value)));
  if (existing) {
    if (existing.password === password) return { changed: false, status: 'exists', account: existing };
    const before = pick(existing, ['password', 'username', 'loginEmail', 'email', 'updatedAt']);
    Object.assign(existing, { password, updatedAt: now });
    // Fill in a missing half of the login without overwriting what is on file.
    if (!existing.username && username) existing.username = username;
    if (!existing.loginEmail && loginEmail) {
      existing.loginEmail = loginEmail;
      if (!existing.email) existing.email = loginEmail;
    }
    return { changed: true, status: 'updated', account: existing, undo: { type: 'restore', id: existing.id, fields: before } };
  }

  const account = newLoginAccount({ pageUrl: capture.url, username, loginEmail, password, now });
  draft.accounts.push(account);
  return { changed: true, status: 'saved', account, undo: { type: 'remove', id: account.id } };
}

/** Reverses an `applyCapture` change. Returns false when the account is already gone. */
export function applyUndo(draft, undo, { now = new Date().toISOString() } = {}) {
  const index = draft.accounts.findIndex((account) => account.id === undo?.id);
  if (index < 0) return false;
  if (undo.type === 'remove') {
    draft.accounts.splice(index, 1);
    // Record the delete, so an app tab that already shows this login doesn't merge it back.
    draft.deleted = normalizeDeleted([...(draft.deleted ?? []), { id: undo.id, at: now }]);
    return true;
  }
  if (undo.type === 'restore') {
    // The undo is a new edit, so it wins over copies that still hold the captured password.
    Object.assign(draft.accounts[index], undo.fields, { updatedAt: now });
    return true;
  }
  return false;
}
