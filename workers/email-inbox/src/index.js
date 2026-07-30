/**
 * Cloudflare Email Worker for Account Vault temp mail.
 * Bind this Worker as the Email Routing catch-all destination for TEMP_MAIL_DOMAIN.
 */
import {
  ensureTempMailTables,
  extractEmailContent,
  extractVerificationCode,
  normalizeRecipientAddress,
  purgeExpiredTempMail,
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

export default {
  async email(message, env) {
    if (!env.DB) {
      message.setReject('Temp mail storage is not configured.');
      return;
    }

    await ensureTempMailTables(env);
    await purgeExpiredTempMail(env);

    const toHeader = headerValue(message, 'to') || message.to || '';
    const candidates = String(toHeader)
      .split(',')
      .map((part) => normalizeRecipientAddress(part))
      .filter(Boolean);

    if (message.to) {
      candidates.unshift(normalizeRecipientAddress(message.to));
    }

    const uniqueCandidates = [...new Set(candidates)];
    let mailbox = null;
    for (const address of uniqueCandidates) {
      mailbox = await env.DB.prepare(
        `SELECT address, user_id, expires_at, kept FROM temp_mailboxes WHERE address = ?`
      )
        .bind(address)
        .first();
      if (mailbox) break;
    }

    if (!mailbox) {
      message.setReject('Unknown temporary mailbox.');
      return;
    }

    const expired = mailbox.expires_at < new Date().toISOString();
    if (expired && !Number(mailbox.kept)) {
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
    const code = extractVerificationCode(subject, bodyText);
    const receivedAt = new Date().toISOString();

    await env.DB.prepare(
      `INSERT INTO temp_mail_messages
        (id, address, user_id, from_addr, subject, body_text, body_html, code, received_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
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
        receivedAt
      )
      .run();
  }
};
