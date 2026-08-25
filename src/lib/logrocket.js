import LogRocket from 'logrocket';

export function identifyVaultUser(username, traits = {}) {
  const id = String(username || '').trim().toLowerCase();
  if (!id) return;
  LogRocket.identify(id, traits);
}

export function resetLogRocketSession() {
  LogRocket.startNewSession();
}

export function trackProductEvent(name, properties = {}) {
  try {
    LogRocket.track(name, properties);
  } catch (_) {
    /* Analytics must never interrupt a product action. */
  }
}
