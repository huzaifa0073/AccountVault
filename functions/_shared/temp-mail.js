import { ensureOnce } from './ensure-once.js';
import { FREE_TEMP_MAIL_ADOPT_GRACE_MS } from './free-temp-mail.js';
import { cleanSenderName, splitStoredSender } from './mail-sender.js';
import { SCHEMA_KEYS, ensureSchema } from './schema-meta.js';

export const TEMP_MAIL_TTL_MS = 1000 * 60 * 60 * 24; // 24h default
export const TEMP_MAIL_KEEP_TTL_MS = 1000 * 60 * 60 * 24 * 90; // 90d for kept/account inboxes
export const DEFAULT_TEMP_MAIL_DOMAIN = 'loginscout.com';
export const DEFAULT_BRANDED_MAIL_DOMAIN = 'loginscout.com';
/** Inboxes minted before the branded default. Always accepted for ingest. */
export const LEGACY_TEMP_MAIL_DOMAIN = 'privatesolution.org';

export function tempMailDomain(env) {
  return String(env.TEMP_MAIL_DOMAIN || DEFAULT_TEMP_MAIL_DOMAIN)
    .trim()
    .toLowerCase()
    .replace(/^@/, '');
}

export function brandedMailDomain(env) {
  return (
    String(env.PERMANENT_MAIL_DOMAIN || env.BRANDED_MAIL_DOMAIN || DEFAULT_BRANDED_MAIL_DOMAIN)
      .trim()
      .toLowerCase()
      .replace(/^@/, '') || DEFAULT_BRANDED_MAIL_DOMAIN
  );
}

/** Disposable + branded receive domains, plus legacy minted inboxes. */
export function tempMailDomains(env) {
  const configured = String(env.TEMP_MAIL_DOMAINS || '')
    .split(',')
    .map((entry) => entry.trim().toLowerCase().replace(/^@/, ''))
    .filter(Boolean);
  return [
    ...new Set(
      [...configured, tempMailDomain(env), brandedMailDomain(env), LEGACY_TEMP_MAIL_DOMAIN].filter(Boolean)
    )
  ];
}

export const TEMP_MAIL_PREVIEW_LIMIT = 20;
export const TEMP_MAIL_INBOX_LIMIT = 50;
export const TEMP_MAIL_UNREAD_CAP = 99;

/**
 * Cheap poll cursor for owned-inbox reads. Accepts ISO timestamps or epoch ms.
 * Invalid values are ignored so callers cannot widen the query.
 */
export function parseMailSince(value) {
  const raw = String(value || '').trim();
  if (!raw) return '';
  if (/^\d{10,13}$/.test(raw)) {
    const ms = raw.length <= 10 ? Number(raw) * 1000 : Number(raw);
    const date = new Date(ms);
    return Number.isFinite(date.getTime()) ? date.toISOString() : '';
  }
  if (!/^\d{4}-\d{2}-\d{2}T/.test(raw)) return '';
  const date = new Date(raw);
  if (!Number.isFinite(date.getTime())) return '';
  return date.toISOString();
}
export const TEMP_MAIL_SCHEMA_VERSION = 3;
const PURGE_TTL_MS = 10 * 60 * 1000;

export async function ensureTempMailTables(env) {
  if (!env.DB) throw new Error('D1 database binding DB is not configured.');
  return ensureSchema(env, SCHEMA_KEYS.tempMail, TEMP_MAIL_SCHEMA_VERSION, () => createTempMailTables(env));
}

async function createTempMailTables(env) {
  await env.DB.batch([
    env.DB.prepare(`CREATE TABLE IF NOT EXISTS temp_mailboxes (
      address TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      local_part TEXT NOT NULL,
      created_at TEXT NOT NULL,
      expires_at TEXT NOT NULL,
      is_active INTEGER NOT NULL DEFAULT 0,
      kept INTEGER NOT NULL DEFAULT 0,
      label TEXT NOT NULL DEFAULT ''
    )`),
    env.DB.prepare(
      `CREATE INDEX IF NOT EXISTS idx_temp_mailboxes_user ON temp_mailboxes(user_id)`
    ),
    env.DB.prepare(
      `CREATE INDEX IF NOT EXISTS idx_temp_mailboxes_expires ON temp_mailboxes(expires_at)`
    ),
    env.DB.prepare(
      `CREATE INDEX IF NOT EXISTS idx_temp_mailboxes_user_active ON temp_mailboxes(user_id, is_active)`
    ),
    env.DB.prepare(`CREATE TABLE IF NOT EXISTS temp_mail_messages (
      id TEXT PRIMARY KEY,
      address TEXT NOT NULL,
      user_id TEXT NOT NULL,
      from_addr TEXT NOT NULL,
      subject TEXT NOT NULL,
      body_text TEXT NOT NULL,
      code TEXT,
      received_at TEXT NOT NULL
    )`),
    env.DB.prepare(
      `CREATE INDEX IF NOT EXISTS idx_temp_mail_messages_address ON temp_mail_messages(address, received_at DESC)`
    ),
    env.DB.prepare(
      `CREATE INDEX IF NOT EXISTS idx_temp_mail_messages_user ON temp_mail_messages(user_id, received_at DESC)`
    ),
    env.DB.prepare(
      `CREATE INDEX IF NOT EXISTS idx_temp_mail_messages_address_preview
       ON temp_mail_messages(address, received_at DESC, subject, code)`
    ),
    env.DB.prepare(`CREATE TABLE IF NOT EXISTS temp_mail_sequences (
      name TEXT PRIMARY KEY,
      next_value INTEGER NOT NULL
    )`)
  ]);

  // Backward-compatible column adds for older D1 rows.
  for (const statement of [
    'ALTER TABLE temp_mailboxes ADD COLUMN is_active INTEGER NOT NULL DEFAULT 0',
    'ALTER TABLE temp_mailboxes ADD COLUMN kept INTEGER NOT NULL DEFAULT 0',
    'ALTER TABLE temp_mailboxes ADD COLUMN label TEXT NOT NULL DEFAULT \'\'',
    'ALTER TABLE temp_mailboxes ADD COLUMN permanent INTEGER NOT NULL DEFAULT 0',
    'ALTER TABLE temp_mailboxes ADD COLUMN pinned INTEGER NOT NULL DEFAULT 0',
    'ALTER TABLE temp_mail_messages ADD COLUMN body_html TEXT NOT NULL DEFAULT \'\'',
    'ALTER TABLE temp_mail_messages ADD COLUMN read_at TEXT',
    'ALTER TABLE temp_mail_messages ADD COLUMN attachments_json TEXT NOT NULL DEFAULT \'\''
  ]) {
    try {
      await env.DB.prepare(statement).run();
    } catch {
      // Column already exists.
    }
  }

  // Existing mail stays read. New rows leave read_at empty until opened.
  try {
    const marker = await env.DB.prepare(
      `SELECT value FROM temp_mail_meta WHERE key = 'read_backfill'`
    ).first();
    if (!marker) {
      await env.DB.prepare(
        `CREATE TABLE IF NOT EXISTS temp_mail_meta (key TEXT PRIMARY KEY, value TEXT NOT NULL)`
      ).run();
      await env.DB.prepare(
        `UPDATE temp_mail_messages SET read_at = received_at WHERE read_at IS NULL OR read_at = ''`
      ).run();
      await env.DB.prepare(
        `INSERT INTO temp_mail_meta (key, value) VALUES ('read_backfill', '1')`
      ).run();
    }
  } catch {
    // Meta table may not exist on the first statement; create and retry once.
    try {
      await env.DB.prepare(
        `CREATE TABLE IF NOT EXISTS temp_mail_meta (key TEXT PRIMARY KEY, value TEXT NOT NULL)`
      ).run();
      const marker = await env.DB.prepare(
        `SELECT value FROM temp_mail_meta WHERE key = 'read_backfill'`
      ).first();
      if (!marker) {
        await env.DB.prepare(
          `UPDATE temp_mail_messages SET read_at = received_at WHERE read_at IS NULL OR read_at = ''`
        ).run();
        await env.DB.prepare(
          `INSERT INTO temp_mail_meta (key, value) VALUES ('read_backfill', '1')`
        ).run();
      }
    } catch {
      // Non-fatal: unread badges still work for newly inserted mail.
    }
  }

  for (const statement of [
    `CREATE INDEX IF NOT EXISTS idx_temp_mailboxes_permanent ON temp_mailboxes(permanent, local_part)`,
    `CREATE INDEX IF NOT EXISTS idx_temp_mail_messages_user_unread
     ON temp_mail_messages(user_id, address, received_at DESC)
     WHERE read_at IS NULL OR read_at = ''`,
    `CREATE INDEX IF NOT EXISTS idx_temp_mail_messages_address_unread
     ON temp_mail_messages(address, received_at DESC)
     WHERE read_at IS NULL OR read_at = ''`
  ]) {
    try {
      await env.DB.prepare(statement).run();
    } catch {
      // Partial indexes need read_at; ignore on older local fixtures.
    }
  }
}

