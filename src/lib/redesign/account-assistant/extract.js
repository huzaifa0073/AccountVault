/**
 * Client-side confirmation extractors. Codes and links are parsed in the browser
 * from inbox/SMS payloads the user already owns.
 */

const LABELED_DIGIT =
  /(?:verification|verify|confirm|activate|security|login|one[-\s]?time|otp|pass\s*code|auth(?:entication)?|two[-\s]?factor|2fa|code|pin)\s*(?:code|pin)?\s*(?:is|:)?\s*([0-9]{4,8})\b/i;
const LABELED_ALNUM =
  /(?:verification|verify|confirm|activate|otp|code|pin)\s*(?:code|pin)?\s*(?:is|:)?\s*([A-Z0-9]{4,8})\b/i;
const BARE_DIGIT = /(?:^|[\s:])([0-9]{6,8})(?:[\s.:]|$)/g;
const HREF_ATTR = /href\s*=\s*["']([^"']+)["']/gi;
const BARE_URL = /https?:\/\/[^\s<>"']+/gi;
const VERIFY_PATH = /verify|confirm|activate|validation|signin/i;
const CODE_STOPWORDS = new Set([
  'http',
  'https',
  'code',
  'codes',
  'verify',
  'verified',
  'confirm',
  'activate',
  'login',
  'signin',
  'signup'
]);

export function isLoginScoutInbox(email) {
  const value = String(email || '')
    .trim()
    .toLowerCase();
  return value.endsWith('@loginscout.com') || value.endsWith('@privatesolution.org');
}

export function isPlausibleDigitCode(value) {
  const code = String(value || '');
  if (!/^[0-9]{4,8}$/.test(code)) return false;
  if (/^(19|20)\d{2}$/.test(code)) return false;
  if (/^(0000|1234|123456|111111|000000)$/.test(code)) return false;
  return true;
}

export function isPlausibleAlphaCode(value) {
  const code = String(value || '').trim();
  if (!/^[A-Z0-9]{4,8}$/i.test(code)) return false;
  if (CODE_STOPWORDS.has(code.toLowerCase())) return false;
  if (/^(19|20)\d{2}$/.test(code)) return false;
  return true;
}

function haystackOf(subject, body, html = '') {
  return `${subject || ''}\n${body || ''}\n${String(html || '').replace(/<[^>]+>/g, ' ')}`;
}

export function extractVerificationCode(subject = '', body = '', html = '') {
  const haystack = haystackOf(subject, body, html);
  const labeledDigit = haystack.match(LABELED_DIGIT);
  if (labeledDigit?.[1] && isPlausibleDigitCode(labeledDigit[1])) return labeledDigit[1];

  const labeledAlpha = haystack.match(LABELED_ALNUM);
  if (labeledAlpha?.[1] && isPlausibleAlphaCode(labeledAlpha[1])) return String(labeledAlpha[1]);

  for (const match of haystack.matchAll(BARE_DIGIT)) {
    if (isPlausibleDigitCode(match[1])) return match[1];
  }
  return '';
}

export const MAX_VERIFICATION_URL_LENGTH = 2048;

export function parseHttpUrl(value) {
  const raw = String(value || '')
    .trim()
    .replace(/[),.;]+$/, '');
  if (!raw || raw.length > MAX_VERIFICATION_URL_LENGTH) return null;
  let parsed;
  try {
    parsed = new URL(raw);
  } catch {
    return null;
  }
  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return null;
  if (!parsed.hostname) return null;
  if (parsed.href.length > MAX_VERIFICATION_URL_LENGTH) return null;
  return parsed;
}

export function isHttpUrl(value) {
  return Boolean(parseHttpUrl(value));
}

export function extractHttpUrls(text = '', html = '') {
  const found = [];
  const seen = new Set();
  const add = (value) => {
    const parsed = parseHttpUrl(value);
    if (!parsed) return;
    const href = parsed.href;
    if (seen.has(href)) return;
    seen.add(href);
    found.push(href);
  };
  const blob = `${text || ''}\n${html || ''}`;
  for (const match of blob.matchAll(HREF_ATTR)) add(match[1]);
  for (const match of blob.matchAll(BARE_URL)) add(match[0]);
  return found;
}

