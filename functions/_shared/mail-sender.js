/**
 * Inbound sender storage. temp_mail_messages.from_addr keeps the display name
 * the sender used ("Epic Games <help@acct.epicgames.com>") so the inbox can
 * show a real name instead of a guess from the domain. API views split it
 * back apart: `from` stays a bare address (replies, search, admin tools) and
 * `fromName` carries the name.
 */

const MAX_SENDER_NAME_LENGTH = 80;

/**
 * Cleans a display name. Names that contain an address are dropped so a
 * sender can't show "support@yourbank.com" next to a different real address.
 * @param {unknown} value
 */
export function cleanSenderName(value) {
  const name = String(value ?? '')
    .replace(/^\s*"([\s\S]*)"\s*$/, '$1')
    .replace(/\\(.)/g, '$1')
    .replace(/[\u0000-\u001f\u007f<>"]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, MAX_SENDER_NAME_LENGTH)
    .trim();
  if (!name || name.includes('@')) return '';
  return name;
}

/**
 * @param {string} name
 * @param {string} address bare, already-normalised address
 */
export function formatStoredSender(name, address) {
  const addr = String(address || '').trim();
  const cleanName = cleanSenderName(name);
  if (!cleanName || !addr.includes('@') || cleanName.toLowerCase() === addr.toLowerCase()) return addr;
  return `${cleanName} <${addr}>`;
}

/** @param {unknown} stored a from_addr value, with or without a display name */
export function splitStoredSender(stored) {
  const raw = String(stored ?? '').trim();
  const match = raw.match(/^(.*?)\s*<([^<>\s]+@[^<>\s]+)>$/);
  if (match) return { name: cleanSenderName(match[1]), address: match[2].trim().toLowerCase() };
  return { name: '', address: raw };
}
