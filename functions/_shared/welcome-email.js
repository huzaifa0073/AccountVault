/**
 * One-time welcome email after a Google user's first vault signup.
 * Uses the existing Resend key (RESEND_API_KEY) and a @loginscout.com sender.
 * Never throws to the signup path: callers fire-and-forget via waitUntil.
 *
 * Future marketing mail must call hasEmailOptOut before sending.
 */

import { base64UrlDecode, base64UrlEncode, normalizeUsername, signValue } from './auth.js';
import { PLAN_LIMITS } from './billing.js';
import { BURNER_MONTHLY_LIMITS } from './burner-quota.js';
import { EMAIL_REGEX } from './outbound-mail.js';
import { SCHEMA_KEYS, ensureSchema } from './schema-meta.js';
import { PREMIUM_YEARLY_TRIAL_DAYS, signupHrefFor } from '../../src/lib/redesign/pricing.js';

const decoder = new TextDecoder();

export const WELCOME_SCHEMA_VERSION = 1;
export const SITE = 'https://loginscout.com';
export const WELCOME_FROM = 'LoginScout <hello@loginscout.com>';
export const WELCOME_APP_URL = `${SITE}/app`;
export const YEARLY_CHECKOUT_PATH = signupHrefFor('premium', 'yearly');
export const YEARLY_CHECKOUT_URL = `${SITE}${YEARLY_CHECKOUT_PATH}`;
export const PREMIUM_ACCOUNT_LIMIT = PLAN_LIMITS.premium;
export const PREMIUM_BURNER_QUOTA = BURNER_MONTHLY_LIMITS.premium;
export const PREMIUM_TRIAL_DAYS = PREMIUM_YEARLY_TRIAL_DAYS;

/**
 * Public pages only say "Texas, USA" and explicitly do not publish a street
 * address. CAN-SPAM still wants a physical postal line in commercial mail.
 * Sending stays off until env.WELCOME_POSTAL_ADDRESS is a real street address.
 */
export const WELCOME_POSTAL_ADDRESS =
  '[PLACEHOLDER: LoginScout physical mailing address — Texas, USA. Replace with a street address before treating this as a legal postal line.]';

/** Exact env value that turns sending on. Anything else, including unset, is off. */
export const WELCOME_EMAIL_ENABLED_VALUE = 'true';

export function welcomeEmailEnabled(env) {
  return String(env?.WELCOME_EMAIL_ENABLED ?? '') === WELCOME_EMAIL_ENABLED_VALUE;
}

export function resolvedWelcomePostalAddress(env) {
  const fromEnv = String(env?.WELCOME_POSTAL_ADDRESS ?? '').trim();
  if (fromEnv) return fromEnv;
  return String(WELCOME_POSTAL_ADDRESS || '').trim();
}