export function hostnameOf(value) {
  const parsed = parseHttpUrl(value);
  if (parsed) return parsed.hostname.replace(/^www\./, '').toLowerCase();
  const email = String(value || '').toLowerCase();
  const match = email.match(/@([a-z0-9.-]+\.[a-z]{2,})/);
  if (match) return match[1].replace(/^www\./, '');
  return String(value || '')
    .replace(/^www\./, '')
    .toLowerCase();
}

function registrableHint(host) {
  const parts = String(host || '')
    .toLowerCase()
    .split('.')
    .filter(Boolean);
  if (parts.length < 2) return parts.join('.');
  return parts.slice(-2).join('.');
}

export function isLoginScoutHost(host) {
  const value = String(host || '')
    .replace(/^www\./, '')
    .toLowerCase();
  return value === 'loginscout.com' || value.endsWith('.loginscout.com');
}

export function sameSite(host, other) {
  const a = registrableHint(host);
  const b = registrableHint(other);
  return Boolean(a && b && a === b);
}

export function scoreVerificationLink(href, { sender = '', platformUrl = '' } = {}) {
  const parsed = parseHttpUrl(href);
  if (!parsed) return -1;
  const host = parsed.hostname.replace(/^www\./, '').toLowerCase();
  if (isLoginScoutHost(host)) return -1;
  const path = `${parsed.pathname}${parsed.search}`.toLowerCase();
  let score = 0;
  if (VERIFY_PATH.test(path) || VERIFY_PATH.test(host)) score += 4;
  const platformHost = hostnameOf(platformUrl);
  if (platformHost && sameSite(host, platformHost)) score += 3;
  const fromHost = hostnameOf(sender);
  if (fromHost && sameSite(host, fromHost)) score += 3;
  return score;
}

export function preferVerificationLink(urls, { sender = '', platformUrl = '' } = {}) {
  const ranked = (urls || [])
    .map((href) => ({ href, score: scoreVerificationLink(href, { sender, platformUrl }) }))
    .filter((item) => item.score >= 3)
    .sort((a, b) => b.score - a.score || a.href.localeCompare(b.href));
  return ranked[0]?.href || '';
}

export function extractFromMessage(message = {}, { platformUrl = '' } = {}) {
  const subject = message.subject || '';
  const body = message.body || message.body_text || message.text || '';
  const html = message.html || message.body_html || '';
  const sender = message.from || message.from_addr || message.sender || '';
  const code = extractVerificationCode(subject, body, html);
  const urls = extractHttpUrls(`${subject}\n${body}`, html);
  const link = preferVerificationLink(urls, { sender, platformUrl });
  return {
    code,
    link,
    urls: urls.filter((href) => isHttpUrl(href)),
    sender
  };
}

export function extractFromSms(order = {}) {
  const texts = [
    order.latestCode || '',
    order.latestSms?.code || '',
    order.latestSms?.text || '',
    ...((Array.isArray(order.sms) ? order.sms : []).flatMap((row) => [row?.code, row?.text]))
  ];
  for (const text of texts) {
    const direct = String(text || '').trim();
    if (isPlausibleDigitCode(direct) || (direct && isPlausibleAlphaCode(direct) && direct.length <= 8)) {
      if (isPlausibleDigitCode(direct) || isPlausibleAlphaCode(direct)) return direct;
    }
    const extracted = extractVerificationCode('', direct);
    if (extracted) return extracted;
  }
  return '';
}

export function extractWatchHit(messages = [], order = null, { platformUrl = '' } = {}) {
  let email = { code: '', link: '', sender: '' };
  for (const message of messages) {
    const next = extractFromMessage(message, { platformUrl });
    if (next.code || next.link) {
      email = next;
      break;
    }
  }
  const smsCode = order ? extractFromSms(order) : '';
  return {
    found: Boolean(email.code || email.link || smsCode),
    emailCode: email.code || '',
    smsCode,
    link: email.link || '',
    sender: email.sender || ''
  };
}
