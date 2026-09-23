import {
  formatOutboundEmail,
  isLoginScoutSender,
  normalizeRecipientAddress
} from './temp-mail.js';

export const EMAIL_REGEX = /^[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(?:\.[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?)+$/;

export const MAX_RECIPIENTS_TOTAL = 10;
export const MAX_ATTACHMENT_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB per file
export const MAX_TOTAL_ATTACHMENTS_BYTES = 10 * 1024 * 1024; // 10 MB total
export const BLOCKED_ATTACHMENT_EXTENSIONS = /\.(exe|bat|cmd|sh|vbs|scr|msi|ps1|com|pif)$/i;

export const HOURLY_SEND_LIMIT = 15;

export function parseRecipientsList(value) {
  if (Array.isArray(value)) {
    return value
      .flatMap((item) => String(item || '').split(','))
      .map((item) => normalizeRecipientAddress(item))
      .filter(Boolean);
  }
  if (typeof value === 'string') {
    return value
      .split(',')
      .map((item) => normalizeRecipientAddress(item))
      .filter(Boolean);
  }
  return [];
}

export function validateRecipients({ to, cc = [], bcc = [] }) {
  const toList = parseRecipientsList(to);
  const ccList = parseRecipientsList(cc);
  const bccList = parseRecipientsList(bcc);

  if (!toList.length) {
    return { ok: false, error: 'At least one recipient (To) is required.' };
  }

  const all = [...toList, ...ccList, ...bccList];
  if (all.length > MAX_RECIPIENTS_TOTAL) {
    return {
      ok: false,
      error: `Too many recipients. Maximum allowed is ${MAX_RECIPIENTS_TOTAL}.`
    };
  }

  for (const addr of all) {
    if (!EMAIL_REGEX.test(addr)) {
      return { ok: false, error: `Invalid email address: ${addr}` };
    }
  }

  return {
    ok: true,
    to: [...new Set(toList)],
    cc: [...new Set(ccList)],
    bcc: [...new Set(bccList)]
  };
}

export function validateAttachments(attachments = []) {
  if (!Array.isArray(attachments)) return { ok: true, attachments: [] };

  let totalBytes = 0;
  const valid = [];

  for (const item of attachments) {
    if (!item || typeof item !== 'object') continue;
    const name = String(item.name || item.filename || 'attachment').trim();
    if (BLOCKED_ATTACHMENT_EXTENSIONS.test(name)) {
      return {
        ok: false,
        error: `Executable or script attachments are not permitted: ${name}`
      };
    }

    const size = Number(item.size || 0);
    if (size > MAX_ATTACHMENT_SIZE_BYTES) {
      return {
        ok: false,
        error: `Attachment "${name}" exceeds the 5MB size limit.`
      };
    }

    totalBytes += size;
    if (totalBytes > MAX_TOTAL_ATTACHMENTS_BYTES) {
      return {
        ok: false,
        error: 'Total attachments exceed the 10MB limit.'
      };
    }

    valid.push({
      name,
      size,
      mime: String(item.mime || item.type || 'application/octet-stream').trim(),
      dataUrl: String(item.dataUrl || item.content || '').trim()
    });
  }

  return { ok: true, attachments: valid };
}

export async function ensureOutboundTables(env) {
  if (!env.DB) return;
  await env.DB.batch([
    env.DB.prepare(`CREATE TABLE IF NOT EXISTS temp_mail_sent (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      from_addr TEXT NOT NULL,
      to_addrs TEXT NOT NULL,
      cc_addrs TEXT NOT NULL DEFAULT '',
      bcc_addrs TEXT NOT NULL DEFAULT '',
      subject TEXT NOT NULL,
      body_text TEXT NOT NULL,
      body_html TEXT NOT NULL DEFAULT '',
      attachments_json TEXT NOT NULL DEFAULT '[]',
      status TEXT NOT NULL DEFAULT 'sent',
      provider TEXT NOT NULL DEFAULT '',
      provider_id TEXT NOT NULL DEFAULT '',
      sent_at TEXT NOT NULL
    )`),
    env.DB.prepare(
      `CREATE INDEX IF NOT EXISTS idx_temp_mail_sent_user ON temp_mail_sent(user_id, sent_at DESC)`
    ),
    env.DB.prepare(
      `CREATE INDEX IF NOT EXISTS idx_temp_mail_sent_from ON temp_mail_sent(from_addr, sent_at DESC)`
    )
  ]);
}

export function outboundProviderStatus(env) {
  if (env?.OUTBOUND_EMAIL_TEST_MODE === '1' || env?.MOCK_OUTBOUND_SENDER) {
    return {
      ready: true,
      provider: 'mock',
      senderDomain: 'loginscout.com',
      spfDkimStatus: 'test-environment'
    };
  }

  if (env?.RESEND_API_KEY) {
    return {
      ready: true,
      provider: 'resend',
      senderDomain: 'loginscout.com',
      spfDkimStatus: 'configured'
    };
  }

  if (env?.POSTMARK_SERVER_TOKEN || env?.POSTMARK_API_KEY) {
    return {
      ready: true,
      provider: 'postmark',
      senderDomain: 'loginscout.com',
      spfDkimStatus: 'configured'
    };
  }

  if (env?.SEND_EMAIL) {
    return {
      ready: true,
      provider: 'cloudflare-send-email',
      senderDomain: 'loginscout.com',
      spfDkimStatus: 'configured'
    };
  }

  return {
    ready: false,
    provider: null,
    senderDomain: 'loginscout.com',
    spfDkimStatus: 'unconfigured',
    reason:
      'Outbound email sending requires provider configuration (e.g. RESEND_API_KEY) and DNS records (SPF/DKIM/DMARC) for @loginscout.com.'
  };
}

async function checkSendingRateLimit(env, userId) {
  const oneHourAgo = new Date(Date.now() - 60 * 60 * 1000).toISOString();
  const row = await env.DB.prepare(
    `SELECT COUNT(*) AS count FROM temp_mail_sent WHERE user_id = ? AND sent_at > ?`
  )
    .bind(userId, oneHourAgo)
    .first();

  const count = Number(row?.count || 0);
  if (count >= HOURLY_SEND_LIMIT) {
    const error = new Error(
      `Sending limit reached (${HOURLY_SEND_LIMIT} messages/hour). Please wait before sending more emails.`
    );
    error.status = 429;
    error.code = 'rate_limit_exceeded';
    throw error;
  }
}

async function deliverViaProvider(env, { from, to, cc, bcc, subject, text, html, attachments }) {
  // Test/mock mode
  if (env?.OUTBOUND_EMAIL_TEST_MODE === '1' || env?.MOCK_OUTBOUND_SENDER) {
    return {
      ok: true,
      provider: 'mock',
      id: `mock_${crypto.randomUUID()}`
    };
  }

  // Resend API
  if (env?.RESEND_API_KEY) {
    const resendAttachments = (attachments || []).map((att) => {
      const base64Data = att.dataUrl.includes('base64,')
        ? att.dataUrl.split('base64,')[1]
        : att.dataUrl;
      return {
        filename: att.name,
        content: base64Data
      };
    });

    const body = {
      from,
      to,
      subject,
      text: text || undefined,
      html: html || undefined
    };
    if (cc?.length) body.cc = cc;
    if (bcc?.length) body.bcc = bcc;
    if (resendAttachments.length) body.attachments = resendAttachments;

    const response = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        authorization: `Bearer ${env.RESEND_API_KEY.trim()}`
      },
      body: JSON.stringify(body)
    });

    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
      const err = new Error(data?.message || `Resend error (${response.status})`);
      err.status = response.status;
      err.provider = 'resend';
      throw err;
    }

    return {
      ok: true,
      provider: 'resend',
      id: data.id || crypto.randomUUID()
    };
  }

  // Postmark API
  if (env?.POSTMARK_SERVER_TOKEN || env?.POSTMARK_API_KEY) {
    const token = (env.POSTMARK_SERVER_TOKEN || env.POSTMARK_API_KEY).trim();
    const postmarkAttachments = (attachments || []).map((att) => {
      const base64Data = att.dataUrl.includes('base64,')
        ? att.dataUrl.split('base64,')[1]
        : att.dataUrl;
      return {
        Name: att.name,
        Content: base64Data,
        ContentType: att.mime
      };
    });

    const body = {
      From: from,
      To: to.join(','),
      Subject: subject,
      TextBody: text || undefined,
      HtmlBody: html || undefined
    };
    if (cc?.length) body.Cc = cc.join(',');
    if (bcc?.length) body.Bcc = bcc.join(',');
    if (postmarkAttachments.length) body.Attachments = postmarkAttachments;

    const response = await fetch('https://api.postmarkapp.com/email', {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        'X-Postmark-Server-Token': token
      },
      body: JSON.stringify(body)
    });

    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
      const err = new Error(data?.Message || `Postmark error (${response.status})`);
      err.status = response.status;
      err.provider = 'postmark';
      throw err;
    }

    return {
      ok: true,
      provider: 'postmark',
      id: data.MessageID || crypto.randomUUID()
    };
  }

  // No provider configured
  const err = new Error(
    'Outbound email sending is not yet configured for @loginscout.com. An outbound provider API key (e.g. RESEND_API_KEY) and DNS verification (SPF/DKIM) must be added.'
  );
  err.status = 503;
  err.code = 'outbound_not_configured';
  throw err;
}

