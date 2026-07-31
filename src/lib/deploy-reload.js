import { browser } from '$app/environment';

const RELOAD_KEY = 'av-deploy-reload';

function isStaleChunkError(reason) {
  const message = String(reason?.message || reason || '');
  return (
    message.includes('Failed to fetch dynamically imported module') ||
    message.includes('Importing a module script failed') ||
    message.includes('error loading dynamically imported module') ||
    message.includes('Expected a JavaScript-or-Wasm module script') ||
    message.includes('MIME type')
  );
}

function hardReload() {
  const url = new URL(location.href);
  url.searchParams.set('_av', Date.now().toString());
  location.replace(url.pathname + url.search + url.hash);
}

/** One hard reload when a deploy invalidates hashed chunks still referenced by a stale tab. */
export function installDeployReload() {
  if (!browser) return;

  const reloadOnce = () => {
    try {
      if (sessionStorage.getItem(RELOAD_KEY) === '1') return;
      sessionStorage.setItem(RELOAD_KEY, '1');
    } catch {
      // sessionStorage may be blocked; still attempt a single reload.
    }
    hardReload();
  };

  window.addEventListener('unhandledrejection', (event) => {
    if (isStaleChunkError(event.reason)) {
      event.preventDefault();
      reloadOnce();
    }
  });

  window.addEventListener('error', (event) => {
    if (isStaleChunkError(event.error) || isStaleChunkError(event.message)) {
      reloadOnce();
    }
  });

  // Clear the guard after a successful boot so future deploys can reload again.
  window.setTimeout(() => {
    try {
      sessionStorage.removeItem(RELOAD_KEY);
    } catch {
      /* ignore */
    }
  }, 4000);
}
