export const TEMP_MAIL_TTL_MS = 1000 * 60 * 60 * 24; // 24h default
export const TEMP_MAIL_KEEP_TTL_MS = 1000 * 60 * 60 * 24 * 90; // 90d for kept/account inboxes
export const DEFAULT_TEMP_MAIL_DOMAIN = 'privatesolution.org';

export function tempMailDomain(env) {
  return String(env.TEMP_MAIL_DOMAIN || DEFAULT_TEMP_MAIL_DOMAIN)
    .trim()
    .toLowerCase()
    .replace(/^@/, '');
}

export async function ensureTempMailTables(env) {
  if (!env.DB) throw new Error('D1 database binding DB is not configured.');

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
    )
  ]);

  // Backward-compatible column adds for older D1 rows.
  for (const statement of [
    'ALTER TABLE temp_mailboxes ADD COLUMN is_active INTEGER NOT NULL DEFAULT 0',
    'ALTER TABLE temp_mailboxes ADD COLUMN kept INTEGER NOT NULL DEFAULT 0',
    'ALTER TABLE temp_mailboxes ADD COLUMN label TEXT NOT NULL DEFAULT \'\''
  ]) {
    try {
      await env.DB.prepare(statement).run();
    } catch {
      // Column already exists.
    }
  }
}

export async function purgeExpiredTempMail(env) {
  const now = new Date().toISOString();
  // Never purge kept mailboxes; only expire disposable ones.
  await env.DB.prepare(
    `DELETE FROM temp_mail_messages
     WHERE address IN (
       SELECT address FROM temp_mailboxes
       WHERE expires_at < ? AND COALESCE(kept, 0) = 0
     )`
  )
    .bind(now)
    .run();
  await env.DB.prepare(
    `DELETE FROM temp_mailboxes
     WHERE expires_at < ? AND COALESCE(kept, 0) = 0`
  )
    .bind(now)
    .run();
}

function randomToken(length = 8) {
  const alphabet = 'abcdefghijklmnopqrstuvwxyz0123456789';
  const bytes = crypto.getRandomValues(new Uint8Array(length));
  return [...bytes].map((byte) => alphabet[byte % alphabet.length]).join('');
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

export function buildTempAddress(userId, env) {
  const domain = tempMailDomain(env);
  // Avoid '.' and '+' in the local-part: Epic/some signups reject those as sub-addressing.
  const local = `${localPartFromUserId(userId)}${randomToken(6)}`;
  return {
    localPart: local,
    address: `${local}@${domain}`,
    domain
  };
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
  const domain = tempMailDomain(env);
  return normalized.endsWith(`@${domain}`);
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

const HEADER_LINE_RE =
  /^(Received|Return-Path|ARC-|DKIM-|Authentication-|MIME-Version|Content-(Type|Transfer-Encoding|Disposition)|X-[\w-]+|From|To|Cc|Bcc|Reply-To|Subject|Date|Message-ID|Delivered-To|Feedback-ID|List-|Sender|Thread-):/i;

function looksLikeRawEmail(value) {
  const head = String(value || '').slice(0, 500);
  return /^(Received|Return-Path|ARC-|DKIM-|Authentication-|MIME-Version|Content-Type):/im.test(head);
}

/**
 * Pull readable text from raw MIME / stored message bodies.
 * Strips SMTP headers and multipart noise so the inbox UI stays clean.
 */
export function extractReadableEmailBody(raw, { code = null, maxLength = 4000 } = {}) {
  let value = String(raw || '').replace(/\r\n/g, '\n');
  if (!value.trim()) {
    return code ? `Your verification code is ${code}.` : '';
  }

  if (looksLikeRawEmail(value)) {
    const plainPart = value.match(
      /Content-Type:\s*text\/plain[^\n]*(?:\n(?![^\n]*Content-Type:)[^\n]*)*\n\n([\s\S]*?)(?=\n--|\nContent-Type:|$)/i
    );
    if (plainPart?.[1]) {
      value = plainPart[1];
    } else {
      const htmlPart = value.match(
        /Content-Type:\s*text\/html[^\n]*(?:\n(?![^\n]*Content-Type:)[^\n]*)*\n\n([\s\S]*?)(?=\n--|\nContent-Type:|$)/i
      );
      if (htmlPart?.[1]) {
        value = htmlPart[1];
      } else {
        const headerEnd = value.search(/\n\n/);
        if (headerEnd >= 0) value = value.slice(headerEnd + 2);
      }
    }
  }

  value = value
    .split('\n')
    .filter((line) => {
      const trimmed = line.trim();
      if (!trimmed) return true;
      if (/^--[-=_\w./]+--?$/.test(trimmed)) return false;
      if (HEADER_LINE_RE.test(trimmed)) return false;
      if (/^[A-Za-z0-9+/=]{48,}$/.test(trimmed)) return false;
      return true;
    })
    .join('\n');

  const cleaned = stripHtml(value)
    .replace(/\s+/g, ' ')
    .trim();

  if (!cleaned) {
    return code ? `Your verification code is ${code}.` : '';
  }

  return cleaned.slice(0, maxLength);
}

export function extractVerificationCode(subject = '', body = '') {
  const haystack = `${subject}\n${body}`;
  const labeled =
    haystack.match(
      /(?:verification|verify|security|login|one[-\s]?time|otp|pass\s*code|auth(?:entication)?)\s*(?:code|pin)?\s*(?:is|:)?\s*([0-9]{4,8})\b/i
    ) ||
    haystack.match(/\b(?:code|pin)\s*(?:is|:)?\s*([0-9]{4,8})\b/i);
  if (labeled?.[1]) return labeled[1];

  const standalone = haystack.match(/(?:^|\s)([0-9]{6})(?:\s|$)/);
  if (standalone?.[1]) return standalone[1];

  const fourToEight = haystack.match(/(?:^|\s)([0-9]{4,8})(?:\s|$)/);
  return fourToEight?.[1] || null;
}

export function mailboxPublicView(row, messages = []) {
  if (!row) return null;
  const latestWithCode = messages.find((message) => message.code);
  const latest = messages[0] || null;

  function publicMessage(message) {
    const body = extractReadableEmailBody(message.body_text, {
      code: message.code,
      maxLength: 4000
    });
    return {
      id: message.id,
      from: message.from_addr,
      subject: message.subject,
      code: message.code,
      receivedAt: message.received_at,
      preview: body.slice(0, 220),
      body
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
