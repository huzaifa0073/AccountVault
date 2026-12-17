/**
 * API keys for admin (permanent) mailboxes. An admin creates a key in the admin panel and hands it
 * to another AI app or script, which uses the mail over plain HTTPS at /api/agent/mail.
 *   access 'read': read mail only.
 *   access 'full': also send, reply, delete, mark read/unread and manage the Sent folder.
 * A key covers one mailbox, or every permanent mailbox when made with address '*'. It never reaches
 * other admin actions (users, plans, numbers). Only a SHA-256 of the key is stored; it is shown once.
 */
import { ensureOnce } from './ensure-once.js';
import { ensureTempMailTables, normalizeRecipientAddress } from './temp-mail.js';

export const MAILBOX_KEY_PREFIX = 'lsmk_';
/** Requests per key per rolling hour window. A waiting read holds a request for up to 25 s. */
export const MAILBOX_KEY_HOURLY_LIMIT = 600;
export const MAILBOX_KEYS_PER_MAILBOX = 10;
export const ALL_MAILBOXES = '*';
export const MAILBOX_KEY_ACCESS = Object.freeze(['read', 'full']);
const HOUR_MS = 60 * 60 * 1000;
const NAME_MAX = 60;

function fail(message, status = 400, code = 'invalid_input') {
  const error = new Error(message);
  error.status = status;
  error.code = code;
  throw error;
}

export function base64Url(bytes) {
  let binary = '';
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

export async function sha256Hex(value) {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(String(value)));
  return [...new Uint8Array(digest)].map((byte) => byte.toString(16).padStart(2, '0')).join('');
}

export async function ensureMailboxKeyTables(env) {
  await ensureOnce(env, 'mailbox-api-keys:v1', async () => {
    await env.DB.prepare(
      `CREATE TABLE IF NOT EXISTS mailbox_api_keys (
        id TEXT PRIMARY KEY,
        key_hash TEXT NOT NULL UNIQUE,
        key_hint TEXT NOT NULL DEFAULT '',
        address TEXT NOT NULL,
        access TEXT NOT NULL DEFAULT 'read',
        name TEXT NOT NULL DEFAULT '',
        created_by TEXT NOT NULL DEFAULT '',
        created_at TEXT NOT NULL,
        last_used_at TEXT,
        revoked_at TEXT,
        window_start INTEGER NOT NULL DEFAULT 0,
        window_count INTEGER NOT NULL DEFAULT 0
      )`
    ).run();
    await env.DB.prepare('CREATE INDEX IF NOT EXISTS idx_mailbox_api_keys_address ON mailbox_api_keys(address)').run();
  });
}

function publicKey(row) {
  return {
    id: row.id,
    address: row.address,
    allMailboxes: row.address === ALL_MAILBOXES,
    access: row.access === 'full' ? 'full' : 'read',
    name: row.name || '',
    hint: row.key_hint || '',
    createdBy: row.created_by || '',
    createdAt: row.created_at,
    lastUsedAt: row.last_used_at || null
  };
}

async function requirePermanentMailbox(env, address) {
  const normalized = normalizeRecipientAddress(address);
  if (!normalized) fail('Choose a mailbox.');
  await ensureTempMailTables(env);
  const row = await env.DB.prepare('SELECT address FROM temp_mailboxes WHERE address = ? AND COALESCE(permanent, 0) = 1')
    .bind(normalized)
    .first();
  if (!row) fail('Mailbox not found.', 404, 'not_found');
  return normalized;
}

/** Active keys, newest first; one mailbox's when `address` is given. */
export async function listMailboxKeys(env, { address = '' } = {}) {
  await ensureMailboxKeyTables(env);
  const normalized = address ? normalizeRecipientAddress(address) : '';
  const filter = normalized ? ' AND address = ?' : '';
  const { results } = await env.DB.prepare(
    `SELECT id, address, access, name, key_hint, created_by, created_at, last_used_at
       FROM mailbox_api_keys
      WHERE revoked_at IS NULL${filter}
      ORDER BY created_at DESC
      LIMIT 200`
  )
    .bind(...(normalized ? [normalized] : []))
    .all();
  return (results || []).map(publicKey);
}

