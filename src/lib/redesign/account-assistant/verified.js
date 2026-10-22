/**
 * Persist confirmation on the vault card through the existing client update path.
 */

export const VERIFIED_NOTE_PREFIX = 'Verified at ';

export function formatVerifiedAt(value = new Date()) {
  const date = value instanceof Date ? value : new Date(value);
  if (!Number.isFinite(date.getTime())) return String(value || '');
  return date.toISOString();
}

export function formatVerifiedNote({ at, code = '', channel = 'email' } = {}) {
  const when = formatVerifiedAt(at || new Date());
  const source = channel === 'sms' ? 'SMS' : 'Email';
  const codePart = code ? ` ${source} confirmation code ${code}.` : ` ${source} confirmation recorded.`;
  return `${VERIFIED_NOTE_PREFIX}${when}.${codePart}`;
}

export function appendVerifiedNote(notes, payload = {}) {
  const line = formatVerifiedNote(payload);
  const existing = String(notes || '').trim();
  const stripped = existing.replace(/^Verified at .+$/gm, '').trim();
  return stripped ? `${stripped}\n${line}` : line;
}

export function verifiedAtFromNotes(notes) {
  const match = String(notes || '').match(/Verified at ([^.\n]+)\./);
  return match?.[1] || '';
}

export function accountVerifiedAt(account = {}) {
  if (account.verifiedAt) return String(account.verifiedAt);
  return verifiedAtFromNotes(account.notes);
}

export function isAccountVerified(account = {}) {
  return Boolean(accountVerifiedAt(account));
}

function readVaultAccounts(vault) {
  if (vault?.state && typeof vault.state.subscribe === 'function') {
    let snap = {};
    const unsub = vault.state.subscribe((value) => {
      snap = value || {};
    });
    unsub();
    return Array.isArray(snap.accounts) ? snap.accounts : [];
  }
  if (Array.isArray(vault?.accounts)) return vault.accounts;
  return [];
}

/**
 * Encryption stays on device: this only calls vault.updateAccount.
 * @param {{ updateAccount: (id: string, key: string, value: any) => void, state?: { subscribe: Function } }} vault
 */
export function markVaultEntryVerified(vault, accountId, payload = {}) {
  if (!vault?.updateAccount || typeof vault.updateAccount !== 'function') {
    throw new Error('Vault update path is not available.');
  }
  const id = String(accountId || '');
  if (!id) throw new Error('Missing account id.');
  const at = formatVerifiedAt(payload.at || new Date());
  const account = readVaultAccounts(vault).find((item) => item.id === id) || {};
  const notes = appendVerifiedNote(account.notes || '', { ...payload, at });
  vault.updateAccount(id, 'notes', notes);
  vault.updateAccount(id, 'verifiedAt', at);
  return { notes, verifiedAt: at };
}