export async function latestMessagesForAddresses(env, addresses, { limit = TEMP_MAIL_PREVIEW_LIMIT, userId = '' } = {}) {
  const unique = [
    ...new Set(
      (addresses || [])
        .map((address) => String(address || '').trim().toLowerCase())
        .filter(Boolean)
    )
  ];
  const out = new Map();
  if (!unique.length) return out;

  await Promise.all(
    unique.map(async (address) => {
      const sql = userId
        ? `SELECT address, subject, received_at, code, read_at
           FROM temp_mail_messages
           WHERE address = ? AND user_id = ?
           ORDER BY received_at DESC
           LIMIT ?`
        : `SELECT address, subject, received_at, code, read_at
           FROM temp_mail_messages
           WHERE address = ?
           ORDER BY received_at DESC
           LIMIT ?`;
      const bound = userId
        ? env.DB.prepare(sql).bind(address, userId, limit)
        : env.DB.prepare(sql).bind(address, limit);
      const { results } = await bound.all();
      out.set(address, results || []);
    })
  );
  return out;
}

export function summarizeMessagePreview(messages = [], { cap = TEMP_MAIL_PREVIEW_LIMIT } = {}) {
  const list = Array.isArray(messages) ? messages : [];
  const latest = list[0] || null;
  const latestWithCode = list.find((message) => message.code);
  return {
    messageCount: list.length,
    messageCountCapped: list.length >= cap,
    unreadCount: list.filter((message) => !message.read_at).length,
    latestSubject: latest?.subject || null,
    latestReceivedAt: latest?.received_at || null,
    latestCode: latestWithCode?.code || null
  };
}

export async function purgeExpiredTempMail(env) {
  return ensureOnce(env, 'purge-expired-temp-mail', () => runExpiredTempMailPurge(env), { ttlMs: PURGE_TTL_MS });
}

async function runExpiredTempMailPurge(env) {
  const now = new Date().toISOString();
  // Free /free-temp-mail inboxes stop receiving at expiry but stay adoptable for a grace period.
  const freeCutoff = new Date(Date.now() - FREE_TEMP_MAIL_ADOPT_GRACE_MS).toISOString();
  // Never purge kept/permanent mailboxes; only expire disposable ones.
  const expired = `expires_at < ? AND COALESCE(kept, 0) = 0 AND COALESCE(permanent, 0) = 0
       AND (user_id NOT LIKE 'free:%' OR expires_at < ?)`;
  await env.DB.prepare(
    `DELETE FROM temp_mail_messages
     WHERE address IN (SELECT address FROM temp_mailboxes WHERE ${expired})`
  )
    .bind(now, freeCutoff)
    .run();
  await env.DB.prepare(`DELETE FROM temp_mailboxes WHERE ${expired}`)
    .bind(now, freeCutoff)
    .run();
}

export function uniqueConstraintFailed(error) {
  return /UNIQUE constraint failed/i.test(String(error?.message || error || ''));
}

export const TEMP_MAIL_FALLBACK_PREFIX = 'user';

export function normalizeTempMailPrefix(value) {
  const cleaned = String(value || '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z]/g, '')
    .slice(0, 8);
  return cleaned || TEMP_MAIL_FALLBACK_PREFIX;
}

export function initialsFromName(value) {
  const words = String(value || '')
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^A-Za-z\s_-]+/g, ' ')
    .trim()
    .split(/[\s_-]+/)
    .map((word) => word.replace(/[^A-Za-z]/g, ''))
    .filter((word) => word.length > 0);
  if (words.length >= 2) {
    return `${words[0][0]}${words[words.length - 1][0]}`.toLowerCase();
  }
  if (words.length === 1 && words[0].length >= 2) return words[0].slice(0, 2).toLowerCase();
  if (words.length === 1) return words[0].toLowerCase();
  return '';
}

