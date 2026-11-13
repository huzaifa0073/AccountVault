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

/** https links in the message, for "click to verify" emails. */
function linksIn(html, text) {
  const found = new Set();
  for (const match of String(html || '').matchAll(/href\s*=\s*["'](https:\/\/[^"'\s]+)["']/gi)) found.add(match[1]);
  for (const match of String(text || '').matchAll(/https:\/\/[^\s<>"')\]]+/gi)) found.add(match[0]);
  return [...found]
    .map((link) => link.replace(/&amp;/g, '&'))
    .filter((link) => link.length <= 600)
    .slice(0, LINK_LIMIT);
}

function messageView(row) {
  const html = repairMojibake(row.body_html || '');
  const body = row.body_text
    ? repairMojibake(String(row.body_text)).slice(0, BODY_LIMIT)
    : extractReadableEmailBody(stripHtml(html), { maxLength: BODY_LIMIT });
  const subject = repairMojibake(decodeMimeEncodedWords(row.subject || ''));
  const code = extractVerificationCode(subject, body);
  return {
    id: row.id,
    from: String(row.from_addr || '').slice(0, 200),
    subject: subject.slice(0, 300),
    receivedAt: row.received_at,
    code: code == null ? null : String(code),
    links: linksIn(html, body),
    body
  };
}

function parseSince(value) {
  if (value === undefined || value === null || value === '') return '';
  const time = Date.parse(String(value));
  if (!Number.isFinite(time)) throw new VaultAccessError('since must be a date and time, e.g. 2026-11-13T10:00:00Z.', 'invalid_input');
  return new Date(time).toISOString();
}

async function recentMessages(env, address, userId, since, limit) {
  const { results } = await env.DB.prepare(
    `SELECT id, from_addr, subject, body_text, body_html, received_at
       FROM temp_mail_messages
      WHERE address = ? AND user_id = ? AND received_at > ?
      ORDER BY received_at DESC
      LIMIT ?`
  )
    .bind(address, userId, since, limit)
    .all();
  return results || [];
}

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/**
 * Recent messages in one of the user's inboxes (the open one when no address is given), each with
 * the verification code found in it and its links. With wait_seconds, waits for a message newer
 * than `since` (or than the call) to arrive.
 */
export async function readInbox(env, userId, input = {}) {
  const rows = await inboxRows(env, userId);
  const asked = input.address ? normalizeRecipientAddress(String(input.address)) : '';
  const inbox = asked ? rows.find((row) => row.address === asked) : rows[0];
  if (!inbox) {
    throw new VaultAccessError(
      asked
        ? 'That address is not one of this LoginScout account\'s temporary inboxes. Use list_inboxes.'
        : 'This LoginScout account has no temporary inbox yet. The user can create one in LoginScout under Temp mail.',
      'not_found'
    );
  }
  const limit = Math.min(Math.max(Number.parseInt(input.limit, 10) || MESSAGES_DEFAULT, 1), MESSAGES_MAX);
  const waitSeconds = Math.min(Math.max(Number(input.wait_seconds) || 0, 0), INBOX_WAIT_MAX_SECONDS);
  const startedAt = new Date().toISOString();
  const since = parseSince(input.since) || (waitSeconds ? startedAt : '');

  let messages = await recentMessages(env, inbox.address, userId, since, limit);
  const deadline = Date.now() + waitSeconds * 1000;
  while (!messages.length && Date.now() < deadline) {
    await sleep(Math.min(POLL_MS, Math.max(deadline - Date.now(), 0)));
    messages = await recentMessages(env, inbox.address, userId, since, limit);
  }
  return {
    inbox: inbox.address,
    checkedAt: new Date().toISOString(),
    messages: messages.map(messageView),
    ...(messages.length ? {} : { note: waitSeconds ? 'No new message arrived while waiting.' : 'No messages yet.' })
  };
}