export function isPlaceholderPostalAddress(value) {
  const addr = String(value || '').trim();
  if (!addr) return true;
  if (addr === WELCOME_POSTAL_ADDRESS) return true;
  if (/\[PLACEHOLDER:/i.test(addr)) return true;
  return false;
}

export function welcomePostalAddressReady(env) {
  return !isPlaceholderPostalAddress(resolvedWelcomePostalAddress(env));
}

const UNSUB_PURPOSE = 'email-unsub';

export async function ensureWelcomeEmailTables(env) {
  if (!env?.DB) return;
  return ensureSchema(env, SCHEMA_KEYS.welcome, WELCOME_SCHEMA_VERSION, () =>
    env.DB.batch([
      env.DB.prepare(`CREATE TABLE IF NOT EXISTS welcome_emails (
        user_id TEXT PRIMARY KEY,
        email TEXT NOT NULL,
        sent_at TEXT NOT NULL
      )`),
      env.DB.prepare(`CREATE TABLE IF NOT EXISTS email_opt_outs (
        user_id TEXT PRIMARY KEY,
        email TEXT NOT NULL,
        opted_out_at TEXT NOT NULL,
        source TEXT NOT NULL DEFAULT 'welcome'
      )`)
    ])
  );
}

function escapeHtml(value) {
  return String(value ?? '').replace(/[&<>"']/g, (char) =>
    ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]
  );
}

function timingSafeEqual(left, right) {
  const a = String(left || '');
  const b = String(right || '');
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i += 1) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

export async function signUnsubscribeToken(env, userId) {
  const secret = String(env?.SESSION_SECRET || '');
  const id = normalizeUsername(userId);
  if (!secret || !id) return '';
  const payload = base64UrlEncode(id);
  const signature = await signValue(`${UNSUB_PURPOSE}:${id}`, secret);
  return `${payload}.${signature}`;
}

export async function verifyUnsubscribeToken(env, token) {
  const secret = String(env?.SESSION_SECRET || '');
  const raw = String(token || '').trim();
  if (!secret || !raw.includes('.')) return null;
  const dot = raw.indexOf('.');
  const payload = raw.slice(0, dot);
  const signature = raw.slice(dot + 1);
  if (!payload || !signature) return null;
  let userId = '';
  try {
    userId = normalizeUsername(decoder.decode(base64UrlDecode(payload)));
  } catch {
    return null;
  }
  if (!userId) return null;
  const expected = await signValue(`${UNSUB_PURPOSE}:${userId}`, secret);
  if (!timingSafeEqual(signature, expected)) return null;
  return userId;
}

export function unsubscribeUrlFor(token) {
  return `${SITE}/api/email/unsubscribe?token=${encodeURIComponent(token)}`;
}

/**
 * @param {{ unsubscribeUrl: string, postalAddress?: string }} opts
 */
export function buildWelcomeEmail({ unsubscribeUrl, postalAddress = WELCOME_POSTAL_ADDRESS }) {
  const accounts = PREMIUM_ACCOUNT_LIMIT;
  const burners = PREMIUM_BURNER_QUOTA;
  const trialDays = PREMIUM_TRIAL_DAYS;
  const burnerLine = `${burners} burner number${burners === 1 ? '' : 's'} per month`;
  const firstAction = 'Add your first gaming login';
  const trialLabel = 'Start 3-day free trial';
  const postal = String(postalAddress || WELCOME_POSTAL_ADDRESS);

  const subject = 'Welcome to LoginScout';
  const text = [
    'Welcome to LoginScout.',
    '',
    'Your vault is ready. Keep the gaming logins you own — alts, recovery notes, and authenticator codes — in one private place.',
    '',
    `${firstAction}:`,
    WELCOME_APP_URL,
    '',
    'Premium adds:',
    `- Up to ${accounts} accounts`,
    '- Encrypted cloud sync',
    '- A private temp inbox',
    `- ${burnerLine}`,
    '',
    'Free vaults do not include a LoginScout-issued mailbox or burner SMS.',
    '',
    `${trialLabel}:`,
    YEARLY_CHECKOUT_URL,
    '',
    `The ${trialDays}-day free trial is on the yearly Premium plan only and asks for a card. Cancel before it ends to avoid being charged.`,
    '',
    'Unsubscribe from LoginScout emails:',
    unsubscribeUrl,
    '',
    postal
  ].join('\n');

  const html = `<div style="font-family:system-ui,-apple-system,Segoe UI,sans-serif;font-size:15px;line-height:1.5;color:#111;max-width:560px">
  <p style="margin:0 0 4px;color:#666;font-size:12px;text-transform:uppercase;letter-spacing:.06em">LoginScout</p>
  <h1 style="margin:0 0 16px;font-size:22px">Welcome to LoginScout</h1>
  <p style="margin:0 0 16px">Your vault is ready. Keep the gaming logins you own — alts, recovery notes, and authenticator codes — in one private place.</p>
  <p style="margin:20px 0 28px"><a href="${WELCOME_APP_URL}" style="background:#22c55e;color:#08150b;padding:12px 18px;border-radius:999px;text-decoration:none;font-weight:600;display:inline-block">${escapeHtml(firstAction)}</a></p>
  <p style="margin:0 0 8px;font-weight:600">Premium adds</p>
  <ul style="margin:0 0 16px;padding-left:20px">
    <li>Up to ${accounts} accounts</li>
    <li>Encrypted cloud sync</li>
    <li>A private temp inbox</li>
    <li>${escapeHtml(burnerLine)}</li>
  </ul>
  <p style="margin:0 0 16px;color:#444">Free vaults do not include a LoginScout-issued mailbox or burner SMS.</p>
  <p style="margin:20px 0 12px"><a href="${YEARLY_CHECKOUT_URL}" style="background:#111;color:#fff;padding:12px 18px;border-radius:999px;text-decoration:none;font-weight:600;display:inline-block">${escapeHtml(trialLabel)}</a></p>
  <p style="margin:0 0 24px;color:#444;font-size:13px">The ${trialDays}-day free trial is on the yearly Premium plan only and asks for a card. Cancel before it ends to avoid being charged.</p>
  <p style="margin:24px 0 0;padding-top:16px;border-top:1px solid #e2e8f0;color:#64748b;font-size:12px">
    <a href="${escapeHtml(unsubscribeUrl)}" style="color:#64748b">Unsubscribe</a> from LoginScout emails.<br>
    ${escapeHtml(postal)}
  </p>
</div>`;

  return { subject, text, html, firstAction, trialLabel };
}

export async function hasEmailOptOut(env, userId) {
  if (!env?.DB) return false;
  const id = normalizeUsername(userId);
  if (!id) return false;
  await ensureWelcomeEmailTables(env);
  const row = await env.DB.prepare('SELECT user_id FROM email_opt_outs WHERE user_id = ?').bind(id).first();
  return Boolean(row);
}

export async function recordEmailOptOut(env, userId, email = '', source = 'welcome') {
  const id = normalizeUsername(userId);
  if (!env?.DB || !id) return false;
  await ensureWelcomeEmailTables(env);
  const addr = EMAIL_REGEX.test(normalizeUsername(email)) ? normalizeUsername(email) : id;
  await env.DB.prepare(
    `INSERT INTO email_opt_outs (user_id, email, opted_out_at, source)
     VALUES (?, ?, ?, ?)
     ON CONFLICT(user_id) DO UPDATE SET
       email = excluded.email,
       opted_out_at = excluded.opted_out_at,
       source = excluded.source`
  )
    .bind(id, addr, new Date().toISOString(), String(source || 'welcome').slice(0, 40))
    .run();
  return true;
}

function outboundReady(env) {
  return Boolean(env?.RESEND_API_KEY || env?.OUTBOUND_EMAIL_TEST_MODE === '1' || env?.MOCK_OUTBOUND_SENDER);
}

/**
 * Insert-before-send. Returns true only for the caller that won the unique row.
 */
export async function claimWelcomeSend(env, userId, email) {
  const id = normalizeUsername(userId);
  const addr = normalizeUsername(email);
  const insert = await env.DB.prepare(
    `INSERT OR IGNORE INTO welcome_emails (user_id, email, sent_at) VALUES (?, ?, ?)`
  )
    .bind(id, addr, new Date().toISOString())
    .run();
  return Number(insert?.meta?.changes ?? 0) === 1;
}

async function deliverWelcome(env, { to, subject, text, html, unsubscribeUrl }) {
  if (env?.OUTBOUND_EMAIL_TEST_MODE === '1' || env?.MOCK_OUTBOUND_SENDER) {
    const payload = { from: WELCOME_FROM, to: [to], subject, text, html, unsubscribeUrl };
    if (typeof env.MOCK_OUTBOUND_SENDER === 'function') return env.MOCK_OUTBOUND_SENDER(payload);
    env._welcomeEmails = env._welcomeEmails || [];
    env._welcomeEmails.push(payload);
    return { ok: true, id: `mock_${crypto.randomUUID()}` };
  }

  const response = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      authorization: `Bearer ${String(env.RESEND_API_KEY).trim()}`
    },
    body: JSON.stringify({
      from: WELCOME_FROM,
      to: [to],
      subject,
      text,
      html,
      headers: [
        { name: 'List-Unsubscribe', value: `<${unsubscribeUrl}>` },
        { name: 'List-Unsubscribe-Post', value: 'List-Unsubscribe=One-Click' }
      ]
    })
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    const err = new Error(data?.message || `Resend error (${response.status})`);
    err.status = response.status;
    throw err;
  }
  return { ok: true, id: data.id || '' };
}

