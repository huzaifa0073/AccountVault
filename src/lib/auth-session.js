import { writable } from 'svelte/store';
import { SESSION_AUTH_KEY, SESSION_PIN_KEY } from '../app/constants.js';

export const AUTH_SESSION_HINT_KEY = 'loginscout.auth-session.v1';

export const marketingAuth = writable({
  resolved: false,
  authenticated: false
});

let started = false;
let inflight = null;

function storageGet(store, key) {
  try {
    return store?.getItem?.(key) ?? null;
  } catch {
    return null;
  }
}

function storageSet(store, key, value) {
  try {
    if (value == null) store?.removeItem?.(key);
    else store?.setItem?.(key, value);
  } catch {
    /* Private mode should still render logged-out CTAs. */
  }
}

export function parseAuthSession(body) {
  const email = String(body?.email || '').trim();
  return {
    authenticated: Boolean(body?.authenticated && email),
    email: email || null,
    name: String(body?.name || '').trim() || null,
    picture: String(body?.picture || '').trim() || null,
    hasVault: typeof body?.hasVault === 'boolean' ? body.hasVault : null
  };
}

export function hasLocalVaultSession(storage = typeof sessionStorage === 'undefined' ? null : sessionStorage) {
  return Boolean(storageGet(storage, SESSION_AUTH_KEY) || storageGet(storage, SESSION_PIN_KEY));
}

export function readAuthHint(storage = typeof sessionStorage === 'undefined' ? null : sessionStorage) {
  return storageGet(storage, AUTH_SESSION_HINT_KEY) === '1';
}

export function writeAuthHint(authenticated, storage = typeof sessionStorage === 'undefined' ? null : sessionStorage) {
  storageSet(storage, AUTH_SESSION_HINT_KEY, authenticated ? '1' : null);
}

export function resolveMarketingAuth({ session = null, localVault = false, hint = false } = {}) {
  return Boolean(session?.authenticated || localVault || hint);
}

export function headerAuthButtons(authenticated) {
  if (authenticated) {
    return [{ href: '/app', label: 'My vault', variant: 'primary' }];
  }
  return [
    { href: '/login', label: 'Sign in', variant: 'ghost' },
    { href: '/signup', label: 'Create free vault', variant: 'primary' }
  ];
}

export function heroAuthButtons(authenticated) {
  if (authenticated) {
    return [{ href: '/app', label: 'Open dashboard', variant: 'primary' }];
  }
  return [
    { href: '/signup', label: 'Create free vault', variant: 'primary' },
    { href: '/login', label: 'Sign in', variant: 'ghost' }
  ];
}

/** Hero and header CTAs stay hidden until this answers, so a stalled request must give up. */
export const AUTH_SESSION_TIMEOUT_MS = 3500;

export async function fetchAuthSession(fetcher = fetch) {
  const response = await fetcher('/api/auth/session', {
    credentials: 'same-origin',
    cache: 'no-store',
    signal:
      typeof AbortSignal !== 'undefined' && typeof AbortSignal.timeout === 'function'
        ? AbortSignal.timeout(AUTH_SESSION_TIMEOUT_MS)
        : undefined
  });
  if (!response.ok) return parseAuthSession(null);
  return parseAuthSession(await response.json());
}

function applyOptimisticHint() {
  const authenticated = resolveMarketingAuth({
    localVault: hasLocalVaultSession(),
    hint: readAuthHint()
  });
  if (!authenticated) return;
  marketingAuth.update((current) =>
    current.resolved ? current : { resolved: false, authenticated: true }
  );
}

export async function refreshMarketingAuth(fetcher = fetch) {
  const localVault = hasLocalVaultSession();
  let session = parseAuthSession(null);
  try {
    session = await fetchAuthSession(fetcher);
  } catch {
    /* Marketing pages still render when Pages Functions are unavailable. */
  }
  const authenticated = resolveMarketingAuth({ session, localVault });
  writeAuthHint(authenticated);
  marketingAuth.set({ resolved: true, authenticated });
  return authenticated;
}

export function ensureMarketingAuth(fetcher = fetch) {
  if (typeof window === 'undefined') return Promise.resolve(false);
  applyOptimisticHint();
  if (started) return inflight || Promise.resolve(false);
  started = true;
  inflight = refreshMarketingAuth(fetcher);
  return inflight;
}

/** Test-only: reset the singleton so cases can load independently. */
export function resetMarketingAuth() {
  started = false;
  inflight = null;
  marketingAuth.set({ resolved: false, authenticated: false });
}
