/**
 * Cloudflare Email Worker for LoginScout temp + branded mail.
 * Bind this Worker as the Email Routing catch-all destination for
 * loginscout.com (new mints) and privatesolution.org (existing inboxes).
 */
import {
  ensureTempMailTables,
  extractEmailContent,
  extractVerificationCode,
  normalizeRecipientAddress,
  purgeExpiredTempMail,
  serializeAttachments,
  stripHtml
} from '../../../functions/_shared/temp-mail.js';

async function readRawText(message) {
  try {
    if (message.raw) {
      return await new Response(message.raw).text();
    }
  } catch {
    // Fall through to header-only parsing.
  }
  return '';
}

function headerValue(message, name) {
  try {
    return message.headers?.get?.(name) || '';
  } catch {
    return '';
  }
}

function recipientCandidates(message) {
  const values = [
    message.to,
    headerValue(message, 'to'),
    headerValue(message, 'delivered-to'),
    headerValue(message, 'x-original-to'),
    headerValue(message, 'x-forwarded-to'),
    headerValue(message, 'envelope-to')
  ];
  const addresses = [];
  for (const value of values) {
    for (const part of String(value || '').split(',')) {
      const address = normalizeRecipientAddress(part);
      if (address) addresses.push(address);
    }
  }
  return [...new Set(addresses)];
}

async function findMailbox(env, candidates) {
  for (const address of candidates) {
    const mailbox = await env.DB.prepare(
      `SELECT address, user_id, expires_at, kept, COALESCE(permanent, 0) AS permanent
       FROM temp_mailboxes WHERE address = ?`
    )
      .bind(address)
      .first();
    if (mailbox) return mailbox;
  }
  return null;
}

export default {
  async email(message, env) {
    try {
      if (!env.DB) {
        message.setReject('Temp mail storage is not configured.');
        return;
      }

      await ensureTempMailTables(env);
      await purgeExpiredTempMail(env);

      const uniqueCandidates = recipientCandidates(message);
      const mailbox = await findMailbox(env, uniqueCandidates);

      if (!mailbox) {
        message.setReject('Unknown temporary mailbox.');
        return;
      }

      const expired = mailbox.expires_at < new Date().toISOString();
      if (expired && !Number(mailbox.kept) && !Number(mailbox.permanent)) {
        message.setReject('Temporary mailbox expired.');
        return;
      }

      const raw = await readRawText(message);
      const subject = headerValue(message, 'subject') || '(no subject)';
      const fromAddr =
        normalizeRecipientAddress(headerValue(message, 'from') || message.from || '') || 'unknown';
      const extracted = extractEmailContent(raw, { maxTextLength: 8000, maxHtmlLength: 180000 });
      const bodyText = extracted.text || stripHtml(subject) || '(empty message)';
      const bodyHtml = extracted.html || '';
      const attachments = serializeAttachments(extracted.attachments || []);
      const code = extractVerificationCode(subject, bodyText);
      const receivedAt = new Date().toISOString();

      await env.DB.prepare(
        `INSERT INTO temp_mail_messages
          (id, address, user_id, from_addr, subject, body_text, body_html, code, received_at, attachments_json)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      )
        .bind(
          crypto.randomUUID(),
          mailbox.address,
          mailbox.user_id,
          fromAddr,
          String(subject).slice(0, 300),
          bodyText,
          bodyHtml,
          code,
          receivedAt,
          attachments
        )
        .run();
    } catch (err) {
      console.error('email ingest failed', err?.message || err);
      try {
        message.setReject('Temp mail ingest failed.');
      } catch {
        // Message may already be consumed.
      }
    }
  }
};
