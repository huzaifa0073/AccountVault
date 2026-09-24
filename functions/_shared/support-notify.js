import { supportCategoryLabel } from '../../src/lib/support-shared.js';

/**
 * Email the support team about new tickets and customer replies (Resend).
 * Override the inbox with SUPPORT_NOTIFY_EMAIL and the sender with
 * SUPPORT_FROM_EMAIL. Failures are recorded, never surfaced to customers.
 */

const DEFAULT_NOTIFY_EMAIL = 'loginscout3@gmail.com';
const DEFAULT_FROM = 'LoginScout Support <support@loginscout.com>';
const REPLY_THROTTLE_MS = 10 * 60 * 1000;
const SITE = 'https://loginscout.com';

export function supportNotifyAddress(env) {
  return String(env?.SUPPORT_NOTIFY_EMAIL || DEFAULT_NOTIFY_EMAIL).trim();
}

function escapeHtml(value) {
  return String(value ?? '').replace(/[&<>"']/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);
}

async function ensureNotifyTable(env) {
  await env.DB.prepare(
    `CREATE TABLE IF NOT EXISTS support_notifications (
      ticket_id INTEGER PRIMARY KEY,
      notified_at TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT '',
      error TEXT NOT NULL DEFAULT ''
    )`
  ).run();
}

export function buildSupportEmail({ ticket, kind, message, customer }) {
  const number = Number(ticket.id);
  const link = `${SITE}/admin/support?ticket=${number}`;
  const heading = kind === 'new' ? 'New support ticket' : 'Customer replied';
  const excerpt = String(message?.body || '').slice(0, 1500);
  const files = Number(message?.attachmentCount ?? message?.attachments?.length ?? 0);
  const category = supportCategoryLabel(ticket.category);
  const subject = `[Ticket #${number}] ${kind === 'new' ? 'New' : 'Reply'}: ${ticket.subject}`.slice(0, 180);
  const text = [
    `${heading} #${number}`,
    '',
    `From: ${customer || 'Unknown user'}`,
    `Category: ${category}`,
    `Subject: ${ticket.subject}`,
    '',
    excerpt || '(no message text)',
    files ? `\n${files} attachment${files === 1 ? '' : 's'} (view in the inbox)` : '',
    '',
    `Open and reply: ${link}`
  ].join('\n');
  const html = `<div style="font-family:system-ui,-apple-system,Segoe UI,sans-serif;font-size:14px;color:#111;max-width:560px">
  <p style="margin:0 0 4px;color:#666;font-size:12px;text-transform:uppercase;letter-spacing:.06em">${escapeHtml(heading)} · #${number}</p>
  <h2 style="margin:0 0 12px;font-size:18px">${escapeHtml(ticket.subject)}</h2>
  <p style="margin:0 0 12px;color:#444">From <strong>${escapeHtml(customer || 'Unknown user')}</strong> · ${escapeHtml(category)}</p>
  <div style="white-space:pre-wrap;border-left:3px solid #22c55e;padding:8px 12px;background:#f6f7f6;margin:0 0 12px">${escapeHtml(excerpt || '(no message text)')}</div>
  ${files ? `<p style="margin:0 0 12px;color:#444">${files} attachment${files === 1 ? '' : 's'} — view in the inbox.</p>` : ''}
  <p style="margin:16px 0"><a href="${link}" style="background:#22c55e;color:#08150b;padding:10px 16px;border-radius:999px;text-decoration:none;font-weight:600">Open ticket #${number}</a></p>
  <p style="margin:0;color:#888;font-size:12px">Reply from the LoginScout support inbox so the customer sees it in their thread.</p>
</div>`;
  return { subject, text, html };
}

/**
 * @param {{ ticket: any, kind: 'new' | 'reply', message: { body: string, attachmentCount?: number }, customer: string }} payload
 */
export async function notifySupportTeam(env, payload) {
  if (!env?.DB || !env?.RESEND_API_KEY) return { sent: false, reason: 'not_configured' };
  const to = supportNotifyAddress(env);
  if (!to) return { sent: false, reason: 'no_recipient' };
  await ensureNotifyTable(env);

  const ticketId = Number(payload.ticket?.id);
  if (payload.kind === 'reply') {
    const last = await env.DB.prepare('SELECT notified_at FROM support_notifications WHERE ticket_id = ?').bind(ticketId).first();
    if (last && Date.now() - Date.parse(last.notified_at) < REPLY_THROTTLE_MS) return { sent: false, reason: 'throttled' };
  }

  const email = buildSupportEmail(payload);
  let status = 'sent';
  let error = '';
  try {
    const response = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { 'content-type': 'application/json', authorization: `Bearer ${String(env.RESEND_API_KEY).trim()}` },
      body: JSON.stringify({ from: env.SUPPORT_FROM_EMAIL || DEFAULT_FROM, to: [to], ...email })
    });
    if (!response.ok) {
      status = 'failed';
      error = (await response.text().catch(() => '')).slice(0, 500) || `HTTP ${response.status}`;
    }
  } catch (err) {
    status = 'failed';
    error = String(err?.message || err).slice(0, 500);
  }
  await env.DB.prepare(
    `INSERT INTO support_notifications (ticket_id, notified_at, status, error) VALUES (?, ?, ?, ?)
     ON CONFLICT(ticket_id) DO UPDATE SET notified_at = excluded.notified_at, status = excluded.status, error = excluded.error`
  )
    .bind(ticketId, new Date().toISOString(), status, error)
    .run();
  return { sent: status === 'sent', error };
}
