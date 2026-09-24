/**
 * Copy text to the clipboard. Tries the async Clipboard API, then falls back to
 * a hidden textarea + execCommand('copy') for embedded browsers, webviews, and
 * non-secure contexts where navigator.clipboard is missing or permission-blocked.
 * @param {string} text
 * @param {{ nav?: Navigator | any, doc?: Document | any }} [env]
 * @returns {Promise<boolean>} whether the copy succeeded
 */
export async function copyText(
  text,
  { nav = typeof navigator === 'undefined' ? null : navigator, doc = typeof document === 'undefined' ? null : document } = {}
) {
  const value = String(text ?? '');
  if (!value) return false;

  try {
    if (nav?.clipboard?.writeText) {
      await nav.clipboard.writeText(value);
      return true;
    }
  } catch {
    // Permission denied or not focused: fall through to the legacy path.
  }

  if (!doc?.body || typeof doc.execCommand !== 'function') return false;
  const area = doc.createElement('textarea');
  area.value = value;
  area.setAttribute('readonly', '');
  area.setAttribute('aria-hidden', 'true');
  area.style.position = 'fixed';
  area.style.top = '0';
  area.style.left = '0';
  area.style.opacity = '0';
  area.style.pointerEvents = 'none';
  const previousFocus = doc.activeElement;
  doc.body.appendChild(area);
  try {
    area.focus();
    area.select();
    area.setSelectionRange?.(0, value.length);
    return Boolean(doc.execCommand('copy'));
  } catch {
    return false;
  } finally {
    area.remove();
    previousFocus?.focus?.({ preventScroll: true });
  }
}
