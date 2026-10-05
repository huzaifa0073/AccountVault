import { browser } from '$app/environment';
import { waitForHealthyPage } from './healthy-page.js';

const RELOAD_KEY = 'av-deploy-reload-at';
const MAX_RELOADS_WINDOW_MS = 20_000;
const MAX_RELOADS = 2;

function isStaleChunkError(reason) {
  const message = String(reason?.message || reason || '');
  return (
    message.includes('Failed to fetch dynamically imported module') ||
    message.includes('Importing a module script failed') ||
    message.includes('error loading dynamically imported module') ||
    message.includes('Expected a JavaScript-or-Wasm module script') ||
    message.includes('MIME type') ||
    message.includes('404') ||
    // Chromium sometimes surfaces missing hashed chunks this way.
    /Loading (chunk|CSS) .+ failed/i.test(message)
  );
}

let navigating = false;

/** Navigates (or reloads) only once the destination answers properly. */
export async function safeNavigate(href, { replace = false } = {}) {
  if (navigating) return;
  navigating = true;
  try {
    await waitForHealthyPage(href);
  } finally {
    if (replace) location.replace(href);
    else location.assign(href);
  }
}

/**
 * A new version was published. Never yank a page out from under someone who
 * is using it: reload quietly while the tab is in the background, and
 * otherwise let the next navigation pick the new version up.
 */
export function reloadWhenIdle() {
  if (!browser) return;
  const reload = () => void safeNavigate(location.href, { replace: true });
  if (document.visibilityState === 'hidden') {
    reload();
    return;
  }
  const onVisibility = () => {
    if (document.visibilityState !== 'hidden') return;
    document.removeEventListener('visibilitychange', onVisibility);
    reload();
  };
  document.addEventListener('visibilitychange', onVisibility);
}

function hardReload() {
  const url = new URL(location.href);
  url.searchParams.set('_av', Date.now().toString());
  // Drop hash so we don't restore a broken client route mid-boot.
  void safeNavigate(url.pathname + url.search, { replace: true });
}

function canReload() {
  try {
    const raw = sessionStorage.getItem(RELOAD_KEY);
    const parsed = raw ? JSON.parse(raw) : null;
    const now = Date.now();
    if (!parsed || !parsed.at || now - parsed.at > MAX_RELOADS_WINDOW_MS) {
      sessionStorage.setItem(RELOAD_KEY, JSON.stringify({ at: now, count: 1 }));
      return true;
    }
    if ((parsed.count || 0) >= MAX_RELOADS) return false;
    sessionStorage.setItem(
      RELOAD_KEY,
      JSON.stringify({ at: parsed.at, count: (parsed.count || 0) + 1 })
    );
    return true;
  } catch {
    return true;
  }
}

/** Hard-reload when a deploy invalidates hashed chunks still referenced by a stale tab. */
export function installDeployReload() {
  if (!browser) return;

  const reloadOnce = () => {
    if (!canReload()) return;
    hardReload();
  };

  window.addEventListener('unhandledrejection', (event) => {
    if (isStaleChunkError(event.reason)) {
      event.preventDefault();
      reloadOnce();
    }
  });

  window.addEventListener('error', (event) => {
    const target = event.target;
    if (
      target &&
      (target.tagName === 'SCRIPT' || target.tagName === 'LINK') &&
      typeof target.src === 'string' &&
      target.src.includes('/_app/immutable/')
    ) {
      reloadOnce();
      return;
    }
    if (isStaleChunkError(event.error) || isStaleChunkError(event.message)) {
      reloadOnce();
    }
  }, true);

  // Clear the guard after a successful boot so future deploys can reload again.
  window.setTimeout(() => {
    try {
      sessionStorage.removeItem(RELOAD_KEY);
    } catch {
      /* ignore */
    }
  }, 5000);

  // The cache-busting reload leaves ?_av= in the address bar; tidy it once booted.
  try {
    const url = new URL(location.href);
    if (url.searchParams.has('_av')) {
      url.searchParams.delete('_av');
      history.replaceState(history.state, '', url.pathname + url.search + url.hash);
    }
  } catch {
    /* cosmetic only */
  }
}
