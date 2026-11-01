import { isAndroidApp } from '../app/android-app-mode.js';

/**
 * Product events (chat opened, ticket sent, ...) for LogRocket, without
 * importing LogRocket.
 *
 * The logrocket package injects its ~130 KB recorder the moment it is imported,
 * and only the vault (VaultAppProvider) ever starts a session. The chat widget
 * runs on every marketing page, so importing LogRocket here made every visitor
 * download a recorder that never recorded. Events now wait in this small queue
 * until the vault starts LogRocket and connects it.
 */

const MAX_PENDING = 50;

/** @type {{ track: (name: string, properties?: Record<string, unknown>) => void } | null} */
let sink = null;
/** @type {[string, Record<string, unknown>][]} */
const pending = [];

/**
 * @param {string} name
 * @param {Record<string, unknown>} [properties]
 */
export function trackProductEvent(name, properties = {}) {
  if (isAndroidApp()) return;
  if (!sink) {
    if (pending.length < MAX_PENDING) pending.push([name, properties]);
    return;
  }
  try {
    sink.track(name, properties);
  } catch (_) {
    /* Analytics must never interrupt a product action. */
  }
}

/**
 * Called by the vault right after LogRocket.init. Sends anything queued
 * before the session started, then tracks directly.
 * @param {{ track: (name: string, properties?: Record<string, unknown>) => void }} logRocket
 */
export function connectProductEvents(logRocket) {
  sink = logRocket;
  for (const [name, properties] of pending.splice(0)) {
    try {
      logRocket.track(name, properties);
    } catch (_) {
      /* ignore */
    }
  }
}

/** Test helper: number of events waiting for a session. */
export function pendingProductEventCount() {
  return pending.length;
}
