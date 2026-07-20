import LogRocket from 'logrocket';

export function identifyVaultUser(username, traits = {}) {
  const id = String(username || '').trim().toLowerCase();
  if (!id) return;
  LogRocket.identify(id, traits);
}

export function resetLogRocketSession() {
  LogRocket.startNewSession();
}
