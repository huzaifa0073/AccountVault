/**
 * Email bridge for loginscout.com when DNS lives on a different Cloudflare account
 * than Login Scout (Pages/D1/Worker).
 *
 * Deploy THIS worker on the Cloudflare account that owns loginscout.com,
 * then set Email Routing catch-all → this worker.
 *
 * It forwards mail to https://loginscout.com/api/mail/ingest (raw MIME preferred).
 */
async function readRawText(message) {
  try {
    if (message.raw) return await new Response(message.raw).text();
  } catch {
    // ignore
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

function normalizeAddress(value) {
  const raw = String(value || '')
    .trim()
    .toLowerCase();
  const match = raw.match(/<?\s*([a-z0-9._+-]+@[a-z0-9.-]+\.[a-z]{2,})\s*>?/i);
  return (match?.[1] || raw).toLowerCase();
}

function recipientCandidates(message) {
  const values = [
    message.to,
    headerValue(message, 'to'),
    headerValue(message, 'delivered-to'),
    headerValue(message, 'x-original-to'),
    headerValue(message, 'x-forwarded-to')
  ];
  const addresses = [];
  for (const value of values) {
    for (const part of String(value || '').split(',')) {
      const address = normalizeAddress(part);
      if (address) addresses.push(address);
    }
  }
  return [...new Set(addresses)];
}

export default {
  async email(message, env) {
    const ingestUrl = String(env.INGEST_URL || 'https://loginscout.com/api/mail/ingest').trim();
    const secret = String(env.MAIL_INGEST_SECRET || '').trim();
    if (!secret) {
      message.setReject('Bridge secret is not configured.');
      return;
    }

    const unique = recipientCandidates(message);
    if (!unique.length) {
      message.setReject('No recipient.');
      return;
    }

    const raw = await readRawText(message);
    const subject = headerValue(message, 'subject') || '(no subject)';
    const fromAddr = normalizeAddress(headerValue(message, 'from') || message.from || '') || 'unknown';

    const response = await fetch(ingestUrl, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        authorization: `Bearer ${secret}`
      },
      body: JSON.stringify({
        to: unique,
        from: fromAddr,
        subject,
        raw,
        receivedAt: new Date().toISOString()
      })
    });

    if (!response.ok) {
      const detail = await response.text().catch(() => '');
      console.error('ingest failed', response.status, detail.slice(0, 500));
      message.setReject(`Inbox bridge failed (${response.status}).`);
    }
  }
};
