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

// Product events live in product-events.js so marketing pages can send them
// without importing (and downloading) LogRocket.
export { trackProductEvent } from './product-events.js';