export async function sendOutboundEmail(env, userId, payload = {}) {
  await ensureOutboundTables(env);

  const rawFrom = normalizeRecipientAddress(payload.from || '');
  if (!rawFrom) {
    const err = new Error('Sender address (From) is required.');
    err.status = 400;
    throw err;
  }

  // 1. Verify user genuinely owns this sender address in temp_mailboxes
  const owned = await env.DB.prepare(
    `SELECT address, user_id FROM temp_mailboxes WHERE address = ? AND user_id = ?`
  )
    .bind(rawFrom, userId)
    .first();

  if (!owned) {
    const err = new Error('You can only send from an email address you own.');
    err.status = 403;
    err.code = 'mailbox_not_owned';
    throw err;
  }

  // 2. Validate recipients
  const recipientsValidation = validateRecipients({
    to: payload.to,
    cc: payload.cc,
    bcc: payload.bcc
  });
  if (!recipientsValidation.ok) {
    const err = new Error(recipientsValidation.error);
    err.status = 400;
    throw err;
  }

  // 3. Validate attachments
  const attachmentsValidation = validateAttachments(payload.attachments || []);
  if (!attachmentsValidation.ok) {
    const err = new Error(attachmentsValidation.error);
    err.status = 400;
    throw err;
  }

  // 4. Validate subject and body
  const subject = String(payload.subject || '').trim() || '(no subject)';
  const rawText = String(payload.text || payload.bodyText || '').trim();
  const rawHtml = String(payload.html || payload.bodyHtml || '').trim();

  if (!rawText && !rawHtml) {
    const err = new Error('Email body cannot be empty.');
    err.status = 400;
    throw err;
  }

  // 5. Check sending rate limit
  await checkSendingRateLimit(env, userId);

  // 6. Apply LoginScout footer branding
  const isReplyOrForward = Boolean(payload.isReplyOrForward);
  const { html: brandedHtml, text: brandedText } = formatOutboundEmail({
    html: rawHtml,
    text: rawText,
    from: rawFrom,
    isReplyOrForward,
    env
  });

  // 7. Deliver via approved outbound provider
  const deliveryResult = await deliverViaProvider(env, {
    from: rawFrom,
    to: recipientsValidation.to,
    cc: recipientsValidation.cc,
    bcc: recipientsValidation.bcc,
    subject,
    text: brandedText,
    html: brandedHtml,
    attachments: attachmentsValidation.attachments
  });

  // 8. Persist sent email to D1 for sent history
  const id = crypto.randomUUID();
  const sentAt = new Date().toISOString();
  await env.DB.prepare(
    `INSERT INTO temp_mail_sent
      (id, user_id, from_addr, to_addrs, cc_addrs, bcc_addrs, subject, body_text, body_html, attachments_json, status, provider, provider_id, sent_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'sent', ?, ?, ?)`
  )
    .bind(
      id,
      userId,
      rawFrom,
      recipientsValidation.to.join(', '),
      recipientsValidation.cc.join(', '),
      recipientsValidation.bcc.join(', '),
      subject,
      brandedText,
      brandedHtml,
      JSON.stringify(
        attachmentsValidation.attachments.map((a) => ({
          name: a.name,
          size: a.size,
          mime: a.mime
        }))
      ),
      deliveryResult.provider || '',
      deliveryResult.id || '',
      sentAt
    )
    .run();

  return {
    ok: true,
    id,
    sentAt,
    from: rawFrom,
    to: recipientsValidation.to,
    subject,
    message: 'Message sent'
  };
}

export async function listSentMessages(env, userId, fromAddress, limit = 40, offset = 0) {
  await ensureOutboundTables(env);
  const take = Math.min(Math.max(Number(limit) || 40, 1), 100);
  const skip = Math.min(Math.max(Math.trunc(Number(offset) || 0), 0), 1000000);

  const { results } = await env.DB.prepare(
    `SELECT id, user_id, from_addr, to_addrs, cc_addrs, bcc_addrs, subject, body_text, body_html, attachments_json, status, sent_at
     FROM temp_mail_sent
     WHERE user_id = ? AND from_addr = ?
     ORDER BY sent_at DESC
     LIMIT ? OFFSET ?`
  )
    .bind(userId, fromAddress, take, skip)
    .all();

  return (results || []).map((row) => ({
    id: row.id,
    from: row.from_addr,
    to: row.to_addrs,
    cc: row.cc_addrs || '',
    bcc: row.bcc_addrs || '',
    subject: row.subject,
    body: row.body_text,
    html: row.body_html,
    sentAt: row.sent_at,
    status: row.status,
    attachments: (() => {
      try {
        return JSON.parse(row.attachments_json || '[]');
      } catch {
        return [];
      }
    })()
  }));
}
