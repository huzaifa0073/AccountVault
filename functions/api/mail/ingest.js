import { json } from '../../_shared/auth.js';
import {
  ensureTempMailTables,
  extractEmailContent,
  extractVerificationCode,
  normalizeRecipientAddress,
  sanitizeEmailHtml,
  senderNameFromMessage,
  serializeAttachments,
  stripHtml
} from '../../_shared/temp-mail.js';
import { formatStoredSender } from '../../_shared/mail-sender.js';

function ingestSecret(env) {
  return String(env.MAIL_INGEST_SECRET || '').trim();
}

function authorized(request, env) {
  const expected = ingestSecret(env);
  if (!expected) return false;
  const header = request.headers.get('authorization') || '';
  const bearer = header.toLowerCase().startsWith('bearer ')
    ? header.slice(7).trim()
    : '';
  const alt = request.headers.get('x-mail-ingest-secret') || '';
  return bearer === expected || alt === expected;
}

/**
 * Cross-account bridge: Email Worker on the loginscout.com Cloudflare account
 * POSTs here so mail lands in the Login Scout D1 inbox on bluep0073.
 */
export async function onRequestPost({ request, env }) {
  if (!env.DB) return json({ error: 'Database is not configured.' }, 500);
  if (!ingestSecret(env)) {
    return json({ error: 'MAIL_INGEST_SECRET is not configured.' }, 503);
  }
  if (!authorized(request, env)) {
    return json({ error: 'Unauthorized.' }, 401);
  }

  let body = {};
  try {
    body = await request.json();
  } catch {
    return json({ error: 'Invalid JSON body.' }, 400);
  }

  const candidates = []
    .concat(body.to || [], body.recipients || [], body.address || [])
    .flatMap((entry) => String(entry || '').split(','))
    .map((entry) => normalizeRecipientAddress(entry))
    .filter(Boolean);

  const unique = [...new Set(candidates)];
  if (!unique.length) return json({ error: 'Missing recipient address.' }, 400);

  await ensureTempMailTables(env);

  let mailbox = null;
  for (const address of unique) {
    mailbox = await env.DB.prepare(
      `SELECT address, user_id, expires_at, kept, COALESCE(permanent, 0) AS permanent
       FROM temp_mailboxes WHERE address = ?`
    )
      .bind(address)
      .first();
    if (mailbox) break;
  }

  if (!mailbox) {
    return json({ error: 'Unknown mailbox.', tried: unique }, 404);
  }

  const expired = mailbox.expires_at < new Date().toISOString();
  if (expired && !Number(mailbox.kept) && !Number(mailbox.permanent)) {
    return json({ error: 'Mailbox expired.' }, 410);
  }

  const subject = String(body.subject || '(no subject)').slice(0, 300);
  const raw = String(body.raw || '');
  const fromAddress =
    normalizeRecipientAddress(body.from || body.fromAddr || '') || 'unknown';
  // The bridge sends a bare address; the display name lives in the raw From header.
  const fromName = senderNameFromMessage(raw, body.from || body.fromAddr || '');
  const fromAddr = formatStoredSender(fromName, fromAddress);

  let bodyText = '';
  let bodyHtml = '';
  let attachments = [];
  if (raw) {
    const extracted = extractEmailContent(raw, { maxTextLength: 8000, maxHtmlLength: 180000 });
    bodyText = extracted.text;
    bodyHtml = extracted.html;
    attachments = extracted.attachments || [];
  } else {
    bodyHtml = sanitizeEmailHtml(body.html || body.bodyHtml || '').slice(0, 180000);
    bodyText = String(body.text || body.bodyText || stripHtml(bodyHtml) || subject).slice(0, 8000);
  }

  if (!bodyText) bodyText = subject || '(empty message)';

  const code = body.code || extractVerificationCode(subject, bodyText) || null;
  const receivedAt = body.receivedAt || new Date().toISOString();
  const id = body.id || crypto.randomUUID();

  await env.DB.prepare(
    `INSERT INTO temp_mail_messages
      (id, address, user_id, from_addr, subject, body_text, body_html, code, received_at, attachments_json)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  )
    .bind(
      id,
      mailbox.address,
      mailbox.user_id,
      fromAddr,
      subject,
      bodyText,
      bodyHtml,
      code,
      receivedAt,
      serializeAttachments(attachments)
    )
    .run();

  return json({
    ok: true,
    address: mailbox.address,
    id,
    code
  });
}