/**
 * Send the one-time Google welcome email. Safe to call concurrently or twice:
 * the unique welcome_emails row is claimed before Resend is contacted.
 * @returns {Promise<{ sent: boolean, reason?: string }>}
 */
export async function maybeSendWelcomeEmail(env, { userId, email, provider } = {}) {
  try {
    if (!env?.DB) return { sent: false, reason: 'no_db' };
    if (String(provider || '') !== 'google') return { sent: false, reason: 'not_google' };

    const id = normalizeUsername(userId);
    const to = normalizeUsername(email || userId);
    if (!id || !EMAIL_REGEX.test(to)) return { sent: false, reason: 'no_email' };
    if (!String(env?.SESSION_SECRET || '')) return { sent: false, reason: 'no_secret' };
    if (!welcomeEmailEnabled(env)) return { sent: false, reason: 'disabled' };
    if (!welcomePostalAddressReady(env)) return { sent: false, reason: 'no_postal_address' };
    if (!outboundReady(env)) return { sent: false, reason: 'not_configured' };

    await ensureWelcomeEmailTables(env);
    if (await hasEmailOptOut(env, id)) return { sent: false, reason: 'opted_out' };

    const claimed = await claimWelcomeSend(env, id, to);
    if (!claimed) return { sent: false, reason: 'already_sent' };

    const token = await signUnsubscribeToken(env, id);
    const unsub = unsubscribeUrlFor(token);
    const content = buildWelcomeEmail({
      unsubscribeUrl: unsub,
      postalAddress: resolvedWelcomePostalAddress(env)
    });
    await deliverWelcome(env, { to, unsubscribeUrl: unsub, ...content });
    return { sent: true };
  } catch (error) {
    console.error('welcome email failed', error?.message || error);
    return { sent: false, reason: 'error', error: String(error?.message || error) };
  }
}

