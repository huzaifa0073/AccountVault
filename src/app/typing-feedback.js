/** Optional typing strike / scale feedback for library editor inputs. */
export function createTypingFeedback() {
  const typingAnimations = new WeakMap();
  const typingGlyphAnimations = new WeakMap();
  const typingGlyphs = new WeakMap();
  const typingGlyphNodes = new Set();
  const reducedMotion =
    typeof window !== 'undefined' ? window.matchMedia('(prefers-reduced-motion: reduce)') : null;
  const textMeasureCanvas = typeof document !== 'undefined' ? document.createElement('canvas') : null;
  const textMeasureContext = textMeasureCanvas?.getContext('2d') ?? null;

  function positionTypingGlyph(field, glyph, character) {
    if (!(field instanceof HTMLInputElement) || !textMeasureContext) return false;

    const style = window.getComputedStyle(field);
    const rect = field.getBoundingClientRect();
    const caretIndex = field.selectionStart ?? field.value.length;
    const textBeforeCaret = field.value.slice(0, caretIndex);
    const letterSpacing = Number.parseFloat(style.letterSpacing) || 0;
    const paddingLeft = Number.parseFloat(style.paddingLeft) || 0;
    const paddingRight = Number.parseFloat(style.paddingRight) || 0;

    textMeasureContext.font = `${style.fontStyle} ${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
    const textWidth =
      textMeasureContext.measureText(textBeforeCaret).width +
      Math.max(0, textBeforeCaret.length - 1) * letterSpacing;
    const glyphWidth = textMeasureContext.measureText(character).width;
    const caretX = rect.left + paddingLeft + textWidth - field.scrollLeft;
    const glyphX = Math.min(
      Math.max(rect.left + paddingLeft, caretX - glyphWidth / 2),
      rect.right - paddingRight
    );

    glyph.style.left = `${glyphX}px`;
    glyph.style.top = `${rect.top + rect.height / 2}px`;
    glyph.style.fontFamily = style.fontFamily;
    glyph.style.fontSize = style.fontSize;
    glyph.style.fontWeight = style.fontWeight;
    glyph.style.letterSpacing = style.letterSpacing;
    return true;
  }

  function playTypingGlyph(field, event) {
    if (!(field instanceof HTMLInputElement) || event.inputType?.startsWith('delete')) return;

    const fieldType = (field.type || 'text').toLowerCase();
    if (!['text', 'email', 'password', 'url', 'tel', 'search'].includes(fieldType)) return;

    const insertedText = typeof event.data === 'string' ? event.data : '';
    const character = fieldType === 'password' ? '•' : insertedText.slice(-1);
    if (!character && insertedText !== ' ') return;

    let glyph = typingGlyphs.get(field);
    if (!glyph) {
      glyph = document.createElement('span');
      glyph.className = 'typing-strike';
      glyph.setAttribute('aria-hidden', 'true');
      document.body.appendChild(glyph);
      typingGlyphs.set(field, glyph);
      typingGlyphNodes.add(glyph);
    }

    glyph.textContent = character || '\u00a0';
    if (!positionTypingGlyph(field, glyph, character || ' ')) return;

    typingGlyphAnimations.get(glyph)?.cancel();
    const animation = glyph.animate(
      [
        { opacity: 0, transform: 'translate(-50%, -38%) scale(1.32)' },
        { opacity: 0.86, transform: 'translate(-50%, -50%) scale(1.04)', offset: 0.3 },
        { opacity: 0.38, transform: 'translate(-50%, -50%) scale(0.98)', offset: 0.68 },
        { opacity: 0, transform: 'translate(-50%, -50%) scale(1)' }
      ],
      {
        duration: 260,
        easing: 'cubic-bezier(0.16, 1, 0.3, 1)'
      }
    );
    typingGlyphAnimations.set(glyph, animation);
  }

  function onInput(event) {
    const field = event.target;
    if (
      !field.matches?.(
        '.library-add-panel input:not([type="file"]):not([type="checkbox"]):not([type="radio"]), .library-add-panel textarea, .library-editor input:not([type="file"]):not([type="checkbox"]):not([type="radio"]), .library-editor textarea'
      ) ||
      event.isComposing ||
      reducedMotion?.matches ||
      typeof field.animate !== 'function'
    ) {
      return;
    }

    typingAnimations.get(field)?.cancel();
    const animation = field.animate(
      [
        { transform: 'translateY(-1px) scale(1)' },
        {
          transform: event.inputType?.startsWith('delete')
            ? 'translateY(-1px) scale(0.998)'
            : 'translateY(-1px) scale(1.004)',
          offset: 0.42
        },
        { transform: 'translateY(-1px) scale(1)' }
      ],
      {
        duration: 150,
        easing: 'cubic-bezier(0.16, 1, 0.3, 1)'
      }
    );
    typingAnimations.set(field, animation);
    playTypingGlyph(field, event);
  }

  function destroy() {
    typingGlyphNodes.forEach((glyph) => glyph.remove());
    typingGlyphNodes.clear();
  }

  return { onInput, destroy };
}
