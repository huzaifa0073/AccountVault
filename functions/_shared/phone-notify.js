import { EMAIL_REGEX } from './outbound-mail.js';

/**
 * Emails a user when a text arrives on their private number (Resend).
 * The email never contains the message itself: it only says a text arrived
 * and links to the inbox. At most one email per line every 10 minutes.
 */

const ALERT_THROTTLE_MS = 10 * 60 * 1000;
const DEFAULT_FROM = 'LoginScout <alerts@loginscout.com>';
const SITE = 'https://loginscout.com';

export function buildNewTextEmail({ lineDisplay, fromNumber }) {
  const lastDigits = String(fromNumber || '').replace(/\D/g, '').slice(-4);
  const sender = lastDigits ? `a number ending in ${lastDigits}` : 'a new sender';
  const link = `${SITE}/app/number`;
  const subject = `New text on your LoginScout number ${lineDisplay}`.slice(0, 180);
  const text = [
    `You got a new text from ${sender} on ${lineDisplay}.`,
    '',
    `Read it in LoginScout: ${link}`,
    '',
    'For your privacy, we never put the message in this email.'
  ].join('\n');
  const html = `<div style="font-family:system-ui,-apple-system,Segoe UI,sans-serif;font-size:14px;color:#111;max-width:520px">
  <p style="margin:0 0 12px">You got a new text from <strong>${sender}</strong> on <strong>${lineDisplay}</strong>.</p>
  <p style="margin:16px 0"><a href="${link}" style="background:#22c55e;color:#08150b;padding:10px 16px;border-radius:999px;text-decoration:none;font-weight:600">Open your inbox</a></p>
  <p style="margin:0;color:#888;font-size:12px">For your privacy, we never put the message in this email.</p>
</div>`;
  return { subject, text, html };
}

/**
 * @param {Record<string, any>} env
 * @param {{ id: string, user_id: string, phone_number: string }} line
 * @param {{ from: string }} message
 * @param {string} lineDisplay
 */
export async function notifyNewText(env, line, message, lineDisplay) {
  if (!env?.DB || !env?.RESEND_API_KEY) return { sent: false, reason: 'not_configured' };
  const to = String(line?.user_id || '').trim();
  if (!EMAIL_REGEX.test(to)) return { sent: false, reason: 'no_email' };

  const now = new Date();
  const cutoff = new Date(now.getTime() - ALERT_THROTTLE_MS).toISOString();
  const claimed = await env.DB.prepare(
    `UPDATE phone_lines SET last_alert_at = ?
     WHERE id = ? AND (last_alert_at IS NULL OR last_alert_at < ?)`
  )
    .bind(now.toISOString(), line.id, cutoff)
    .run();
  if (!Number(claimed?.meta?.changes || 0)) return { sent: false, reason: 'throttled' };

  try {
    const response = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { 'content-type': 'application/json', authorization: `Bearer ${String(env.RESEND_API_KEY).trim()}` },
      body: JSON.stringify({
        from: env.PHONE_ALERT_FROM_EMAIL || DEFAULT_FROM,
        to: [to],
        ...buildNewTextEmail({ lineDisplay, fromNumber: message?.from })
      })
    });
    return { sent: response.ok };
  } catch {
    return { sent: false, reason: 'send_failed' };
  }
}