/** Fire-and-forget. Signup must not await this. */
export function scheduleWelcomeEmail(waitUntil, env, payload) {
  const task = maybeSendWelcomeEmail(env, payload).catch((error) => {
    console.error('welcome email failed', error?.message || error);
    return { sent: false, reason: 'error' };
  });
  if (typeof waitUntil === 'function') waitUntil(task);
  return task;
}

export function unsubscribePage({ ok, already }) {
  const title = ok ? 'Unsubscribed' : 'Unsubscribe link invalid';
  const body = ok
    ? already
      ? 'You were already unsubscribed from LoginScout emails. You will not get marketing mail from us.'
      : 'You are unsubscribed from LoginScout emails. We will not send you marketing mail.'
    : 'This unsubscribe link is invalid. If you still receive LoginScout mail, forward it to hello@loginscout.com and we will opt you out.';
  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="robots" content="noindex">
  <title>${title} · LoginScout</title>
</head>
<body style="font-family:system-ui,-apple-system,Segoe UI,sans-serif;color:#111;max-width:40rem;margin:3rem auto;padding:0 1.25rem;line-height:1.5">
  <p style="color:#666;font-size:12px;text-transform:uppercase;letter-spacing:.06em">LoginScout</p>
  <h1 style="font-size:1.5rem">${title}</h1>
  <p>${body}</p>
  <p><a href="${SITE}">Back to loginscout.com</a></p>
</body>
</html>`;
}
