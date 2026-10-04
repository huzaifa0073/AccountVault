import { normalizeUsername, signValue } from './auth.js';
import { SCHEMA_KEYS, ensureSchema } from './schema-meta.js';
import { resetEnsureOnce } from './ensure-once.js';
import {
  attachmentLimitFor,
  fileExtension,
  isSupportCategory,
  isSupportStatus,
  SUPPORT_LIMITS,
  SUPPORT_TEXT_EXTENSIONS,
  supportCategoryLabel,
  supportStatusLabel
} from '../../src/lib/support-shared.js';

/**
 * Support tickets live in D1. Attachments are stored as base64 chunks because
 * the account has no R2 bucket; each row stays well under D1's 2 MB limit.
 * Files are only served through short-lived HMAC-signed URLs issued to the
 * ticket owner or an allowlisted admin.
 */

export const SUPPORT_CHUNK_BYTES = 1024 * 1024;
export const SUPPORT_FILE_URL_TTL_S = 15 * 60;
const PENDING_ATTACHMENT_TTL_MS = 24 * 60 * 60 * 1000;
const DAILY_TICKET_LIMIT = 10;
const DAILY_UPLOAD_LIMIT = 40;
const DAILY_UPLOAD_BYTES = 200 * 1024 * 1024;
const MAX_RANGE_BYTES = 4 * 1024 * 1024;
const FIRST_TICKET_ID = 1001;

export const SUPPORT_SCHEMA_VERSION = 1;

export class SupportError extends Error {
  constructor(message, status = 400, code = 'support_error') {
    super(message);
    this.status = status;
    this.code = code;
  }
}

export async function ensureSupportTables(env) {
  if (!env?.DB) throw new SupportError('D1 database binding DB is not configured.', 500);
  return ensureSchema(env, SCHEMA_KEYS.support, SUPPORT_SCHEMA_VERSION, () => createSupportTables(env));
}

async function createSupportTables(env) {
  await env.DB.batch([
    env.DB.prepare(`CREATE TABLE IF NOT EXISTS support_tickets (
      id INTEGER PRIMARY KEY,
      user_id TEXT NOT NULL,
      user_email TEXT NOT NULL DEFAULT '',
      category TEXT NOT NULL,
      subject TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'open',
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      user_unread INTEGER NOT NULL DEFAULT 0,
      admin_unread INTEGER NOT NULL DEFAULT 1
    )`),
    env.DB.prepare(
      'CREATE INDEX IF NOT EXISTS idx_support_tickets_user ON support_tickets(user_id, updated_at DESC)'
    ),
    env.DB.prepare(
      'CREATE INDEX IF NOT EXISTS idx_support_tickets_updated ON support_tickets(updated_at DESC)'
    ),
    env.DB.prepare(`CREATE TABLE IF NOT EXISTS support_messages (
      id TEXT PRIMARY KEY,
      ticket_id INTEGER NOT NULL,
      author_role TEXT NOT NULL,
      author_id TEXT NOT NULL,
      body TEXT NOT NULL,
      created_at TEXT NOT NULL
    )`),
    env.DB.prepare(
      'CREATE INDEX IF NOT EXISTS idx_support_messages_ticket ON support_messages(ticket_id, created_at)'
    ),
    env.DB.prepare(`CREATE TABLE IF NOT EXISTS support_attachments (
      id TEXT PRIMARY KEY,
      owner_id TEXT NOT NULL,
      ticket_id INTEGER,
      message_id TEXT,
      file_name TEXT NOT NULL,
      mime TEXT NOT NULL,
      kind TEXT NOT NULL,
      size INTEGER NOT NULL,
      chunk_count INTEGER NOT NULL,
      created_at TEXT NOT NULL
    )`),
    env.DB.prepare(
      'CREATE INDEX IF NOT EXISTS idx_support_attachments_message ON support_attachments(message_id)'
    ),
    env.DB.prepare(
      'CREATE INDEX IF NOT EXISTS idx_support_attachments_owner ON support_attachments(owner_id, created_at)'
    ),
    env.DB.prepare(`CREATE TABLE IF NOT EXISTS support_attachment_chunks (
      attachment_id TEXT NOT NULL,
      idx INTEGER NOT NULL,
      data TEXT NOT NULL,
      PRIMARY KEY (attachment_id, idx)
    )`)
  ]);
}

