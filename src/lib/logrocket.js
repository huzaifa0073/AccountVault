import LogRocket from 'logrocket';
import { isAndroidApp } from '../app/android-app-mode.js';

// LogRocket is never started inside the Android app, so these calls skip it there too.

export function identifyVaultUser(username, traits = {}) {
  const id = String(username || '').trim().toLowerCase();
  if (!id || isAndroidApp()) return;
  LogRocket.identify(id, traits);
}

export function resetLogRocketSession() {
  if (isAndroidApp()) return;
  LogRocket.startNewSession();
}

export function trackProductEvent(name, properties = {}) {
  if (isAndroidApp()) return;
  try {
    LogRocket.track(name, properties);
  } catch (_) {
    /* Analytics must never interrupt a product action. */
  }
}
