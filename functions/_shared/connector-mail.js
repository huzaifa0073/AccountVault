/**
 * Temporary inboxes for the AI connector. An AI app can list the user's LoginScout inboxes and
 * read their recent messages, so it can pick up a verification code or sign-in link by itself
 * while it signs the user in somewhere. Mail is stored per user in D1 (temp-mail.js), not in the
 * encrypted vault, so no vault key is involved. Reading never marks messages as read.
 */
import { VaultAccessError } from './connector-vault.js';
import {
  decodeMimeEncodedWords,
  ensureTempMailTables,
  extractReadableEmailBody,
  extractVerificationCode,
  normalizeRecipientAddress,
  repairMojibake,
  stripHtml
} from './temp-mail.js';

const BODY_LIMIT = 3000;
/** Without `since`, a waiting read also returns mail from just before the call (the code may beat it). */
const WAIT_LOOK_BACK_MS = 2 * 60 * 1000;
const LINK_LIMIT = 10;
const MESSAGES_DEFAULT = 5;
const MESSAGES_MAX = 20;
/** read_inbox can wait this long for a new message (a code the AI just asked a site to send). */
export const INBOX_WAIT_MAX_SECONDS = 25;
const POLL_MS = 2500;

/** The user's own temporary inboxes, newest first, the one open in the app first. */
async function inboxRows(env, userId) {
  await ensureTempMailTables(env);
  const { results } = await env.DB.prepare(
    `SELECT address, label, created_at, expires_at, is_active
       FROM temp_mailboxes
      WHERE user_id = ? AND COALESCE(permanent, 0) = 0 AND (expires_at > ? OR COALESCE(kept, 0) = 1)
      ORDER BY COALESCE(is_active, 0) DESC, created_at DESC
      LIMIT 40`
  )
    .bind(userId, new Date().toISOString())
    .all();
  return results || [];
}

export async function listInboxes(env, userId) {
  const rows = await inboxRows(env, userId);
  return {
    inboxes: rows.map((row) => ({
      address: row.address,
      label: row.label || '',
      open: Boolean(row.is_active),
      createdAt: row.created_at,
      expiresAt: row.expires_at
    })),
    ...(rows.length
      ? {}
      : { note: 'No temporary inbox yet. The user can create one in LoginScout under Temp mail.' })
  };
}

