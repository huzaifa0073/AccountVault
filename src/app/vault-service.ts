import { LEGACY_STORAGE_KEY, PENDING_SYNC_KEY, RESTORE_PENDING_KEY, STORAGE_KEY } from './constants.js';

export async function vaultApi(action: string, payload: Record<string, any> = {}) {
  const response = await fetch('/api/vault', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    credentials: 'same-origin',
    body: JSON.stringify({ action, ...payload })
  });
  const raw = await response.text();
  let data: any = {};
  if (raw) {
    try {
      data = JSON.parse(raw);
    } catch {
      data = {};
    }
  }
  if (!response.ok) {
    const fallback =
      response.status === 404
        ? 'Cloud API is not available. Restart with npm run dev, or use the deployed site.'
        : 'Cloud sync failed.';
    const error: any = new Error(data.error || fallback);
    error.status = response.status;
    error.code = data.code;
    error.data = data;
    throw error;
  }
  return data;
}

export function readStoredVault() {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    return stored ? JSON.parse(stored) : null;
  } catch {
    return null;
  }
}

export function pendingCloudSync() {
  try {
    return JSON.parse(localStorage.getItem(PENDING_SYNC_KEY) ?? 'null');
  } catch {
    return null;
  }
}

export function hasPendingCloudSync(username: string) {
  const pending = pendingCloudSync();
  return Boolean(pending && pending.username === username);
}

export function markPendingCloudSync(encryptedVault: any, username: string) {
  if (!username || !encryptedVault) return;
  localStorage.setItem(
    PENDING_SYNC_KEY,
    JSON.stringify({
      username,
      updatedAt: encryptedVault.updatedAt ?? new Date().toISOString(),
      iv: encryptedVault.iv ?? ''
    })
  );
}

/**
 * Clears the pending marker. Given the copy that was just saved, only when that copy is the one
 * waiting: another tab may have written a newer copy since, and its marker must stay.
 */
export function clearPendingCloudSync(savedVault?: any) {
  if (savedVault?.iv) {
    const pending = pendingCloudSync();
    if (pending?.iv && pending.iv !== savedVault.iv) return;
  }
  localStorage.removeItem(PENDING_SYNC_KEY);
}

type RestoreMarker = { username: string; iv: string; ids: string[] | null; importedAt: number };

/**
 * An imported backup is a restore: until it reaches the cloud, it brings back logins deleted
 * after it was made and before it was imported. The marker names the backup by its iv, so it
 * only applies while that copy is the one waiting to sync. Once the backup is opened, it also
 * lists the restored logins.
 */
export function markRestorePending(username: string, iv: string) {
  if (username && iv) {
    localStorage.setItem(RESTORE_PENDING_KEY, JSON.stringify({ username, iv, ids: null, importedAt: Date.now() }));
  }
}

export function readRestorePending(username: string): RestoreMarker | null {
  try {
    const marker = JSON.parse(localStorage.getItem(RESTORE_PENDING_KEY) ?? 'null');
    return marker && typeof marker === 'object' && marker.username === username ? marker : null;
  } catch {
    return null;
  }
}

export function saveRestorePending(marker: RestoreMarker) {
  localStorage.setItem(RESTORE_PENDING_KEY, JSON.stringify(marker));
}

export function clearRestorePending() {
  localStorage.removeItem(RESTORE_PENDING_KEY);
}

export function getLegacyAccounts(normalizeAccount: (account: any) => any) {
  try {
    const stored = localStorage.getItem(LEGACY_STORAGE_KEY);
    return stored ? JSON.parse(stored).map(normalizeAccount) : null;
  } catch {
    return null;
  }
}