export function tempMailPrefixFromIdentity({ name = '', email = '', userId = '' } = {}) {
  const named = initialsFromName(name);
  if (named.length >= 2) return named;
  const account = initialsFromName(
    String(email || userId || '')
      .split('@')[0]
      .replace(/[0-9]+/g, ' ')
  );
  if (named && account && account !== named) return normalizeTempMailPrefix(`${named}${account[0]}`);
  if (account.length >= 2) return account;
  return TEMP_MAIL_FALLBACK_PREFIX;
}

export function formatInitialsLocalPart(prefix, value) {
  const n = Math.max(1, Math.floor(Number(value) || 1));
  return `${normalizeTempMailPrefix(prefix)}-${n}`;
}

export function parseInitialsSequence(value, prefix) {
  const local = String(value || '')
    .trim()
    .toLowerCase()
    .split('@')[0];
  const expected = normalizeTempMailPrefix(prefix);
  const match = local.match(/^([a-z]+)-(\d+)$/);
  if (!match || match[1] !== expected) return 0;
  const n = Number(match[2]);
  return Number.isFinite(n) && n > 0 ? n : 0;
}

export function maxInitialsSequenceFromRows(rows = [], prefix) {
  let max = 0;
  for (const row of rows || []) {
    const local = String(row?.local_part || '').trim() || String(row?.address || '').split('@')[0];
    max = Math.max(max, parseInitialsSequence(local, prefix));
  }
  return max;
}

export function nextUnusedInitialsNumber({
  prefix,
  maxExisting = 0,
  sequenceNext = 1,
  takenLocals = []
} = {}) {
  const taken = new Set(
    [...takenLocals]
      .map((value) => String(value || '').trim().toLowerCase().split('@')[0])
      .filter(Boolean)
  );
  let n = Math.max(1, Math.floor(Number(maxExisting) || 0) + 1, Math.floor(Number(sequenceNext) || 1));
  while (taken.has(formatInitialsLocalPart(prefix, n))) n += 1;
  return n;
}

function initialsSequenceName(prefix, userId) {
  const owner = String(userId || '').trim().toLowerCase() || 'anon';
  return `initials:${normalizeTempMailPrefix(prefix)}:${owner}`;
}

async function existingPrefixMailboxRows(env, prefix, domain, userId = '') {
  const localLike = `${normalizeTempMailPrefix(prefix)}-%`;
  const addressLike = `${localLike}@${domain}`;
  if (userId) {
    const { results } = await env.DB.prepare(
      `SELECT local_part, address FROM temp_mailboxes
       WHERE user_id = ? AND (lower(local_part) LIKE ? OR lower(address) LIKE ?)`
    )
      .bind(userId, localLike, addressLike)
      .all()
      .catch(() => ({ results: [] }));
    return results || [];
  }
  const { results } = await env.DB.prepare(
    `SELECT local_part, address FROM temp_mailboxes
     WHERE lower(local_part) LIKE ? OR lower(address) LIKE ?`
  )
    .bind(localLike, addressLike)
    .all()
    .catch(() => ({ results: [] }));
  return results || [];
}

export async function allocateTempAddress(env, identity = {}) {
  const domain = tempMailDomain(env);
  const userId = String(identity.userId || identity.email || '').trim().toLowerCase();
  const prefix = tempMailPrefixFromIdentity(identity);
  const name = initialsSequenceName(prefix, userId);
  const userRows = await existingPrefixMailboxRows(env, prefix, domain, userId);
  const minNext = maxInitialsSequenceFromRows(userRows, prefix) + 1;

  await env.DB.prepare(
    `INSERT INTO temp_mail_sequences (name, next_value) VALUES (?, ?)
     ON CONFLICT(name) DO UPDATE SET next_value = MAX(temp_mail_sequences.next_value, excluded.next_value)`
  )
    .bind(name, minNext)
    .run();

  for (let attempt = 0; attempt < 25; attempt += 1) {
    const updated = await env.DB.prepare(
      `UPDATE temp_mail_sequences SET next_value = next_value + 1 WHERE name = ? RETURNING next_value`
    )
      .bind(name)
      .first();
    const n = Math.max(1, Number(updated?.next_value || minNext + 1) - 1);
    const localPart = formatInitialsLocalPart(prefix, n);
    const address = `${localPart}@${domain}`;
    const collision = await env.DB.prepare('SELECT address FROM temp_mailboxes WHERE address = ?')
      .bind(address)
      .first();
    if (collision) continue;
    return { localPart, address, domain, prefix };
  }

  const error = new Error('Could not allocate a unique temp-mail address.');
  error.status = 500;
  throw error;
}

export function localPartFromUserId(userId) {
  const raw = String(userId || '')
    .trim()
    .toLowerCase();
  const beforeAt = raw.includes('@') ? raw.split('@')[0] : raw;
  const cleaned = beforeAt
    .replace(/[^a-z0-9]+/g, '')
    .replace(/^-+|-+$/g, '')
    .slice(0, 18);
  return cleaned || 'vault';
}

export function splitTempAddress(address) {
  const raw = String(address || '').trim();
  const at = raw.lastIndexOf('@');
  if (at <= 0) return { local: raw, domain: '' };
  return { local: raw.slice(0, at), domain: raw.slice(at) };
}

export function normalizeRecipientAddress(value) {
  const raw = String(value || '')
    .trim()
    .toLowerCase();
  const match = raw.match(/<?\s*([a-z0-9._+-]+@[a-z0-9.-]+\.[a-z]{2,})\s*>?/i);
  return (match?.[1] || raw).toLowerCase();
}

export function isTempMailAddress(address, env) {
  const normalized = normalizeRecipientAddress(address);
  return tempMailDomains(env).some((domain) => normalized.endsWith(`@${domain}`));
}

export function decodeMimeEncodedWords(value) {
  return String(value || '')
    // Whitespace between two encoded words is not part of the text (RFC 2047).
    .replace(/(=\?[^?\s]+\?[bqBQ]\?[^?\s]*\?=)\s+(?==\?[^?\s]+\?[bqBQ]\?)/g, '$1')
    .replace(/=\?([^?]+)\?([bqBQ])\?([^?]*)\?=/g, (match, charset, encoding, data) => {
      try {
        const label = String(charset || '').split('*')[0];
        if (String(encoding).toUpperCase() === 'B') {
          return decodeBase64Text(String(data || '').replace(/\s+/g, ''), label);
        }
        return decodeQuotedPrintable(String(data || '').replace(/_/g, ' '), label);
      } catch {
        return match;
      }
    });
}