/** https links in the message, for "click to verify" emails. Reads the whole text, not the cut body. */
function linksIn(html, text) {
  const found = new Set();
  for (const match of String(html || '').matchAll(/href\s*=\s*(?:["'](https:\/\/[^"'\s]+)["']|(https:\/\/[^\s>]+))/gi)) {
    found.add(match[1] || match[2]);
  }
  for (const match of String(text || '').matchAll(/https:\/\/[^\s<>"')\]]+/gi)) found.add(match[0].replace(/[.,;:!?]+$/, ''));
  return [...found]
    .map((link) =>
      link
        .replace(/&amp;|&#38;|&#x26;/gi, '&')
        .replace(/[.,;:!?]+$/, '')
    )
    .filter((link) => link.length <= 600)
    .slice(0, LINK_LIMIT);
}

/**
 * One email as the AI sees it. The body is written by whoever sent the email, so it is only
 * included when asked for, or when neither a code nor a link was found to work with.
 */
export function messageView(row, { includeBody = false, bodyLimit = BODY_LIMIT } = {}) {
  const html = repairMojibake(row.body_html || '');
  const fullText = row.body_text
    ? repairMojibake(String(row.body_text))
    : extractReadableEmailBody(stripHtml(html), { maxLength: Math.max(20000, bodyLimit) });
  const body = fullText.slice(0, bodyLimit);
  const subject = repairMojibake(decodeMimeEncodedWords(row.subject || ''));
  const code = extractVerificationCode(subject, body);
  const links = linksIn(html, fullText);
  return {
    id: row.id,
    from: String(row.from_addr || '').slice(0, 200),
    subject: subject.slice(0, 300),
    receivedAt: row.received_at,
    ...('read_at' in row ? { read: Boolean(row.read_at) } : {}),
    code: code == null ? null : String(code),
    links,
    ...(includeBody || (code == null && !links.length) ? { body } : {})
  };
}

function parseSince(value) {
  if (value === undefined || value === null || value === '') return '';
  const time = Date.parse(String(value));
  if (!Number.isFinite(time)) throw new VaultAccessError('since must be a date and time, e.g. 2026-11-13T10:00:00Z.', 'invalid_input');
  return new Date(time).toISOString();
}

/** Newest messages in one inbox after `since`. A null userId skips the owner check (admin mailbox keys). */
async function recentMessages(env, address, userId, since, limit, unreadOnly = false) {
  const owner = userId == null ? '' : ' AND user_id = ?';
  const unread = unreadOnly ? " AND (read_at IS NULL OR read_at = '')" : '';
  const { results } = await env.DB.prepare(
    `SELECT id, from_addr, subject, body_text, body_html, received_at, read_at
       FROM temp_mail_messages
      WHERE address = ?${owner}${unread} AND received_at > ?
      ORDER BY received_at DESC
      LIMIT ?`
  )
    .bind(...(userId == null ? [address, since, limit] : [address, userId, since, limit]))
    .all();
  return results || [];
}

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/**
 * Recent messages in one of the user's inboxes (the open one when no address is given), each with
 * the verification code found in it and its links. With wait_seconds, waits for a message newer
 * than `since` (or than two minutes before the call) to arrive, for at most `maxWaitMs`, and stops
 * as soon as `stillAllowed()` says the app was disconnected.
 */
export async function readInbox(env, userId, input = {}, { maxWaitMs = INBOX_WAIT_MAX_SECONDS * 1000, stillAllowed = async () => true } = {}) {
  const rows = await inboxRows(env, userId);
  const asked = input.address ? normalizeRecipientAddress(String(input.address)) : '';
  const now = new Date().toISOString();
  // The default is the inbox the app would open: the open one if it hasn't expired, else the newest live one.
  const live = rows.filter((row) => row.expires_at > now);
  const inbox = asked ? rows.find((row) => row.address === asked) : live.find((row) => row.is_active) || live[0] || rows[0];
  if (!inbox) {
    throw new VaultAccessError(
      asked
        ? 'That address is not one of this LoginScout account\'s temporary inboxes. Use list_inboxes.'
        : 'This LoginScout account has no temporary inbox yet. The user can create one in LoginScout under Temp mail.',
      'not_found'
    );
  }
  return readMessages(env, inbox.address, userId, input, { maxWaitMs, stillAllowed });
}

/**
 * The shared read behind read_inbox and the admin mailbox API: recent messages in `address`, each
 * with its code and links, optionally waiting for a new one. `userId` null reads any owner's mail,
 * so callers must have already decided the caller may read this address.
 */
export async function readMessages(env, address, userId, input = {}, { maxWaitMs = INBOX_WAIT_MAX_SECONDS * 1000, stillAllowed = async () => true } = {}) {
  const limit = Math.min(Math.max(Number.parseInt(input.limit, 10) || MESSAGES_DEFAULT, 1), MESSAGES_MAX);
  const waitMs = Math.min(Math.max(Number(input.wait_seconds) || 0, 0) * 1000, INBOX_WAIT_MAX_SECONDS * 1000, Math.max(maxWaitMs, 0));
  const since = parseSince(input.since) || (input.wait_seconds ? new Date(Date.now() - WAIT_LOOK_BACK_MS).toISOString() : '');
  const startedAt = Date.now();

  let messages = await recentMessages(env, address, userId, since, limit, Boolean(input.unread_only));
  const deadline = startedAt + waitMs;
  while (!messages.length && Date.now() < deadline) {
    await sleep(Math.min(POLL_MS, Math.max(deadline - Date.now(), 0)));
    if (!(await stillAllowed())) throw new VaultAccessError('This app was disconnected from LoginScout.', 'revoked');
    messages = await recentMessages(env, address, userId, since, limit, Boolean(input.unread_only));
  }
  return {
    inbox: address,
    checkedAt: new Date().toISOString(),
    waitedMs: Date.now() - startedAt,
    messages: messages.map((row) => messageView(row, { includeBody: Boolean(input.include_body) })),
    ...(messages.length ? {} : { note: waitMs ? 'No new message arrived while waiting.' : 'No messages yet.' })
  };
}