/** Creates a key for one permanent mailbox. The returned `key` is never stored or shown again. */
export async function createMailboxKey(env, admin, { address, name = '', access = 'read' } = {}) {
  await ensureMailboxKeyTables(env);
  if (!MAILBOX_KEY_ACCESS.includes(access)) fail('Choose read-only or full access.');
  const mailbox = address === ALL_MAILBOXES ? ALL_MAILBOXES : await requirePermanentMailbox(env, address);
  const label = String(name || '').trim().replace(/\s+/g, ' ').slice(0, NAME_MAX);
  const active = await env.DB.prepare('SELECT COUNT(*) AS count FROM mailbox_api_keys WHERE address = ? AND revoked_at IS NULL')
    .bind(mailbox)
    .first();
  if (Number(active?.count || 0) >= MAILBOX_KEYS_PER_MAILBOX) {
    fail(`This mailbox already has ${MAILBOX_KEYS_PER_MAILBOX} keys. Revoke one first.`, 409, 'limit');
  }

  const key = MAILBOX_KEY_PREFIX + base64Url(crypto.getRandomValues(new Uint8Array(30)));
  const row = {
    id: crypto.randomUUID(),
    key_hint: `${key.slice(0, MAILBOX_KEY_PREFIX.length + 4)}…${key.slice(-4)}`,
    address: mailbox,
    access,
    name: label,
    created_by: String(admin?.email || ''),
    created_at: new Date().toISOString(),
    last_used_at: null
  };
  await env.DB.prepare(
    `INSERT INTO mailbox_api_keys (id, key_hash, key_hint, address, access, name, created_by, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
  )
    .bind(row.id, await sha256Hex(key), row.key_hint, row.address, row.access, row.name, row.created_by, row.created_at)
    .run();
  return { key, apiKey: publicKey(row) };
}

export async function revokeMailboxKey(env, id) {
  await ensureMailboxKeyTables(env);
  const keyId = String(id || '').trim();
  if (!keyId) fail('Choose a key to revoke.');
  const result = await env.DB.prepare('UPDATE mailbox_api_keys SET revoked_at = ? WHERE id = ? AND revoked_at IS NULL')
    .bind(new Date().toISOString(), keyId)
    .run();
  if (!Number(result?.meta?.changes || 0)) fail('Key not found or already revoked.', 404, 'not_found');
  return { revoked: keyId };
}

/** The bearer key from `Authorization: Bearer …`, or `?key=` for tools that can only fetch a URL. */
export function mailboxKeyFromRequest(request, url = new URL(request.url)) {
  const header = request.headers.get('authorization') || '';
  const match = header.match(/^Bearer\s+(\S+)$/i);
  const raw = match ? match[1] : url.searchParams.get('key') || request.headers.get('x-api-key') || '';
  const key = String(raw).trim();
  return key.startsWith(MAILBOX_KEY_PREFIX) && key.length <= 120 ? key : '';
}

/**
 * Checks a key, counts the request against its hourly limit, and resolves which mailbox it acts on:
 * the key's own, or for an all-mailboxes key the `mailbox` the caller named.
 * @returns {Promise<{ id: string, address: string, access: 'read' | 'full', allMailboxes: boolean, name: string }>}
 */
export async function useMailboxKey(env, key, { now = Date.now(), mailbox = '' } = {}) {
  if (!key) fail('Send the mailbox API key as "Authorization: Bearer lsmk_…".', 401, 'unauthorized');
  await ensureMailboxKeyTables(env);
  const hash = await sha256Hex(key);
  const row = await env.DB.prepare(
    `UPDATE mailbox_api_keys
        SET last_used_at = ?,
            window_count = CASE WHEN window_start <= ? THEN 1 ELSE window_count + 1 END,
            window_start = CASE WHEN window_start <= ? THEN ? ELSE window_start END
      WHERE key_hash = ? AND revoked_at IS NULL
      RETURNING id, address, access, name, window_count, window_start`
  )
    .bind(new Date(now).toISOString(), now - HOUR_MS, now - HOUR_MS, now, hash)
    .first();
  if (!row) fail('This API key is not valid or was revoked.', 401, 'unauthorized');
  if (Number(row.window_count) > MAILBOX_KEY_HOURLY_LIMIT) {
    const retryAfter = Math.max(1, Math.ceil((Number(row.window_start) + HOUR_MS - now) / 1000));
    const error = new Error(`Too many requests. This key allows ${MAILBOX_KEY_HOURLY_LIMIT} an hour.`);
    error.status = 429;
    error.code = 'rate_limited';
    error.retryAfter = retryAfter;
    throw error;
  }
  const allMailboxes = row.address === ALL_MAILBOXES;
  const asked = mailbox ? normalizeRecipientAddress(mailbox) : '';
  if (mailbox && !asked) fail('mailbox must be an email address.');
  if (!allMailboxes && asked && asked !== row.address) fail(`This key only works for ${row.address}.`, 403, 'forbidden');
  const address = allMailboxes ? asked : row.address;
  const base = { id: row.id, access: row.access === 'full' ? 'full' : 'read', allMailboxes, name: row.name || '' };
  if (!address) return { ...base, address: '' };
  // The mailbox may have been deleted since the key was made.
  const exists = await env.DB.prepare('SELECT address FROM temp_mailboxes WHERE address = ? AND COALESCE(permanent, 0) = 1')
    .bind(address)
    .first();
  if (!exists) fail(allMailboxes ? 'Mailbox not found.' : 'The mailbox for this key no longer exists.', 404, 'not_found');
  return { ...base, address };
}

/** True while the key is still active; checked between polls of a waiting read. */
export async function mailboxKeyStillActive(env, id) {
  const row = await env.DB.prepare('SELECT 1 AS ok FROM mailbox_api_keys WHERE id = ? AND revoked_at IS NULL').bind(id).first();
  return Boolean(row);
}