/** Test hook: forget the per-isolate table cache. */
export function resetSupportTablesCache(env) {
  resetEnsureOnce(env);
}

function nowIso() {
  return new Date().toISOString();
}

function cleanText(value, max) {
  return String(value ?? '')
    .replace(/\r\n?/g, '\n')
    .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g, '')
    .trim()
    .slice(0, max);
}

function cleanSubject(value) {
  return cleanText(value, SUPPORT_LIMITS.subject).replace(/\s+/g, ' ');
}

export function parseTicketId(value) {
  const id = Number(String(value ?? '').replace(/^#/, '').trim());
  return Number.isInteger(id) && id >= FIRST_TICKET_ID ? id : 0;
}

function randomId(bytes = 16) {
  const buffer = new Uint8Array(bytes);
  crypto.getRandomValues(buffer);
  return [...buffer].map((byte) => byte.toString(16).padStart(2, '0')).join('');
}

function isAttachmentId(value) {
  return /^[a-f0-9]{32}$/.test(String(value || ''));
}

function uniqueAttachmentIds(ids) {
  const list = Array.isArray(ids) ? ids.map((id) => String(id || '').trim()) : [];
  const unique = [...new Set(list.filter(Boolean))];
  if (unique.length > SUPPORT_LIMITS.attachmentsPerMessage) {
    throw new SupportError(`Attach up to ${SUPPORT_LIMITS.attachmentsPerMessage} files per message.`);
  }
  if (unique.some((id) => !isAttachmentId(id))) throw new SupportError('Invalid attachment.');
  return unique;
}

export function bytesToBase64(bytes) {
  if (typeof bytes.toBase64 === 'function') return bytes.toBase64();
  let binary = '';
  for (let i = 0; i < bytes.length; i += 0x8000) {
    binary += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
  }
  return btoa(binary);
}

export function base64ToBytes(value) {
  const text = String(value || '');
  if (typeof Uint8Array.fromBase64 === 'function') return Uint8Array.fromBase64(text);
  const binary = atob(text);
  const out = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) out[i] = binary.charCodeAt(i);
  return out;
}

function startsWith(bytes, signature, offset = 0) {
  if (bytes.length < offset + signature.length) return false;
  return signature.every((value, index) => bytes[offset + index] === value);
}

function ascii(text) {
  return [...text].map((char) => char.charCodeAt(0));
}

function looksLikeText(bytes) {
  const sample = bytes.subarray(0, 64 * 1024);
  if (sample.includes(0)) return false;
  try {
    new TextDecoder('utf-8', { fatal: true }).decode(sample, { stream: sample.length < bytes.length });
    return true;
  } catch {
    return false;
  }
}

/**
 * Identify an upload from its bytes. Declared MIME types and names are never
 * trusted. Returns null for anything outside the allowlist.
 * @returns {null | { mime: string, kind: 'image' | 'video' | 'file', ext: string }}
 */
export function sniffAttachment(bytes, fileName = '') {
  if (!(bytes instanceof Uint8Array) || !bytes.length) return null;
  if (startsWith(bytes, [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) {
    return { mime: 'image/png', kind: 'image', ext: 'png' };
  }
  if (startsWith(bytes, [0xff, 0xd8, 0xff])) return { mime: 'image/jpeg', kind: 'image', ext: 'jpg' };
  if (startsWith(bytes, ascii('RIFF')) && startsWith(bytes, ascii('WEBP'), 8)) {
    return { mime: 'image/webp', kind: 'image', ext: 'webp' };
  }
  if (startsWith(bytes, ascii('ftyp'), 4)) {
    const brand = String.fromCharCode(...bytes.subarray(8, 12));
    return brand === 'qt  '
      ? { mime: 'video/quicktime', kind: 'video', ext: 'mov' }
      : { mime: 'video/mp4', kind: 'video', ext: 'mp4' };
  }
  if (startsWith(bytes, [0x1a, 0x45, 0xdf, 0xa3])) return { mime: 'video/webm', kind: 'video', ext: 'webm' };
  if (startsWith(bytes, ascii('%PDF-'))) return { mime: 'application/pdf', kind: 'file', ext: 'pdf' };
  const ext = fileExtension(fileName);
  if (SUPPORT_TEXT_EXTENSIONS.includes(ext) && looksLikeText(bytes)) {
    return { mime: 'text/plain', kind: 'file', ext };
  }
  return null;
}

/** Display-safe filename with the extension forced to match the detected type. */
export function safeFileName(name, ext) {
  const base = String(name || '')
    .split(/[\\/]/)
    .pop()
    .replace(/\.[^.]*$/, '')
    .normalize('NFKD')
    .replace(/[^A-Za-z0-9 ._-]+/g, '')
    .replace(/\s+/g, ' ')
    .replace(/^[.\s_-]+/, '')
    .trim()
    .slice(0, 80);
  return `${base || 'attachment'}.${ext}`;
}

async function purgeStalePendingAttachments(env) {
  const cutoff = new Date(Date.now() - PENDING_ATTACHMENT_TTL_MS).toISOString();
  const stale = await env.DB.prepare(
    'SELECT id FROM support_attachments WHERE message_id IS NULL AND created_at < ? LIMIT 25'
  )
    .bind(cutoff)
    .all();
  for (const row of stale?.results || []) {
    await deleteAttachmentRows(env, row.id);
  }
}

async function deleteAttachmentRows(env, id) {
  await env.DB.batch([
    env.DB.prepare('DELETE FROM support_attachment_chunks WHERE attachment_id = ?').bind(id),
    env.DB.prepare('DELETE FROM support_attachments WHERE id = ?').bind(id)
  ]);
}

/**
 * Store a validated upload as a pending attachment owned by `ownerId`.
 * It becomes visible only once claimed by a ticket message.
 */
export async function createAttachment(env, { ownerId, fileName, bytes }) {
  await ensureSupportTables(env);
  if (!ownerId) throw new SupportError('Sign in to upload attachments.', 401, 'auth_required');
  if (!(bytes instanceof Uint8Array) || !bytes.length) throw new SupportError('The file is empty.');

  const detected = sniffAttachment(bytes, fileName);
  if (!detected) {
    throw new SupportError('Unsupported file type. Use PNG, JPG, WebP, MP4, WebM, PDF, or a text log.', 415, 'unsupported_type');
  }
  const limit = attachmentLimitFor(detected.kind);
  if (bytes.length > limit) {
    throw new SupportError(`That ${detected.kind} is too large (max ${Math.round(limit / 1024 / 1024)} MB).`, 413, 'too_large');
  }

  await purgeStalePendingAttachments(env);
  const since = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
  const usage = await env.DB.prepare(
    'SELECT COUNT(*) AS count, COALESCE(SUM(size), 0) AS bytes FROM support_attachments WHERE owner_id = ? AND created_at >= ?'
  )
    .bind(ownerId, since)
    .first();
  if (Number(usage?.count || 0) >= DAILY_UPLOAD_LIMIT || Number(usage?.bytes || 0) + bytes.length > DAILY_UPLOAD_BYTES) {
    throw new SupportError('Upload limit reached for today. Try again tomorrow.', 429, 'rate_limited');
  }

  const id = randomId();
  const chunkCount = Math.ceil(bytes.length / SUPPORT_CHUNK_BYTES);
  try {
    for (let idx = 0; idx < chunkCount; idx += 1) {
      const slice = bytes.subarray(idx * SUPPORT_CHUNK_BYTES, (idx + 1) * SUPPORT_CHUNK_BYTES);
      await env.DB.prepare('INSERT INTO support_attachment_chunks (attachment_id, idx, data) VALUES (?, ?, ?)')
        .bind(id, idx, bytesToBase64(slice))
        .run();
    }
    const name = safeFileName(fileName, detected.ext);
    await env.DB.prepare(
      `INSERT INTO support_attachments (id, owner_id, ticket_id, message_id, file_name, mime, kind, size, chunk_count, created_at)
       VALUES (?, ?, NULL, NULL, ?, ?, ?, ?, ?, ?)`
    )
      .bind(id, ownerId, name, detected.mime, detected.kind, bytes.length, chunkCount, nowIso())
      .run();
    return { id, name, size: bytes.length, kind: detected.kind, mime: detected.mime };
  } catch (error) {
    await env.DB.prepare('DELETE FROM support_attachment_chunks WHERE attachment_id = ?').bind(id).run().catch(() => {});
    throw error;
  }
}

/** Remove an upload the owner has not sent yet. */
export async function deletePendingAttachment(env, ownerId, id) {
  await ensureSupportTables(env);
  if (!isAttachmentId(id)) throw new SupportError('Invalid attachment.');
  const row = await env.DB.prepare('SELECT id FROM support_attachments WHERE id = ? AND owner_id = ? AND message_id IS NULL')
    .bind(id, ownerId)
    .first();
  if (!row) return { deleted: false };
  await deleteAttachmentRows(env, id);
  return { deleted: true };
}

async function assertClaimable(env, ownerId, ids) {
  if (!ids.length) return;
  const placeholders = ids.map(() => '?').join(', ');
  const rows = await env.DB.prepare(
    `SELECT id FROM support_attachments WHERE owner_id = ? AND message_id IS NULL AND id IN (${placeholders})`
  )
    .bind(ownerId, ...ids)
    .all();
  if ((rows?.results || []).length !== ids.length) {
    throw new SupportError('One of the attachments is missing or was already sent. Remove it and upload again.');
  }
}

function claimStatements(env, ownerId, ids, ticketId, messageId) {
  return ids.map((id) =>
    env.DB.prepare(
      'UPDATE support_attachments SET ticket_id = ?, message_id = ? WHERE id = ? AND owner_id = ? AND message_id IS NULL'
    ).bind(ticketId, messageId, id, ownerId)
  );
}

export async function createTicket(env, user, { category, subject, description, attachmentIds } = {}) {
  await ensureSupportTables(env);
  if (!user?.userId) throw new SupportError('Sign in to contact support.', 401, 'auth_required');
  const cleanCategory = isSupportCategory(category) ? category : '';
  const cleanSubjectValue = cleanSubject(subject);
  const body = cleanText(description, SUPPORT_LIMITS.body);
  if (!cleanCategory) throw new SupportError('Choose a category.');
  if (cleanSubjectValue.length < 3) throw new SupportError('Add a short subject.');
  if (body.length < 5) throw new SupportError('Describe the problem in a sentence or two.');
  const ids = uniqueAttachmentIds(attachmentIds);

  const since = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
  const recent = await env.DB.prepare('SELECT COUNT(*) AS count FROM support_tickets WHERE user_id = ? AND created_at >= ?')
    .bind(user.userId, since)
    .first();
  if (Number(recent?.count || 0) >= DAILY_TICKET_LIMIT) {
    throw new SupportError('You have opened a lot of tickets today. Reply on an existing ticket instead.', 429, 'rate_limited');
  }
  await assertClaimable(env, user.userId, ids);

  const now = nowIso();
  const created = await env.DB.prepare(
    `INSERT INTO support_tickets (id, user_id, user_email, category, subject, status, created_at, updated_at, user_unread, admin_unread)
     VALUES ((SELECT COALESCE(MAX(id), ?) + 1 FROM support_tickets), ?, ?, ?, ?, 'open', ?, ?, 0, 1)
     RETURNING id`
  )
    .bind(FIRST_TICKET_ID - 1, user.userId, normalizeUsername(user.email || ''), cleanCategory, cleanSubjectValue, now, now)
    .first();
  const ticketId = Number(created?.id);
  if (!ticketId) throw new SupportError('Could not create the ticket.', 500);

  const messageId = crypto.randomUUID();
  try {
    await env.DB.batch([
      env.DB.prepare(
        'INSERT INTO support_messages (id, ticket_id, author_role, author_id, body, created_at) VALUES (?, ?, ?, ?, ?, ?)'
      ).bind(messageId, ticketId, 'user', user.userId, body, now),
      ...claimStatements(env, user.userId, ids, ticketId, messageId)
    ]);
  } catch (error) {
    await env.DB.prepare('DELETE FROM support_tickets WHERE id = ?').bind(ticketId).run().catch(() => {});
    throw error;
  }
  return getTicketView(env, ticketId, { viewer: 'user' });
}

async function loadTicketRow(env, ticketId) {
  const id = parseTicketId(ticketId);
  if (!id) return null;
  return env.DB.prepare('SELECT * FROM support_tickets WHERE id = ?').bind(id).first();
}

async function loadOwnedTicket(env, userId, ticketId) {
  const row = await loadTicketRow(env, ticketId);
  // Same 404 for "missing" and "not yours" so ticket ids cannot be probed.
  if (!row || row.user_id !== userId) throw new SupportError('Ticket not found.', 404, 'not_found');
  return row;
}

export async function signSupportFileUrl(env, id, now = Date.now()) {
  if (!env?.SESSION_SECRET) return '';
  const exp = Math.floor(now / 1000) + SUPPORT_FILE_URL_TTL_S;
  const sig = await signValue(`support-file:${id}:${exp}`, env.SESSION_SECRET);
  return `/api/support/file?id=${id}&exp=${exp}&sig=${sig}`;
}

export async function verifySupportFileSignature(env, { id, exp, sig }, now = Date.now()) {
  if (!env?.SESSION_SECRET || !isAttachmentId(id)) return false;
  const expires = Number(exp);
  if (!Number.isInteger(expires) || expires < Math.floor(now / 1000)) return false;
  if (expires > Math.floor(now / 1000) + SUPPORT_FILE_URL_TTL_S + 60) return false;
  const expected = await signValue(`support-file:${id}:${expires}`, env.SESSION_SECRET);
  const given = String(sig || '');
  if (given.length !== expected.length) return false;
  let diff = 0;
  for (let i = 0; i < expected.length; i += 1) diff |= expected.charCodeAt(i) ^ given.charCodeAt(i);
  return diff === 0;
}

function ticketSummary(row, viewer) {
  const view = {
    id: Number(row.id),
    number: Number(row.id),
    category: row.category,
    categoryLabel: supportCategoryLabel(row.category),
    subject: row.subject,
    status: row.status,
    statusLabel: supportStatusLabel(row.status),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    unread: Number(viewer === 'admin' ? row.admin_unread : row.user_unread) || 0
  };
  if (viewer === 'admin') {
    view.userId = row.user_id;
    view.userEmail = row.user_email || (String(row.user_id).includes('@') ? row.user_id : '');
  }
  return view;
}

async function getTicketView(env, ticketId, { viewer = 'user', row = null } = {}) {
  const ticket = row || (await loadTicketRow(env, ticketId));
  if (!ticket) throw new SupportError('Ticket not found.', 404, 'not_found');
  const [messages, attachments] = await Promise.all([
    env.DB.prepare('SELECT * FROM support_messages WHERE ticket_id = ? ORDER BY created_at ASC, rowid ASC')
      .bind(ticket.id)
      .all(),
    env.DB.prepare(
      'SELECT id, message_id, file_name, mime, kind, size FROM support_attachments WHERE ticket_id = ? AND message_id IS NOT NULL ORDER BY created_at ASC'
    )
      .bind(ticket.id)
      .all()
  ]);

  const byMessage = new Map();
  for (const file of attachments?.results || []) {
    const list = byMessage.get(file.message_id) || [];
    list.push({
      id: file.id,
      name: file.file_name,
      mime: file.mime,
      kind: file.kind,
      size: Number(file.size) || 0,
      url: await signSupportFileUrl(env, file.id)
    });
    byMessage.set(file.message_id, list);
  }

  return {
    ...ticketSummary(ticket, viewer),
    messages: (messages?.results || []).map((message) => ({
      id: message.id,
      role: message.author_role,
      author:
        message.author_role === 'admin'
          ? viewer === 'admin'
            ? `Support · ${message.author_id}`
            : 'LoginScout Support'
          : message.author_role === 'system'
            ? 'LoginScout'
            : viewer === 'admin'
              ? ticket.user_email || ticket.user_id
              : 'You',
      body: message.body,
      createdAt: message.created_at,
      attachments: byMessage.get(message.id) || []
    }))
  };
}

export async function listUserTickets(env, userId) {
  await ensureSupportTables(env);
  const rows = await env.DB.prepare('SELECT * FROM support_tickets WHERE user_id = ? ORDER BY updated_at DESC LIMIT 100')
    .bind(userId)
    .all();
  return (rows?.results || []).map((row) => ticketSummary(row, 'user'));
}

export async function userUnreadSummary(env, userId) {
  await ensureSupportTables(env);
  const [total, latest] = await Promise.all([
    env.DB.prepare('SELECT COALESCE(SUM(user_unread), 0) AS count FROM support_tickets WHERE user_id = ?')
      .bind(userId)
      .first(),
    env.DB.prepare(
      'SELECT id FROM support_tickets WHERE user_id = ? AND user_unread > 0 ORDER BY updated_at DESC LIMIT 1'
    )
      .bind(userId)
      .first()
  ]);
  return { unreadCount: Number(total?.count || 0), latestTicketId: latest ? Number(latest.id) : null };
}

export async function getUserTicket(env, userId, ticketId) {
  await ensureSupportTables(env);
  const row = await loadOwnedTicket(env, userId, ticketId);
  if (Number(row.user_unread)) {
    await env.DB.prepare('UPDATE support_tickets SET user_unread = 0 WHERE id = ?').bind(row.id).run();
    row.user_unread = 0;
  }
  return getTicketView(env, row.id, { viewer: 'user', row });
}

function messageBody(value, ids) {
  const body = cleanText(value, SUPPORT_LIMITS.body);
  if (!body && !ids.length) throw new SupportError('Write a message or attach a file.');
  return body;
}

export async function replyAsUser(env, user, { ticketId, body, attachmentIds } = {}) {
  await ensureSupportTables(env);
  const row = await loadOwnedTicket(env, user.userId, ticketId);
  if (row.status === 'closed') {
    throw new SupportError('This ticket is closed. Open a new ticket if you still need help.', 409, 'ticket_closed');
  }
  const ids = uniqueAttachmentIds(attachmentIds);
  const text = messageBody(body, ids);
  await assertClaimable(env, user.userId, ids);
  const now = nowIso();
  const messageId = crypto.randomUUID();
  // A customer reply puts the ticket back in the support queue.
  await env.DB.batch([
    env.DB.prepare(
      'INSERT INTO support_messages (id, ticket_id, author_role, author_id, body, created_at) VALUES (?, ?, ?, ?, ?, ?)'
    ).bind(messageId, row.id, 'user', user.userId, text, now),
    ...claimStatements(env, user.userId, ids, row.id, messageId),
    env.DB.prepare(
      `UPDATE support_tickets SET updated_at = ?, admin_unread = admin_unread + 1, user_unread = 0,
         status = CASE WHEN status IN ('waiting_customer', 'resolved') THEN 'open' ELSE status END
       WHERE id = ?`
    ).bind(now, row.id)
  ]);
  return getTicketView(env, row.id, { viewer: 'user' });
}

export function adminOwnerId(email) {
  return `admin:${normalizeUsername(email)}`;
}

export async function listTicketsForAdmin(env, { status = '', query = '', limit = 100, offset = 0 } = {}) {
  await ensureSupportTables(env);
  const where = [];
  const params = [];
  if (status === 'active') where.push("status NOT IN ('resolved', 'closed')");
  else if (isSupportStatus(status)) {
    where.push('status = ?');
    params.push(status);
  }
  const q = String(query || '').trim().toLowerCase().replace(/^#/, '');
  if (q) {
    where.push('(lower(user_id) LIKE ? OR lower(user_email) LIKE ? OR lower(subject) LIKE ? OR CAST(id AS TEXT) = ?)');
    params.push(`%${q}%`, `%${q}%`, `%${q}%`, q);
  }
  const take = Math.min(Math.max(Number(limit) || 100, 1), 250);
  const skip = Math.max(Number(offset) || 0, 0);
  const whereSql = where.length ? `WHERE ${where.join(' AND ')}` : '';
  const [rows, total, counts] = await Promise.all([
    env.DB.prepare(
      `SELECT * FROM support_tickets ${whereSql}
       ORDER BY admin_unread > 0 DESC, updated_at DESC LIMIT ? OFFSET ?`
    )
      .bind(...params, take, skip)
      .all(),
    env.DB.prepare(`SELECT COUNT(*) AS count FROM support_tickets ${whereSql}`).bind(...params).first(),
    env.DB.prepare('SELECT status, COUNT(*) AS count FROM support_tickets GROUP BY status').all()
  ]);
  const byStatus = Object.fromEntries((counts?.results || []).map((row) => [row.status, Number(row.count) || 0]));
  const all = Object.values(byStatus).reduce((sum, value) => sum + value, 0);
  return {
    tickets: (rows?.results || []).map((row) => ticketSummary(row, 'admin')),
    total: Number(total?.count || 0),
    counts: { ...byStatus, all, active: all - (byStatus.resolved || 0) - (byStatus.closed || 0) },
    unreadCount: await adminUnreadCount(env)
  };
}

export async function adminUnreadCount(env) {
  await ensureSupportTables(env);
  const row = await env.DB.prepare('SELECT COUNT(*) AS count FROM support_tickets WHERE admin_unread > 0').first();
  return Number(row?.count || 0);
}

export async function getTicketForAdmin(env, ticketId) {
  await ensureSupportTables(env);
  const row = await loadTicketRow(env, ticketId);
  if (!row) throw new SupportError('Ticket not found.', 404, 'not_found');
  if (Number(row.admin_unread)) {
    await env.DB.prepare('UPDATE support_tickets SET admin_unread = 0 WHERE id = ?').bind(row.id).run();
    row.admin_unread = 0;
  }
  return getTicketView(env, row.id, { viewer: 'admin', row });
}

function statusChangeStatement(env, ticketId, status, adminEmail, now) {
  return env.DB.prepare(
    'INSERT INTO support_messages (id, ticket_id, author_role, author_id, body, created_at) VALUES (?, ?, ?, ?, ?, ?)'
  ).bind(crypto.randomUUID(), ticketId, 'system', adminEmail, `Status changed to ${supportStatusLabel(status)}.`, now);
}

export async function replyAsAdmin(env, admin, { ticketId, body, attachmentIds, status } = {}) {
  await ensureSupportTables(env);
  const row = await loadTicketRow(env, ticketId);
  if (!row) throw new SupportError('Ticket not found.', 404, 'not_found');
  const ownerId = adminOwnerId(admin.email);
  const ids = uniqueAttachmentIds(attachmentIds);
  const text = messageBody(body, ids);
  const nextStatus = isSupportStatus(status) ? status : 'waiting_customer';
  await assertClaimable(env, ownerId, ids);
  const now = nowIso();
  const messageId = crypto.randomUUID();
  const statements = [
    env.DB.prepare(
      'INSERT INTO support_messages (id, ticket_id, author_role, author_id, body, created_at) VALUES (?, ?, ?, ?, ?, ?)'
    ).bind(messageId, row.id, 'admin', normalizeUsername(admin.email), text, now),
    ...claimStatements(env, ownerId, ids, row.id, messageId),
    env.DB.prepare(
      'UPDATE support_tickets SET updated_at = ?, status = ?, user_unread = user_unread + 1, admin_unread = 0 WHERE id = ?'
    ).bind(now, nextStatus, row.id)
  ];
  await env.DB.batch(statements);
  return getTicketView(env, row.id, { viewer: 'admin' });
}

export async function setTicketStatus(env, admin, { ticketId, status } = {}) {
  await ensureSupportTables(env);
  if (!isSupportStatus(status)) throw new SupportError('Unknown status.');
  const row = await loadTicketRow(env, ticketId);
  if (!row) throw new SupportError('Ticket not found.', 404, 'not_found');
  if (row.status !== status) {
    const now = nowIso();
    await env.DB.batch([
      statusChangeStatement(env, row.id, status, normalizeUsername(admin.email), now),
      env.DB.prepare('UPDATE support_tickets SET status = ?, updated_at = ? WHERE id = ?').bind(status, now, row.id)
    ]);
  }
  return getTicketView(env, row.id, { viewer: 'admin' });
}

/** Parse a single `Range: bytes=` header against a known size. */
export function parseByteRange(header, size) {
  if (!header) return null;
  const match = /^bytes=(\d*)-(\d*)$/.exec(String(header).trim());
  if (!match || (!match[1] && !match[2])) return { invalid: true };
  let start;
  let end;
  if (!match[1]) {
    start = Math.max(0, size - Number(match[2]));
    end = size - 1;
  } else {
    start = Number(match[1]);
    end = match[2] ? Math.min(Number(match[2]), size - 1) : size - 1;
  }
  if (start > end || start >= size) return { invalid: true };
  return { start, end: Math.min(end, start + MAX_RANGE_BYTES - 1) };
}

export async function loadAttachmentMeta(env, id) {
  await ensureSupportTables(env);
  if (!isAttachmentId(id)) return null;
  return env.DB.prepare(
    'SELECT id, file_name, mime, kind, size, chunk_count FROM support_attachments WHERE id = ? AND message_id IS NOT NULL'
  )
    .bind(id)
    .first();
}

/** Stream bytes [start, end] of an attachment, one D1 chunk per pull. */
export function attachmentStream(env, id, start, end) {
  let idx = Math.floor(start / SUPPORT_CHUNK_BYTES);
  const last = Math.floor(end / SUPPORT_CHUNK_BYTES);
  return new ReadableStream({
    async pull(controller) {
      if (idx > last) {
        controller.close();
        return;
      }
      const row = await env.DB.prepare('SELECT data FROM support_attachment_chunks WHERE attachment_id = ? AND idx = ?')
        .bind(id, idx)
        .first();
      if (!row) {
        controller.error(new Error('Attachment data is missing.'));
        return;
      }
      const bytes = base64ToBytes(row.data);
      const offset = idx * SUPPORT_CHUNK_BYTES;
      const from = Math.max(start - offset, 0);
      const to = Math.min(end - offset + 1, bytes.length);
      controller.enqueue(bytes.subarray(from, to));
      idx += 1;
    }
  });
}
