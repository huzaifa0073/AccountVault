/**
 * Turn a free-form account note into display blocks for the account details
 * panel. Display only: the stored note is never rewritten, and every character
 * of the original text (emails included) is kept in the output parts.
 *
 * Block shapes:
 *   { type: 'field', label, parts }  — "Label: value" rows (Email:, Status:, ...)
 *   { type: 'text', parts }          — everything else, line breaks preserved
 * Part shapes: { text } | { email }
 */

const EMAIL_RE = /[A-Z0-9._%+-]+@[A-Z0-9-]+(?:\.[A-Z0-9-]+)*\.[A-Z]{2,}/gi;

/** A short leading label followed by a colon: "Backup email: x", "Outlook/Microsoft: y". */
const LABEL_RE = /^([A-Za-z][A-Za-z0-9 /&'()+.-]{0,31}?)\s*:\s*(.*)$/s;

/** Separators that may split one line into several labelled segments. */
const SEPARATOR_RE = /(\s+[-–—;|]\s+)/;

const MAX_LABEL_WORDS = 4;

/** @param {string} value */
function asLabel(value) {
  const match = LABEL_RE.exec(value.trim());
  if (!match) return null;
  const label = match[1].trim();
  const rest = match[2] ?? '';
  // URLs ("https://…") and times ("10:30") are not labels.
  if (/^\/\//.test(rest) || /^(https?|ftp|mailto)$/i.test(label)) return null;
  if (/^\d/.test(label)) return null;
  if (/\d$/.test(label) && /^\d/.test(rest)) return null;
  if (label.split(/\s+/).length > MAX_LABEL_WORDS) return null;
  if (!rest.trim()) return null;
  return { label, value: rest };
}

/** Drop a dangling separator such as the trailing " -" in "x@y.com -". */
function trimDangling(value) {
  return value.replace(/\s+[-–—;|]\s*$/, '').trim();
}

/**
 * @param {string} text
 * @returns {({ text: string } | { email: string })[]}
 */
export function splitEmails(text) {
  const parts = [];
  let last = 0;
  for (const match of String(text).matchAll(EMAIL_RE)) {
    if (match.index > last) parts.push({ text: text.slice(last, match.index) });
    parts.push({ email: match[0] });
    last = match.index + match[0].length;
  }
  if (last < text.length) parts.push({ text: text.slice(last) });
  return parts;
}

/** @param {string} text */
export function findEmails(text) {
  return [...new Set(String(text || '').match(EMAIL_RE) || [])];
}

/**
 * Split one line into segments, starting a new segment only where a separator
 * is followed by a label ("… grant - Outlook/Microsoft: …"). Other separators
 * stay inside the value ("a@b.com ; alphaomega67").
 * @param {string} line
 */
function segmentsOf(line) {
  const pieces = line.split(SEPARATOR_RE);
  const segments = [pieces[0]];
  for (let i = 1; i < pieces.length; i += 2) {
    const separator = pieces[i];
    const next = pieces[i + 1] ?? '';
    if (asLabel(next)) segments.push(next);
    else segments[segments.length - 1] += separator + next;
  }
  return segments.map((segment) => segment.trim()).filter(Boolean);
}

/**
 * @param {string} note
 * @returns {({ type: 'field', label: string, parts: ReturnType<typeof splitEmails> } | { type: 'text', parts: ReturnType<typeof splitEmails> })[]}
 */
export function formatNote(note) {
  const blocks = [];
  /** @type {string[]} */
  let textLines = [];

  const flushText = () => {
    const joined = textLines.join('\n').trim();
    if (joined) blocks.push({ type: 'text', parts: splitEmails(trimDangling(joined)) });
    textLines = [];
  };

  for (const rawLine of String(note || '').replace(/\r\n?/g, '\n').split('\n')) {
    if (!rawLine.trim()) {
      flushText();
      continue;
    }
    for (const segment of segmentsOf(rawLine)) {
      const field = asLabel(segment);
      if (field) {
        flushText();
        blocks.push({ type: 'field', label: field.label, parts: splitEmails(trimDangling(field.value)) });
      } else {
        textLines.push(segment);
      }
    }
  }
  flushText();
  return blocks;
}

/** True when a part list is exactly one email (rendered with a row-level copy button). */
export function isSingleEmail(parts) {
  const meaningful = parts.filter((part) => 'email' in part || part.text.trim());
  return meaningful.length === 1 && 'email' in meaningful[0];
}
