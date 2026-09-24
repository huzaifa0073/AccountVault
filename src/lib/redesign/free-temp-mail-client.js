/** Browser-side state for the public /free-temp-mail inbox. */

export const FREE_TEMP_MAIL_KEY = 'loginscout.free-temp-mail.v1';

function defaultStorage() {
  try {
    return typeof localStorage === 'undefined' ? null : localStorage;
  } catch {
    return null;
  }
}

/** @returns {{ token: string, address: string } | null} */
export function readFreeTempMail(storage = defaultStorage()) {
  if (!storage) return null;
  try {
    const parsed = JSON.parse(storage.getItem(FREE_TEMP_MAIL_KEY) || 'null');
    if (!parsed || !/^[a-f0-9]{48}$/.test(String(parsed.token || ''))) return null;
    return { token: parsed.token, address: String(parsed.address || '') };
  } catch {
    return null;
  }
}

export function writeFreeTempMail({ token, address }, storage = defaultStorage()) {
  if (!storage || !token) return;
  try {
    storage.setItem(FREE_TEMP_MAIL_KEY, JSON.stringify({ token, address, at: Date.now() }));
  } catch {
    /* ignore */
  }
}

export function clearFreeTempMail(storage = defaultStorage()) {
  if (!storage) return;
  try {
    storage.removeItem(FREE_TEMP_MAIL_KEY);
  } catch {
    /* ignore */
  }
}

/** 754000 → "12:34" */
export function formatRemaining(ms) {
  const total = Math.max(0, Math.ceil(Number(ms || 0) / 1000));
  const minutes = Math.floor(total / 60);
  const seconds = String(total % 60).padStart(2, '0');
  return `${minutes}:${seconds}`;
}