/**
 * Text saved by older versions of the parser has UTF-8 bytes read as Latin-1
 * (an apostrophe becomes "â" plus two control characters). Turn every run that
 * is valid UTF-8 back into the real characters; genuine Latin-1 text is left alone.
 */
export function repairMojibake(value) {
  const input = String(value ?? '');
  if (!/[\u0080-ÿ]{2}/.test(input)) return input;
  return input.replace(/[\u0080-ÿ]{2,}/g, (run) => {
    try {
      const bytes = Uint8Array.from(run, (char) => char.charCodeAt(0));
      return new TextDecoder('utf-8', { fatal: true }).decode(bytes);
    } catch {
      return run;
    }
  });
}

export function stripHtml(value) {
  return String(value || '')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/\s+/g, ' ')
    .trim();
}

function normalizeNewlines(value) {
  return String(value || '').replace(/\r\n/g, '\n').replace(/\r/g, '\n');
}

function isMimeBoundaryLine(line) {
  return /^--[A-Za-z0-9'+=\-._]+(?:--)?$/.test(String(line || '').trim());
}

function charsetFromContentType(contentType = '') {
  const match = String(contentType || '').match(/charset\s*=\s*"?([^";\s]+)"?/i);
  return match?.[1] || 'utf-8';
}

function bytesToText(bytes, charset = 'utf-8') {
  const label = String(charset || 'utf-8').trim().toLowerCase() || 'utf-8';
  try {
    return new TextDecoder(label, { fatal: false }).decode(bytes);
  } catch {
    return new TextDecoder('utf-8', { fatal: false }).decode(bytes);
  }
}

/** Quoted-printable escapes are bytes; decode them in the message charset, not one char per byte. */
function decodeQuotedPrintable(value, charset = 'utf-8') {
  const text = normalizeNewlines(value).replace(/[ \t]+\n/g, '\n').replace(/=\n/g, '');
  const encoder = new TextEncoder();
  const bytes = [];
  for (let i = 0; i < text.length; i += 1) {
    const hex = text[i] === '=' ? text.slice(i + 1, i + 3) : '';
    if (/^[0-9A-Fa-f]{2}$/.test(hex)) {
      bytes.push(parseInt(hex, 16));
      i += 2;
    } else {
      const code = text.codePointAt(i);
      if (code > 0xffff) i += 1;
      bytes.push(...encoder.encode(String.fromCodePoint(code)));
    }
  }
  return bytesToText(Uint8Array.from(bytes), charset);
}

function decodeBase64Binary(value) {
  const compact = String(value || '').replace(/\s+/g, '');
  if (!compact || typeof atob !== 'function') return null;
  try {
    const binary = atob(compact);
    return Uint8Array.from(binary, (char) => char.charCodeAt(0));
  } catch {
    return null;
  }
}

function decodeBase64Text(value, charset = 'utf-8') {
  try {
    const bytes = decodeBase64Binary(value);
    if (!bytes) return String(value || '');
    return bytesToText(bytes, charset);
  } catch {
    return String(value || '');
  }
}

function decodeTransferEncoding(value, encoding = '', contentType = '') {
  const kind = String(encoding || '').trim().toLowerCase();
  const charset = charsetFromContentType(contentType);
  if (kind === 'base64') return decodeBase64Text(value, charset);
  if (kind === 'quoted-printable') return decodeQuotedPrintable(value, charset);
  return normalizeNewlines(value);
}

function mimeTypeFromContentType(contentType = '') {
  return String(contentType || '')
    .split(';')[0]
    .trim()
    .toLowerCase();
}

function toDataUrl(rawBody, encoding = '', mimeType = 'application/octet-stream') {
  const kind = String(encoding || '').trim().toLowerCase();
  const type = mimeType || 'application/octet-stream';
  try {
    if (kind === 'base64') {
      const compact = String(rawBody || '').replace(/\s+/g, '');
      if (!compact) return '';
      return `data:${type};base64,${compact}`;
    }
    const decoded =
      kind === 'quoted-printable' ? decodeQuotedPrintable(rawBody) : String(rawBody || '');
    if (typeof btoa !== 'function') return '';
    const bytes = new TextEncoder().encode(decoded);
    let binary = '';
    for (const byte of bytes) binary += String.fromCharCode(byte);
    return `data:${type};base64,${btoa(binary)}`;
  } catch {
    return '';
  }
}

function readHtmlAttr(attrs, name) {
  const match = String(attrs || '').match(new RegExp(`\\b${name}\\s*=\\s*("([^"]*)"|'([^']*)'|([^\\s>]+))`, 'i'));
  return (match?.[2] ?? match?.[3] ?? match?.[4] ?? '').trim();
}

function escapeHtmlAttr(value) {
  return String(value || '')
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;');
}

/**
 * Strip active content. Inline data: images stay. Remote images are kept as
 * data-remote-src so the client can offer "Load images" without executing HTML.
 */
