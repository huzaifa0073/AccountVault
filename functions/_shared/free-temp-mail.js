/**
 * Anonymous "free temp mail" teaser on the public /free-temp-mail page.
 *
 * Deliberately tight so it drives upgrades instead of replacing Premium:
 * one inbox per IP per day, a short lifetime, receive-only, and only the
 * first message is readable. Later messages come back locked (sender domain
 * only) and the page opens the Premium paywall.
 *
 * Free inboxes live in the normal temp_mailboxes table with a `free:<hash>`
 * owner, so the existing inbound mail pipeline delivers to them unchanged.
 */
import { splitStoredSender } from './mail-sender.js';
import { SCHEMA_KEYS, ensureSchema } from './schema-meta.js';

export const FREE_TEMP_MAIL_TTL_MS = 1000 * 60 * 15; // 15 minutes of receiving
/** Expired free inboxes stay adoptable (not receiving) for a day after expiry. */
export const FREE_TEMP_MAIL_ADOPT_GRACE_MS = 1000 * 60 * 60 * 24;
export const FREE_TEMP_MAIL_READABLE_MESSAGES = 1;
export const FREE_TEMP_MAIL_DEFAULT_DAILY_CAP = 300;
export const FREE_TEMP_MAIL_OWNER_PREFIX = 'free:';
export const FREE_TEMP_MAIL_TEXT_LIMIT = 4000;

export function isFreeMailboxOwner(userId) {
  return String(userId || '').startsWith(FREE_TEMP_MAIL_OWNER_PREFIX);
}

/** Site-wide daily cap on new free inboxes. Set FREE_TEMP_MAIL_DAILY_CAP=0 to pause. */
export function freeTempMailDailyCap(env) {
  const raw = Number.parseInt(String(env?.FREE_TEMP_MAIL_DAILY_CAP ?? ''), 10);
  return Number.isFinite(raw) && raw >= 0 ? raw : FREE_TEMP_MAIL_DEFAULT_DAILY_CAP;
}

export function utcDay(now = Date.now()) {
  return new Date(now).toISOString().slice(0, 10);
}

export async function sha256Hex(value) {
  const bytes = new TextEncoder().encode(String(value));
  const digest = await crypto.subtle.digest('SHA-256', bytes);
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

/** Opaque bearer token the browser keeps; only its hash is stored. */
export function createFreeToken() {
  const bytes = crypto.getRandomValues(new Uint8Array(24));
  return [...bytes].map((b) => b.toString(16).padStart(2, '0')).join('');
}

export function isValidFreeToken(token) {
  return /^[a-f0-9]{48}$/.test(String(token || ''));
}

export async function freeOwnerForToken(token) {
  return `${FREE_TEMP_MAIL_OWNER_PREFIX}${await sha256Hex(`free-temp-mail:${token}`)}`;
}

/** Random, non-guessable local part such as `scout-k3v9q2xa`. */
export function randomFreeLocalPart() {
  const alphabet = 'abcdefghjkmnpqrstuvwxyz23456789';
  const bytes = crypto.getRandomValues(new Uint8Array(8));
  return `scout-${[...bytes].map((b) => alphabet[b % alphabet.length]).join('')}`;
}

export function senderDomain(from) {
  const match = String(from || '').toLowerCase().match(/@([a-z0-9.-]+\.[a-z]{2,})/);
  return match ? match[1] : '';
}

/**
 * Oldest-first messages → the first N readable, the rest locked. Locked
 * messages never include subject, body, or code — only when and which domain.
 */
export function freeMessagesView(rows = [], readable = FREE_TEMP_MAIL_READABLE_MESSAGES) {
  const sorted = [...rows].sort((a, b) => String(a.received_at).localeCompare(String(b.received_at)));
  return sorted.map((row, index) => {
    if (index < readable) {
      const sender = splitStoredSender(row.from_addr);
      return {
        id: row.id,
        locked: false,
        from: sender.address,
        fromName: sender.name,
        subject: row.subject,
        text: String(row.body_text || '').slice(0, FREE_TEMP_MAIL_TEXT_LIMIT),
        code: row.code || null,
        receivedAt: row.received_at
      };
    }
    return {
      id: row.id,
      locked: true,
      fromDomain: senderDomain(row.from_addr),
      receivedAt: row.received_at
    };
  });
}

export function freeMailboxView(mailbox, rows = [], now = Date.now()) {
  const messages = freeMessagesView(rows);
  const expiresMs = Date.parse(mailbox.expires_at);
  return {
    address: mailbox.address,
    expiresAt: mailbox.expires_at,
    expired: !(expiresMs > now),
    messages,
    lockedCount: messages.filter((message) => message.locked).length
  };
}

export const FREE_TEMP_MAIL_SCHEMA_VERSION = 1;

export async function ensureFreeTempMailTables(env) {
  return ensureSchema(env, SCHEMA_KEYS.freeTempMail, FREE_TEMP_MAIL_SCHEMA_VERSION, async () => {
    await env.DB.batch([
      env.DB.prepare(`CREATE TABLE IF NOT EXISTS free_temp_mail_claims (
      ip_hash TEXT NOT NULL,
      day TEXT NOT NULL,
      address TEXT NOT NULL,
      created_at TEXT NOT NULL,
      PRIMARY KEY (ip_hash, day)
    )`),
      env.DB.prepare(`CREATE INDEX IF NOT EXISTS idx_free_temp_mail_claims_day ON free_temp_mail_claims(day)`)
    ]);
  });
}
