import LogRocket from 'logrocket';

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