export function sanitizeEmailHtml(html) {
  const stripped = String(html || '')
    .replace(/<script[\s\S]*?<\/script>/gi, '')
    .replace(/<iframe[\s\S]*?<\/iframe>/gi, '')
    .replace(/<object[\s\S]*?<\/object>/gi, '')
    .replace(/<embed[\s\S]*?>/gi, '')
    .replace(/<meta[\s\S]*?>/gi, '')
    .replace(/<link[\s\S]*?>/gi, '')
    .replace(/<base[\s\S]*?>/gi, '')
    .replace(/<form[\s\S]*?<\/form>/gi, '')
    .replace(/\son\w+\s*=\s*("[\s\S]*?"|'[\s\S]*?'|[^\s>]+)/gi, '')
    .replace(/javascript:/gi, '')
    .replace(/vbscript:/gi, '')
    .replace(/expression\s*\(/gi, '');

  return stripped
    .replace(/<img\b([^>]*?)\/?>/gi, (_tag, attrs) => {
      const existingRemote = readHtmlAttr(attrs, 'data-remote-src');
      const src = readHtmlAttr(attrs, 'src') || existingRemote;
      const alt = escapeHtmlAttr(readHtmlAttr(attrs, 'alt')).slice(0, 180);
      if (!src) return '';
      if (/^data:image\/(png|jpe?g|gif|webp|bmp);base64,[a-z0-9+/=\s]+$/i.test(src)) {
        return `<img src="${src.replace(/\s+/g, '')}" alt="${alt}" />`;
      }
      if (/^https?:\/\//i.test(src) && !/javascript:/i.test(src)) {
        return `<img src="" alt="${alt}" data-hidden-image="1" data-remote-src="${escapeHtmlAttr(src)}" />`;
      }
      return '';
    })
    .replace(/style\s*=\s*("[\s\S]*?"|'[\s\S]*?')/gi, (match) =>
      /url\s*\(\s*['"]?\s*https?:/i.test(match) ? '' : match
    )
    .trim();
}

function splitHeadersAndBody(part) {
  const normalized = normalizeNewlines(part);
  const separator = normalized.indexOf('\n\n');
  if (separator < 0) {
    return { headers: normalized, body: '' };
  }
  return {
    headers: normalized.slice(0, separator),
    body: normalized.slice(separator + 2)
  };
}

function headerField(headers, name) {
  const unfolded = normalizeNewlines(headers).replace(/\n[ \t]+/g, ' ');
  const match = unfolded.match(new RegExp(`^${name}:\\s*([^\\n]+)`, 'im'));
  return match?.[1]?.trim() || '';
}

/**
 * The sender's display name from a raw message's From header, decoded
 * ("=?UTF-8?Q?Epic_Games?= <a@b.com>" → "Epic Games"), or '' when absent.
 * @param {string} raw full MIME message
 * @param {string} [fallback] a From value to use when there is no raw header
 */
export function senderNameFromMessage(raw, fallback = '') {
  const { headers } = splitHeadersAndBody(String(raw || '').slice(0, 64000));
  const from = (raw ? headerField(headers, 'from') : '') || String(fallback || '');
  const decoded = repairMojibake(decodeMimeEncodedWords(from)).trim();
  const angled = decoded.match(/^([\s\S]*?)\s*<[^<>]*>\s*$/);
  if (angled) return cleanSenderName(angled[1]);
  // RFC 5322 also allows the older "address (Name)" form.
  const comment = decoded.match(/^\S+@\S+\s*\(([^()]*)\)\s*$/);
  return comment ? cleanSenderName(comment[1]) : '';
}

function attachmentName(headers, contentType) {
  const disposition = headerField(headers, 'Content-Disposition');
  const named =
    disposition.match(/filename\*?=(?:UTF-8'')?"?([^";]+)"?/i)?.[1] ||
    headerField(headers, 'Content-Type').match(/name="?([^";]+)"?/i)?.[1] ||
    '';
  const cleaned = decodeMimeEncodedWords(named).replace(/[^\w.\- ()]+/g, '').slice(0, 120);
  if (cleaned) return cleaned;
  const ext = String(contentType || '').split('/')[1]?.split(';')[0] || 'bin';
  return `attachment.${ext}`;
}

function collectMimeParts(raw) {
  const text = normalizeNewlines(raw);
  const parts = [];
  const boundaryMatch = text.match(/boundary\s*=\s*"?([^";\n]+)"?/i);

  if (boundaryMatch?.[1]) {
    const boundary = boundaryMatch[1].trim();
    const chunks = text.split(`--${boundary}`);
    for (const chunk of chunks) {
      const trimmed = chunk.trim();
      if (!trimmed || trimmed === '--') continue;
      const { headers, body } = splitHeadersAndBody(trimmed.replace(/--\s*$/, ''));
      if (!headers && !body) continue;
      const contentType = headerField(headers, 'Content-Type') || 'text/plain';
      if (/multipart\//i.test(contentType)) {
        // Nested multiparts only — skip preamble stubs that just declare a boundary.
        if (/\n--[A-Za-z0-9'+=\-._]+/.test(`\n${trimmed}`)) {
          parts.push(...collectMimeParts(trimmed));
        }
        continue;
      }
      const contentId = headerField(headers, 'Content-ID').replace(/^<|>$/g, '').trim();
      const disposition = headerField(headers, 'Content-Disposition');
      parts.push({
        contentType,
        mimeType: mimeTypeFromContentType(contentType),
        encoding: headerField(headers, 'Content-Transfer-Encoding'),
        contentId,
        filename: attachmentName(headers, contentType),
        disposition,
        body
      });
    }
    return parts;
  }

  const { headers, body } = splitHeadersAndBody(text);
  const hasHeaders = /^(Content-Type|MIME-Version|From|Subject|Date|Received|Delivered-To):/im.test(headers);
  if (hasHeaders) {
    const contentType = headerField(headers, 'Content-Type') || 'text/plain';
    parts.push({
      contentType,
      mimeType: mimeTypeFromContentType(contentType),
      encoding: headerField(headers, 'Content-Transfer-Encoding'),
      contentId: headerField(headers, 'Content-ID').replace(/^<|>$/g, '').trim(),
      filename: attachmentName(headers, contentType),
      disposition: headerField(headers, 'Content-Disposition'),
      body
    });
  } else {
    parts.push({
      contentType: 'text/plain',
      mimeType: 'text/plain',
      encoding: '',
      contentId: '',
      body: text
    });
  }
  return parts;
}

function inlineCidImages(html, parts) {
  let result = String(html || '');
  for (const part of parts) {
    if (!part.contentId || !/^image\//i.test(part.mimeType || part.contentType || '')) continue;
    const dataUrl = toDataUrl(part.body, part.encoding, part.mimeType || 'image/png');
    if (!dataUrl || dataUrl.length > 180000) continue;
    const escapedId = part.contentId.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    result = result.replace(new RegExp(`cid:${escapedId}`, 'gi'), dataUrl);
  }
  return result;
}

// D1 documents a ~2MB ceiling per row across all columns. body_html/body_text
// stay well under 200KB combined, so attachments get the remaining headroom
// with a safety margin. This is a real storage ceiling (no R2/object storage
// is wired up), not an arbitrary UI limit — oversized files are listed with
// their real size but without a stored preview.
const ATTACHMENT_STORAGE_BUDGET = 1500000; // base64 chars, ~1.1MB raw combined

function collectAttachments(parts, html) {
  const attachments = [];
  let budget = ATTACHMENT_STORAGE_BUDGET;
  for (const part of parts) {
    const mime = part.mimeType || 'application/octet-stream';
    if (/^text\/(plain|html)/i.test(mime) && !/attachment/i.test(part.disposition || '')) continue;
    const inlineImage = part.contentId && /^image\//i.test(mime) && String(html || '').includes(part.contentId);
    if (inlineImage) continue;
    const isImage = /^image\//i.test(mime);
    const isAttachment = /attachment/i.test(part.disposition || '');
    if (!isImage && !isAttachment) continue;
    if (!part.body) continue;

    const dataUrl = toDataUrl(part.body, part.encoding, mime);
    const size = dataUrl ? Math.floor((dataUrl.length - dataUrl.indexOf(',') - 1) * 0.75) : 0;
    const entry = { name: part.filename || 'attachment', mime, size };
    if (dataUrl && dataUrl.length <= budget) {
      entry.dataUrl = dataUrl;
      budget -= dataUrl.length;
    } else if (dataUrl) {
      // Real file, but it will not fit in the remaining storage budget.
      entry.oversized = true;
    }
    attachments.push(entry);
  }
  return attachments.slice(0, 12);
}

/**
 * Serialize attachments for storage. Drops whole attachments (dropping the
 * largest previews first) rather than truncating the JSON string, which
 * would otherwise corrupt the stored value and silently lose every
 * attachment on read.
 */
export function serializeAttachments(attachments, maxChars = 1800000) {
  let list = Array.isArray(attachments) ? [...attachments] : [];
  let json = JSON.stringify(list);
  while (json.length > maxChars && list.length) {
    // Drop the attachment with the largest stored preview first.
    let dropIndex = 0;
    let dropSize = -1;
    list.forEach((item, index) => {
      const size = item?.dataUrl ? item.dataUrl.length : 0;
      if (size > dropSize) {
        dropSize = size;
        dropIndex = index;
      }
    });
    if (dropSize <= 0) {
      list = list.slice(0, Math.max(0, list.length - 1));
    } else {
      list = [
        ...list.slice(0, dropIndex),
        { ...list[dropIndex], dataUrl: undefined, oversized: true },
        ...list.slice(dropIndex + 1)
      ];
    }
    json = JSON.stringify(list);
  }
  return json;
}

function cleanupReadableText(value) {
  return normalizeNewlines(value)
    .split('\n')
    .filter((line) => !isMimeBoundaryLine(line))
    .join('\n')
    .replace(/[ \t]+\n/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .replace(/[ \t]{2,}/g, ' ')
    .trim();
}

/**
 * Extract plain text + sanitized HTML (with cid images inlined) from raw MIME.
 */
export function extractEmailContent(raw, { code = null, maxTextLength = 8000, maxHtmlLength = 180000 } = {}) {
  const input = normalizeNewlines(raw).trim();
  if (!input || isMimeBoundaryLine(input)) {
    const fallback = code ? `Your verification code is ${code}.` : '';
    return { text: fallback, html: '' };
  }

  const parts = collectMimeParts(input);
  const plain = [];
  const htmlParts = [];

  for (const part of parts) {
    if (/text\/plain/i.test(part.mimeType || part.contentType)) {
      const decoded = decodeTransferEncoding(part.body, part.encoding, part.contentType).trim();
      if (decoded && !isMimeBoundaryLine(decoded)) plain.push(decoded);
    } else if (/text\/html/i.test(part.mimeType || part.contentType)) {
      const decoded = decodeTransferEncoding(part.body, part.encoding, part.contentType).trim();
      if (decoded) htmlParts.push(decoded);
    }
  }

  let html = '';
  const rawHtml = htmlParts.join('\n');
  const attachments = collectAttachments(parts, rawHtml);
  if (htmlParts.length) {
    html = sanitizeEmailHtml(inlineCidImages(rawHtml, parts)).slice(0, maxHtmlLength);
  }

  let text = '';
  if (plain.length) {
    text = cleanupReadableText(plain.join('\n\n'));
  } else if (html) {
    text = cleanupReadableText(
      stripHtml(html.replace(/<\/(p|div|h[1-6]|li|tr)>/gi, '\n').replace(/<br\s*\/?>/gi, '\n'))
    );
  } else if (!/Content-Type:|MIME-Version:|boundary=/i.test(input)) {
    text = cleanupReadableText(stripHtml(input));
  }

  if (!text) {
    text = code ? `Your verification code is ${code}.` : '';
  }

  return {
    text: text.slice(0, maxTextLength),
    html,
    attachments
  };
}

/**
 * Pull readable text from raw MIME / stored message bodies.
 * Prefers text/plain parts and falls back to stripped HTML.
 */
export function extractReadableEmailBody(raw, { code = null, maxLength = 4000 } = {}) {
  return extractEmailContent(raw, { code, maxTextLength: maxLength }).text;
}

function stripQuotedReplyNoise(value) {
  return String(value || '')
    .replace(/^On .+wrote:\s*[\s\S]*$/gim, '')
    .replace(/^From:\s.+$/gim, '')
    .replace(/^Sent:\s.+$/gim, '')
    .replace(/^Date:\s.+$/gim, '')
    .replace(/^To:\s.+$/gim, '')
    .replace(/^Subject:\s.+$/gim, '')
    .replace(/^>.*$/gm, '')
    .trim();
}

function isPlausibleVerificationCode(value, { allowYearLike = false } = {}) {
  const code = String(value || '');
  if (!/^[0-9]{4,8}$/.test(code)) return false;
  // Years from reply timestamps like "Jul 30, 2026"
  if (!allowYearLike && /^(19|20)\d{2}$/.test(code)) return false;
  // Common non-code numbers
  if (/^(0000|1234|123456|111111|000000)$/.test(code)) return false;
  return true;
}

export function extractVerificationCode(subject = '', body = '') {
  const haystack = `${subject}\n${stripQuotedReplyNoise(body)}`;

  const labeled =
    haystack.match(
      /(?:verification|verify|security|login|one[-\s]?time|otp|pass\s*code|auth(?:entication)?|two[-\s]?factor|2fa)\s*(?:code|pin)?\s*(?:is|:)?\s*([0-9]{4,8})\b/i
    ) ||
    haystack.match(/\b(?:code|pin)\s*(?:is|:)?\s*([0-9]{4,8})\b/i);
  if (labeled?.[1] && isPlausibleVerificationCode(labeled[1], { allowYearLike: true })) {
    return labeled[1];
  }

  // Unlabeled: only accept 6-8 digit codes. Bare 4-digit matches are too noisy (years, etc.).
  for (const match of haystack.matchAll(/(?:^|[\s:])([0-9]{6,8})(?:[\s.:]|$)/g)) {
    if (isPlausibleVerificationCode(match[1])) return match[1];
  }

  // Letters-and-digits codes (Steam Guard's 4KX7Q): only after a sign-in word, "code", then "is" or
  // ":" (the rest of the line may come between, as in "the Steam Guard code you need to log in: 4KX7Q"),
  // in capitals and with at least one digit, so promo codes, bookings and "code is VALID" never count.
  for (const match of haystack.matchAll(
    /\b(?:verification|verify|login|log[-\s]?in|sign[-\s]?in|guard|one[-\s]?time|otp|auth(?:entication)?|2fa|two[-\s]?factor)\s+code\b[^\n]{0,80}?(?:\bis\b|:)\s*([A-Za-z0-9]{4,8})(?![A-Za-z0-9])/gi
  )) {
    if (/^[A-Z0-9]+$/.test(match[1]) && /[0-9]/.test(match[1]) && /[A-Z]/.test(match[1])) return match[1];
  }

  return null;
}

export function mailboxPublicView(row, messages = []) {
  if (!row) return null;
  const latestWithCode = messages.find((message) => message.code);
  const latest = messages[0] || null;

  function publicMessage(message) {
    const storedHtml = sanitizeEmailHtml(repairMojibake(message.body_html || '')).slice(0, 120000);
    const body = message.body_text
      ? repairMojibake(String(message.body_text)).slice(0, 4000)
      : extractReadableEmailBody(stripHtml(storedHtml), { maxLength: 4000 });
    // Recompute on read so older false positives (like years in reply quotes) clear up.
    const code = extractVerificationCode(message.subject, body);
    let attachments = [];
    try {
      const parsed = JSON.parse(message.attachments_json || '[]');
      if (Array.isArray(parsed)) {
        attachments = parsed
          .slice(0, 12)
          .map((item) => {
            // Downloadable via a data: URL with the `download` attribute (never opened as a
            // navigable document). SVG and HTML are excluded because they can execute script
            // if a data: URL is ever opened directly instead of saved.
            const validDataUrl =
              /^data:(image\/(png|jpe?g|gif|webp|bmp)|application\/(pdf|zip|msword|vnd\.[\w.\-]+|octet-stream)|text\/(plain|csv));base64,/i.test(
                item?.dataUrl || ''
              )
                ? String(item.dataUrl).slice(0, ATTACHMENT_STORAGE_BUDGET + 100)
                : '';
            return {
              name: String(item?.name || 'attachment').slice(0, 120),
              mime: String(item?.mime || 'application/octet-stream').slice(0, 80),
              size: Number(item?.size) || 0,
              dataUrl: validDataUrl,
              oversized: Boolean(item?.oversized) || (!validDataUrl && Number(item?.size) > 0)
            };
          });
      }
    } catch {
      attachments = [];
    }
    const sender = splitStoredSender(message.from_addr);
    return {
      id: message.id,
      from: sender.address,
      fromName: sender.name,
      subject: repairMojibake(decodeMimeEncodedWords(message.subject)),
      code: code == null ? null : String(code),
      receivedAt: message.received_at,
      preview: body.slice(0, 220),
      body,
      html: storedHtml,
      unread: !message.read_at,
      attachments
    };
  }

  return {
    address: row.address,
    createdAt: row.created_at,
    expiresAt: row.expires_at,
    active: Boolean(row.is_active),
    kept: Boolean(row.kept),
    label: row.label || '',
    latestCode: latestWithCode?.code || row.latest_code || null,
    messageCount: Math.max(
      0,
      Number(row.message_count || 0) || 0,
      Array.isArray(messages) ? messages.length : 0
    ),
    unreadCount: Math.max(
      0,
      Number(row.unread_count || 0) || messages.filter((message) => !message.read_at).length
    ),
    latestMessage: latest
      ? publicMessage(latest)
      : row.latest_subject
        ? {
            id: '',
            from: '',
            subject: row.latest_subject,
            code: row.latest_code || null,
            receivedAt: '',
            preview: '',
            body: ''
          }
        : null,
    messages: messages.map((message) => publicMessage(message))
  };
}

const OUTBOUND_EMAIL_LOGO_URL = 'https://loginscout.com/login-scout-mark.png';
const OUTBOUND_EMAIL_LOGO_SIZE = 40;

export const OUTBOUND_EMAIL_FOOTER_HTML =
  '<table class="loginscout-email-footer" data-loginscout-footer="true" role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%" style="margin-top: 24px; border-collapse: collapse;">\n' +
  '  <tr>\n' +
  '    <td style="padding-top: 12px; border-top: 1px solid #e2e8f0;">\n' +
  '      <table role="presentation" cellpadding="0" cellspacing="0" border="0">\n' +
  '        <tr>\n' +
  '          <td valign="middle" style="padding: 0 10px 0 0; vertical-align: middle;">\n' +
  `            <a href="https://loginscout.com" target="_blank" rel="noopener noreferrer" style="text-decoration: none; border: 0;"><img src="${OUTBOUND_EMAIL_LOGO_URL}" alt="LoginScout" width="${OUTBOUND_EMAIL_LOGO_SIZE}" height="${OUTBOUND_EMAIL_LOGO_SIZE}" border="0" style="display: block; width: ${OUTBOUND_EMAIL_LOGO_SIZE}px; max-width: ${OUTBOUND_EMAIL_LOGO_SIZE}px; height: ${OUTBOUND_EMAIL_LOGO_SIZE}px; border: 0; outline: none; text-decoration: none;" /></a>\n` +
  '          </td>\n' +
  '          <td valign="middle" style="vertical-align: middle; font-family: -apple-system, BlinkMacSystemFont, \'Segoe UI\', Roboto, Helvetica, Arial, sans-serif; font-size: 12px; line-height: 18px; color: #64748b;">\n' +
  '            Sent with <a href="https://loginscout.com" target="_blank" rel="noopener noreferrer" style="color: #2563eb; text-decoration: underline;">LoginScout</a> secure email.\n' +
  '          </td>\n' +
  '        </tr>\n' +
  '      </table>\n' +
  '    </td>\n' +
  '  </tr>\n' +
  '</table>';

export const OUTBOUND_EMAIL_FOOTER_TEXT =
  '--\n' +
  'Sent with LoginScout secure email.\n' +
  'https://loginscout.com';

const FOOTER_DETECTION_PATTERNS = [
  /data-loginscout-footer/i,
  /loginscout-email-footer/i,
  /sent\s+(?:securely\s+with|with)\s+loginscout/i,
  /sent\s+with\s+<[^>]+>loginscout<\/[^>]+>\s+secure\s+email/i,
  /loginscout\s+secure\s+email/i,
  /loginscout\s+[—–-]\s+private\s+email\s+made\s+simple/i
];

/**
 * Returns true if the email body already contains the LoginScout outbound footer.
 */
export function hasOutboundEmailFooter(content) {
  if (!content || typeof content !== 'string') return false;
  return FOOTER_DETECTION_PATTERNS.some((pattern) => pattern.test(content));
}

/**
 * Checks whether the sender address is a LoginScout address (@loginscout.com or configured temp-mail domain).
 */
export function isLoginScoutSender(address, env = null) {
  const normalized = normalizeRecipientAddress(address);
  if (!normalized) return false;
  const domain = normalized.split('@')[1] || '';
  if (!domain) return false;
  if (domain === 'loginscout.com' || domain.endsWith('.loginscout.com')) return true;
  if (env) {
    const domains = tempMailDomains(env);
    if (domains.includes(domain)) return true;
  }
  return false;
}

/**
 * Appends the subtle LoginScout-branded footer to HTML email content.
 * For replies/forwards, places the footer directly above the quoted conversation.
 * Returns unchanged if the footer is already present.
 */
export function appendOutboundEmailFooterHtml(html, { isReplyOrForward = false } = {}) {
  const content = String(html || '');
  if (!content.trim()) {
    return OUTBOUND_EMAIL_FOOTER_HTML;
  }
  if (hasOutboundEmailFooter(content)) {
    return content;
  }

  // Common email client quote delimiters in HTML
  const quotePatterns = [
    /<blockquote\b[^>]*>/i,
    /<div\b[^>]*\bclass="[^"]*(?:gmail_quote|protonmail_quote|moz-cite-prefix|WordSection1|yahoo_quoted)[^"]*"[^>]*>/i,
    /<div\b[^>]*\bid="[^"]*(?:divRplyFwdMsg|isReplyContent)[^"]*"[^>]*>/i,
    /<hr\b[^>]*\bid="stopSpelling"[^>]*>/i,
    /<hr\b[^>]*style="[^"]*display:\s*inline-block[^"]*"[^>]*>/i
  ];

  let earliestMatchIndex = -1;
  for (const pattern of quotePatterns) {
    const match = pattern.exec(content);
    if (match && match.index !== -1) {
      if (earliestMatchIndex === -1 || match.index < earliestMatchIndex) {
        earliestMatchIndex = match.index;
      }
    }
  }

  if (earliestMatchIndex !== -1) {
    return (
      content.slice(0, earliestMatchIndex) +
      OUTBOUND_EMAIL_FOOTER_HTML +
      '\n' +
      content.slice(earliestMatchIndex)
    );
  }

  const bodyCloseIndex = content.toLowerCase().lastIndexOf('</body>');
  if (bodyCloseIndex !== -1) {
    return (
      content.slice(0, bodyCloseIndex) +
      OUTBOUND_EMAIL_FOOTER_HTML +
      '\n' +
      content.slice(bodyCloseIndex)
    );
  }

  return content + '\n' + OUTBOUND_EMAIL_FOOTER_HTML;
}

function findPlainTextQuoteBoundary(content) {
  return /(?:\r?\n)(?:>|-----Original Message-----|---------- Forwarded message ---------|On\s+[\s\S]+?\s+wrote:)/i.exec(
    content
  );
}

function escapeHtmlText(value) {
  return String(value || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function plainTextLinesToHtml(value) {
  return escapeHtmlText(value).replace(/\r\n|\r|\n/g, '<br>\n');
}

/**
 * Builds a minimal HTML body from compose plain text so the branded footer,
 * including the logo, can be sent when the client does not provide HTML.
 * Quote boundaries match the plain-text footer so replies keep the mark above the thread.
 */
function plainTextToOutboundHtml(text) {
  const content = String(text || '');
  const bodyStyle =
    "font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; font-size: 14px; line-height: 22px; color: #0f172a;";
  const match = findPlainTextQuoteBoundary(content);
  if (match && match.index !== -1) {
    const before = content.slice(0, match.index);
    const quoted = content.slice(match.index).replace(/^\r?\n/, '');
    const parts = [];
    if (before.trim()) {
      parts.push(`<div style="${bodyStyle}">${plainTextLinesToHtml(before)}</div>`);
    }
    parts.push(
      `<blockquote type="cite" style="margin: 0; padding: 0 0 0 12px; border-left: 2px solid #e2e8f0; color: #64748b;">${plainTextLinesToHtml(quoted)}</blockquote>`
    );
    return parts.join('\n');
  }
  return `<div style="${bodyStyle}">${plainTextLinesToHtml(content)}</div>`;
}

/**
 * Appends the subtle LoginScout-branded footer to plain-text email content.
 * For replies/forwards, places the footer above the quoted text.
 * Returns unchanged if the footer is already present.
 */
export function appendOutboundEmailFooterText(text, { isReplyOrForward = false } = {}) {
  const content = String(text || '');
  if (!content.trim()) {
    return OUTBOUND_EMAIL_FOOTER_TEXT;
  }
  if (hasOutboundEmailFooter(content)) {
    return content;
  }

  const match = findPlainTextQuoteBoundary(content);

  if (match && match.index !== -1) {
    const insertAt = match.index;
    return (
      content.slice(0, insertAt) +
      '\n\n' +
      OUTBOUND_EMAIL_FOOTER_TEXT +
      content.slice(insertAt)
    );
  }

  return content.trimEnd() + '\n\n' + OUTBOUND_EMAIL_FOOTER_TEXT;
}

/**
 * Formats an outgoing email by applying the LoginScout footer to HTML and plain-text bodies.
 * Compose sends text only; that path gets an HTML alternative so the logo footer is delivered.
 */
export function formatOutboundEmail({
  html = '',
  text = '',
  from = '',
  isReplyOrForward = false,
  env = null
} = {}) {
  if (from && !isLoginScoutSender(from, env)) {
    return { html, text, branded: false };
  }

  const sourceHtml = String(html || '').trim()
    ? String(html || '')
    : String(text || '').trim()
      ? plainTextToOutboundHtml(text)
      : '';
  const formattedHtml = sourceHtml
    ? appendOutboundEmailFooterHtml(sourceHtml, { isReplyOrForward })
    : '';
  const formattedText = text
    ? appendOutboundEmailFooterText(text, { isReplyOrForward })
    : '';

  return {
    html: formattedHtml,
    text: formattedText,
    branded: true
  };
}

