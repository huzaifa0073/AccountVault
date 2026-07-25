import { STORAGE_KEY } from './constants.js';
import { base64ToBytes, encryptVault, decryptVault } from './crypto.js';
import { mergeVaultPayloads } from './accounts.js';

export function encryptedBackupFilename(date = new Date()) {
  return `account-vault-backup-${date.toISOString().slice(0, 10)}.json`;
}

/** Returns the raw encrypted vault JSON string from local storage, or null. */
export function readEncryptedBackupText() {
  return localStorage.getItem(STORAGE_KEY);
}

/**
 * Parse and validate an encrypted backup file body.
 * @returns {{ ok: true, vault: object } | { ok: false, error: string }}
 */
export function parseEncryptedBackupText(text) {
  try {
    const parsed = JSON.parse(text);
    if (!parsed?.ciphertext || !parsed?.iv || !parsed?.salt) {
      return {
        ok: false,
        error: 'That backup file does not look like an Account Vault backup.'
      };
    }
    return { ok: true, vault: parsed };
  } catch {
    return { ok: false, error: 'Could not import that backup file.' };
  }
}

/**
 * Decrypt local + cloud vaults, merge payloads, and re-encrypt with the latest key/salt.
 * Pure relative to App UI state — callers apply storage/sync side effects.
 */
export async function mergeConflictingVaults({
  localEncryptedVault,
  latestVault,
  localKey,
  latestKey,
  scheme
}) {
  const localPayload = await decryptVault(localEncryptedVault, localKey);
  const latestPayload = await decryptVault(latestVault, latestKey);
  const mergedPayload = mergeVaultPayloads(latestPayload, localPayload);
  const mergedEncrypted = await encryptVault(
    mergedPayload,
    latestKey,
    base64ToBytes(latestVault.salt),
    scheme
  );
  return { mergedPayload, mergedEncrypted };
}
