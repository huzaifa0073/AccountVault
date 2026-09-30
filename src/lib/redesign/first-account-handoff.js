/**
 * Carry something a visitor made in a free tool (a password, a gamertag, a 2FA setup key,
 * a temp-mail address) through signup into their first vault card.
 *
 * The draft lives in sessionStorage for this tab only, expires after 30 minutes, and is
 * removed the moment the vault reads it. Nothing is sent to the server until the visitor
 * saves the card, at which point it is encrypted like any other vault entry.
 */

export const HANDOFF_KEY = 'loginscout.first-account.v1';
export const HANDOFF_MAX_AGE_MS = 30 * 60 * 1000;

const FIELDS = { platform: 80, username: 120, email: 254, password: 256, notes: 600, source: 40 };

/** @param {Record<string, unknown>} draft */
function clean(draft) {
  /** @type {Record<string, string>} */
  const out = {};
  for (const [field, max] of Object.entries(FIELDS)) {
    const value = typeof draft?.[field] === 'string' ? draft[field].trim().slice(0, max) : '';
    if (value) out[field] = value;
  }
  return out;
}

function defaultStorage() {
  try {
    return typeof sessionStorage === 'undefined' ? null : sessionStorage;
  } catch {
    return null;
  }
}

/**
 * Remember a first-account draft for the vault to pick up after signup.
 * @param {{ platform?: string, username?: string, email?: string, password?: string, notes?: string, source?: string }} draft
 * @param {Storage | null} [storage]
 * @param {number} [now]
 */
export function saveHandoff(draft, storage = defaultStorage(), now = Date.now()) {
  const fields = clean(draft);
  const { source, ...rest } = fields;
  if (!storage || !Object.keys(rest).length) return false;
  try {
    storage.setItem(HANDOFF_KEY, JSON.stringify({ ...fields, at: now }));
    return true;
  } catch {
    return false;
  }
}

/**
 * Read the draft once and forget it. Returns null when there is none or it is stale.
 * @param {Storage | null} [storage]
 * @param {number} [now]
 * @returns {{ platform?: string, username?: string, email?: string, password?: string, notes?: string, source?: string } | null}
 */
export function takeHandoff(storage = defaultStorage(), now = Date.now()) {
  if (!storage) return null;
  let raw = null;
  try {
    raw = storage.getItem(HANDOFF_KEY);
    storage.removeItem(HANDOFF_KEY);
  } catch {
    return null;
  }
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw);
    const at = Number(parsed?.at);
    if (!Number.isFinite(at) || now - at > HANDOFF_MAX_AGE_MS || at - now > 60_000) return null;
    const fields = clean(parsed);
    const { source, ...rest } = fields;
    return Object.keys(rest).length ? fields : null;
  } catch {
    return null;
  }
}

/** Form fields for the add-account panel. Drops the internal `source` tag. */
export function handoffFormFields(draft) {
  if (!draft) return null;
  const { source, ...fields } = draft;
  return fields;
}
