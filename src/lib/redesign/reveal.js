/**
 * Progressive-enhancement reveal-on-scroll.
 *
 * CSS must keep the reveal target visible by default (opacity 1). This action
 * marks `<html>` with `rd-js` and adds `reveal-ready` only for nodes that are
 * still outside the viewport — the only state allowed to be opacity 0.
 * Nodes already on screen are shown synchronously so a cancelled animation
 * frame cannot leave them hidden. If the action is destroyed before a node
 * becomes visible, it is shown immediately.
 *
 * @param {HTMLElement} node
 * @param {{ threshold?: number, rootMargin?: string, fallbackMs?: number }} [options]
 */
export function reveal(node, options = {}) {
  const show = () => {
    node.classList.add('is-visible');
    node.classList.remove('reveal-ready');
  };

  if (prefersReducedMotion() || typeof IntersectionObserver === 'undefined') {
    show();
    return { destroy() {} };
  }

  markJsEnabled();

  const rect = node.getBoundingClientRect();
  const unmeasured = rect.width === 0 && rect.height === 0;
  const viewport = window.innerHeight || document.documentElement?.clientHeight || 0;
  // A 0-height viewport during early hydration must not hide content.
  const inView = unmeasured || viewport <= 0 || (rect.top < viewport && rect.bottom > 0);
  if (inView) {
    show();
    return { destroy() {} };
  }

  node.classList.add('reveal-ready');

  let settled = false;
  /** @type {IntersectionObserver} */
  let observer;
  /** @type {ReturnType<typeof setTimeout> | undefined} */
  let fallback;

  const finish = () => {
    if (settled) return;
    settled = true;
    show();
    observer?.disconnect();
    if (fallback) clearTimeout(fallback);
  };

  observer = new IntersectionObserver(
    (entries) => {
      if (entries.some((entry) => entry.isIntersecting)) finish();
    },
    {
      threshold: options.threshold ?? 0.12,
      rootMargin: options.rootMargin ?? '0px 0px -8% 0px'
    }
  );
  observer.observe(node);

  const fallbackMs = options.fallbackMs ?? 6000;
  if (fallbackMs > 0) fallback = setTimeout(finish, fallbackMs);

  return {
    destroy() {
      observer.disconnect();
      if (fallback) clearTimeout(fallback);
      if (!settled) show();
    }
  };
}

function markJsEnabled() {
  if (typeof document !== 'undefined' && document.documentElement) {
    document.documentElement.classList.add('rd-js');
  }
}

function prefersReducedMotion() {
  return (
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  );
}
