/*
  Marks <html data-keyboard> while a phone's on-screen keyboard is up, so the
  tab bar and Lilly's button step aside (like a native app) instead of riding
  above the keyboard and squeezing the screen.

  The page shrinks when the keyboard opens (interactive-widget=resizes-content
  on Android, the visual viewport on iOS). A field must also be focused, so a
  split-screen resize never counts as a keyboard.
*/

/** Smaller than any phone keyboard, larger than the address bar sliding away. */
const KEYBOARD_MIN = 150;

const TYPING_FIELD =
  'textarea, [contenteditable=""], [contenteditable="true"], input:not([type=checkbox], [type=radio], [type=button], [type=submit], [type=reset], [type=range], [type=color], [type=file], [type=image], [type=hidden])';

/** @param {Pick<Window, 'document' | 'innerWidth' | 'innerHeight' | 'visualViewport' | 'addEventListener' | 'removeEventListener'>} win */
export function installKeyboardFlag(win) {
  const root = win.document.documentElement;
  let width = 0;
  let fullHeight = 0;

  function update() {
    const viewport = win.visualViewport;
    // Undo pinch zoom so zooming in never reads as a keyboard.
    const height = viewport ? viewport.height * viewport.scale : win.innerHeight;
    if (win.innerWidth !== width) {
      // Rotated or resized: start measuring again.
      width = win.innerWidth;
      fullHeight = 0;
    }
    fullHeight = Math.max(fullHeight, height);
    const typing = Boolean(win.document.activeElement?.matches?.(TYPING_FIELD));
    const open = typing && fullHeight - height >= KEYBOARD_MIN;
    if (open !== root.hasAttribute('data-keyboard')) root.toggleAttribute('data-keyboard', open);
  }

  // focusout fires before focus lands on the next field; wait for it.
  const later = () => setTimeout(update, 0);
  win.visualViewport?.addEventListener('resize', update);
  win.addEventListener('resize', update);
  win.addEventListener('focusin', update);
  win.addEventListener('focusout', later);
  update();

  return () => {
    win.visualViewport?.removeEventListener('resize', update);
    win.removeEventListener('resize', update);
    win.removeEventListener('focusin', update);
    win.removeEventListener('focusout', later);
    root.removeAttribute('data-keyboard');
  };
}
