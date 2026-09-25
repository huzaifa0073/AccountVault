import { writable } from 'svelte/store';

/**
 * Whether the "My number" sidebar item shows. It stays hidden until
 * /api/phone/status says the phone provider is configured, and stays hidden
 * if that check fails.
 */
export const privateNumberEnabled = writable(false);

let pending = null;

/** Loads the flag once per page load; a failed check is retried on the next call. */
export function loadPrivateNumberFlag(fetchImpl = globalThis.fetch) {
  if (!pending) {
    pending = Promise.resolve()
      .then(() => fetchImpl('/api/phone/status', { headers: { accept: 'application/json' } }))
      .then((response) => (response.ok ? response.json() : { enabled: false }))
      .then((data) => {
        const enabled = data?.enabled === true;
        privateNumberEnabled.set(enabled);
        return enabled;
      })
      .catch(() => {
        pending = null;
        return false;
      });
  }
  return pending;
}

/** Removes the "My number" item from the app nav unless the feature is enabled. */
export function visibleAppNav(nav, enabled) {
  const items = Array.isArray(nav) ? nav : [];
  return enabled ? items : items.filter((item) => item?.id !== 'number');
}
