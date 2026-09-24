/**
 * Support ticket constants shared by the Pages Functions API and the Svelte UI.
 * Keep this file dependency-free so both runtimes can import it.
 */

export const SUPPORT_CATEGORIES = Object.freeze([
  { value: 'bug', label: 'Bug / Technical issue' },
  { value: 'account', label: 'Account' },
  { value: 'billing', label: 'Billing' },
  { value: 'feature', label: 'Feature request' },
  { value: 'complaint', label: 'Complaint / Feedback' },
  { value: 'other', label: 'Other' }
]);

export const SUPPORT_STATUSES = Object.freeze([
  { value: 'open', label: 'Open', tone: 'ok' },
  { value: 'waiting_customer', label: 'Waiting for customer', tone: 'warn' },
  { value: 'in_progress', label: 'In progress', tone: 'neutral' },
  { value: 'resolved', label: 'Resolved', tone: 'ok' },
  { value: 'closed', label: 'Closed', tone: 'neutral' }
]);

/** Typical first-response time promised to customers ("We usually reply …"). */
export const SUPPORT_REPLY_TIME = 'within 24 hours';

const MB = 1024 * 1024;

export const SUPPORT_LIMITS = Object.freeze({
  subject: 140,
  body: 5000,
  attachmentsPerMessage: 5,
  imageBytes: 8 * MB,
  videoBytes: 25 * MB,
  fileBytes: 5 * MB
});

/** File picker hint only — the server re-validates every upload by content. */
export const SUPPORT_ACCEPT =
  'image/png,image/jpeg,image/webp,video/mp4,video/webm,video/quicktime,.txt,.log,.json,.csv,.har,.pdf';

export const SUPPORT_TEXT_EXTENSIONS = Object.freeze(['txt', 'log', 'json', 'csv', 'har']);

export function isSupportCategory(value) {
  return SUPPORT_CATEGORIES.some((category) => category.value === value);
}

export function isSupportStatus(value) {
  return SUPPORT_STATUSES.some((status) => status.value === value);
}

export function supportCategoryLabel(value) {
  return SUPPORT_CATEGORIES.find((category) => category.value === value)?.label || 'Other';
}

export function supportStatusLabel(value) {
  return SUPPORT_STATUSES.find((status) => status.value === value)?.label || 'Open';
}

export function supportStatusTone(value) {
  return SUPPORT_STATUSES.find((status) => status.value === value)?.tone || 'neutral';
}

/**
 * True while the customer is waiting on support: the ticket is still in the
 * support queue and the latest non-system message is the customer's.
 */
export function awaitingSupportReply(ticket) {
  if (!ticket || !['open', 'in_progress'].includes(ticket.status)) return false;
  const messages = (ticket.messages || []).filter((message) => message.role !== 'system');
  return messages[messages.length - 1]?.role === 'user';
}

export function fileExtension(name) {
  const match = /\.([a-z0-9]{1,8})$/i.exec(String(name || '').trim());
  return match ? match[1].toLowerCase() : '';
}

/**
 * Best-effort attachment kind from the browser-reported name/type. Used for
 * early client feedback; the server decides from the file bytes.
 * @returns {'image' | 'video' | 'file' | ''}
 */
export function guessAttachmentKind(name, type = '') {
  const mime = String(type || '').toLowerCase();
  const ext = fileExtension(name);
  if (['image/png', 'image/jpeg', 'image/webp'].includes(mime) || ['png', 'jpg', 'jpeg', 'webp'].includes(ext)) {
    return 'image';
  }
  if (['video/mp4', 'video/webm', 'video/quicktime'].includes(mime) || ['mp4', 'm4v', 'webm', 'mov'].includes(ext)) {
    return 'video';
  }
  if (mime === 'application/pdf' || ext === 'pdf' || SUPPORT_TEXT_EXTENSIONS.includes(ext)) return 'file';
  return '';
}

export function attachmentLimitFor(kind) {
  if (kind === 'image') return SUPPORT_LIMITS.imageBytes;
  if (kind === 'video') return SUPPORT_LIMITS.videoBytes;
  return SUPPORT_LIMITS.fileBytes;
}

export function formatBytes(bytes) {
  const value = Math.max(0, Number(bytes) || 0);
  if (value < 1024) return `${value} B`;
  if (value < MB) return `${Math.round(value / 1024)} KB`;
  return `${(value / MB).toFixed(value < 10 * MB ? 1 : 0)} MB`;
}

export function formatTicketNumber(id) {
  return `#${Number(id) || 0}`;
}
