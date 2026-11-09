/**
 * The extension's link to a LoginScout vault.
 *
 * Two ways in:
 * - "site": the browser is signed in on loginscout.com (Google, Apple, Discord or
 *   Microsoft). The session cookie authorises every call and the server hands
 *   out the vault key, so there is nothing to set up.
 * - "pin": a username + 4-digit PIN vault. The PIN-derived key and the PIN
 *   verifier live in chrome.storage.session (memory only, gone when the browser
 *   closes). The PIN itself is never stored.
 */
import { authHashFor, base64ToBytes, bytesToBase64, decryptVault, encryptVault } from '../../../src/app/crypto.js';
import { normalizeVaultPayload } from '../../../src/app/accounts.js';
import { api, ApiError } from './api.js';

const SITE_SESSION_TTL_MS = 60_000;
const VAULT_TTL_MS = 60_000;
const PLAN_TTL_MS = 5 * 60_000;
const PBKDF2_ITERATIONS = 250000;

export class NotReadyError extends Error {
  constructor(state, message) {
    super(message);
    this.state = state;
  }
}

let siteSessionCache = { at: 0, value: null };
let vaultCache = null;
let planCache = { owner: '', at: 0, value: null };
let writeQueue = Promise.resolve();

async function local(key) {
  return (await chrome.storage.local.get(key))[key];
}

async function session(key) {
  return (await chrome.storage.session.get(key))[key];
}

function forgetCaches() {
  siteSessionCache = { at: 0, value: null };
  vaultCache = null;
  planCache = { owner: '', at: 0, value: null };
}

async function siteSession({ fresh = false } = {}) {
  if (!fresh && siteSessionCache.value && Date.now() - siteSessionCache.at < SITE_SESSION_TTL_MS) {
    return siteSessionCache.value;
  }
  const value = await api('/api/auth/session');
  siteSessionCache = { at: Date.now(), value };
  return value;
}

/**
 * Where the connection stands: ready | locked | signed_out | needs_vault | offline.
 * Never throws.
 */
export async function connectionStatus({ fresh = false } = {}) {
  const pinVault = await local('pinVault');
  if (pinVault?.username) {
    const secret = await session('pinSecret');
    if (secret?.username !== pinVault.username) return { state: 'locked', mode: 'pin', label: pinVault.username };
    return { state: 'ready', mode: 'pin', label: pinVault.username };
  }

  let site;
  try {
    site = await siteSession({ fresh });
  } catch (error) {
    return { state: 'offline', message: error.message };
  }
  if (!site?.authenticated || !site.email) return { state: 'signed_out' };
  if (site.hasVault === false) return { state: 'needs_vault', mode: 'site', label: site.email };
  return { state: 'ready', mode: 'site', label: site.email, name: site.name || '', picture: site.picture || '' };
}

const NOT_READY_MESSAGES = {
  locked: 'Unlock LoginScout to use your vault.',
  signed_out: 'Sign in to LoginScout to use your vault.',
  needs_vault: 'Open LoginScout once to finish setting up your vault.',
  needs_migration: 'Open LoginScout once to finish updating your vault.',
  offline: 'LoginScout is not reachable right now.'
};

async function context() {
  const status = await connectionStatus();
  if (status.state !== 'ready') {
    throw new NotReadyError(status.state, status.message || NOT_READY_MESSAGES[status.state] || 'LoginScout is not ready.');
  }
  if (status.mode === 'pin') {
    const secret = await session('pinSecret');
    return {
      mode: 'pin',
      owner: `pin:${secret.username}`,
      auth: { username: secret.username, authHash: secret.authHash },
      cookies: false,
      secret
    };
  }
  return { mode: 'site', owner: `site:${status.label}`, auth: {}, cookies: true, email: status.label };
}

async function importAesKey(raw, extractable = false) {
  return crypto.subtle.importKey('raw', raw, { name: 'AES-GCM' }, extractable, ['encrypt', 'decrypt']);
}

/** Same PBKDF2 settings as src/app/crypto.js, but extractable so the key (not the PIN) can be kept for the session. */
async function derivePinKeyBytes(pin, saltB64) {
  const material = await crypto.subtle.importKey('raw', new TextEncoder().encode(pin), 'PBKDF2', false, ['deriveKey']);
  const key = await crypto.subtle.deriveKey(
    { name: 'PBKDF2', salt: base64ToBytes(saltB64), iterations: PBKDF2_ITERATIONS, hash: 'SHA-256' },
    material,
    { name: 'AES-GCM', length: 256 },
    true,
    ['encrypt', 'decrypt']
  );
  return new Uint8Array(await crypto.subtle.exportKey('raw', key));
}

async function vaultKey(ctx, stored) {
  if (ctx.mode === 'pin') {
    if (ctx.secret.salt !== stored.salt) {
      // The PIN was changed in another browser; the key we hold no longer opens it.
      await lock();
      throw new NotReadyError('locked', 'Your PIN changed. Unlock LoginScout again.');
    }
    return importAesKey(base64ToBytes(ctx.secret.keyB64));
  }

  if (stored.keyMode !== 'google') {
    throw new NotReadyError('needs_migration', NOT_READY_MESSAGES.needs_migration);
  }
  const cached = await session('siteKey');
  if (cached?.owner === ctx.owner && cached.keyB64) return importAesKey(base64ToBytes(cached.keyB64));
  const { key } = await api('/api/vault', { body: { action: 'googleKey' } });
  await chrome.storage.session.set({ siteKey: { owner: ctx.owner, keyB64: key } });
  return importAesKey(base64ToBytes(key));
}

function translateVaultError(error) {
  if (error instanceof ApiError) {
    if (error.status === 404) return new NotReadyError('needs_vault', NOT_READY_MESSAGES.needs_vault);
    if (error.code === 'invalid_username') return new NotReadyError('signed_out', NOT_READY_MESSAGES.signed_out);
  }
  return error;
}

/** Decrypted vault `{ accounts, profile }` plus the revision it was read at. */
export async function loadVault({ fresh = false } = {}) {
  const ctx = await context();
  if (!fresh && vaultCache?.owner === ctx.owner && Date.now() - vaultCache.at < VAULT_TTL_MS) return vaultCache;
  let result;
  try {
    result = await api('/api/vault', { body: { action: 'login', ...ctx.auth }, cookies: ctx.cookies });
  } catch (error) {
    if (error instanceof ApiError && error.status === 401 && ctx.mode === 'pin') await lock();
    throw translateVaultError(error);
  }
  let payload;
  try {
    payload = await decryptVault(result.vault, await vaultKey(ctx, result.vault));
  } catch (error) {
    if (error instanceof NotReadyError) throw error;
    // The key held for this session no longer opens the vault.
    if (ctx.mode === 'pin') {
      await lock();
      throw new NotReadyError('locked', 'Unlock LoginScout again.');
    }
    await chrome.storage.session.remove('siteKey');
    payload = await decryptVault(result.vault, await vaultKey(ctx, result.vault));
  }
  vaultCache = { owner: ctx.owner, mode: ctx.mode, stored: result.vault, revision: result.revision, payload, at: Date.now() };
  return vaultCache;
}

async function writeVault(mutate) {
  for (let attempt = 0; ; attempt += 1) {
    const ctx = await context();
    const current = await loadVault({ fresh: true });
    const draft = structuredClone(current.payload);
    const outcome = mutate(draft);
    if (!outcome?.changed) return outcome;

    const key = await vaultKey(ctx, current.stored);
    const vault = await encryptVault(draft, key, base64ToBytes(current.stored.salt), ctx.mode === 'site' ? 'google' : 'pin');
    try {
      const saved = await api('/api/vault', {
        body: {
          action: 'save',
          ...ctx.auth,
          vault,
          accountCount: draft.accounts.length,
          baseRevision: current.revision
        },
        cookies: ctx.cookies
      });
      vaultCache = {
        owner: ctx.owner,
        mode: ctx.mode,
        stored: vault,
        revision: saved.revision,
        payload: normalizeVaultPayload(draft),
        at: Date.now()
      };
      return outcome;
    } catch (error) {
      // Another browser saved in between: re-read and apply the change again.
      if (error instanceof ApiError && error.code === 'vault_conflict' && attempt < 2) continue;
      throw translateVaultError(error);
    }
  }
}

/**
 * Applies `mutate(draft)` to the latest vault and saves it. `mutate` returns
 * `{ changed, ... }`; nothing is written when `changed` is false. Writes run
 * one at a time.
 */
export function mutateVault(mutate) {
  const run = writeQueue.then(() => writeVault(mutate));
  writeQueue = run.catch(() => undefined);
  return run;
}

/** Username + PIN sign-in. Throws an Error with a message that can be shown as-is. */
export async function unlockWithPin(rawUsername, pin) {
  const username = String(rawUsername || '').trim().toLowerCase();
  if (!username) throw new Error('Enter your LoginScout username.');
  if (!/^\d{4}$/.test(String(pin || ''))) throw new Error('Your PIN is 4 digits.');
  if (username.includes('@')) {
    throw new Error('Email vaults sign in on loginscout.com. Use "Continue on LoginScout" instead.');
  }

  const authHash = await authHashFor(username, pin);
  let result;
  try {
    result = await api('/api/vault', { body: { action: 'login', username, authHash }, cookies: false });
  } catch (error) {
    if (error.status === 404) throw new Error('No vault uses that username.');
    if (error.status === 401) throw new Error('That username and PIN do not match.');
    throw error;
  }

  const keyBytes = await derivePinKeyBytes(pin, result.vault.salt);
  const payload = await decryptVault(result.vault, await importAesKey(keyBytes));
  forgetCaches();
  await chrome.storage.session.set({
    pinSecret: { username, authHash, keyB64: bytesToBase64(keyBytes), salt: result.vault.salt }
  });
  await chrome.storage.local.set({ pinVault: { username } });
  vaultCache = { owner: `pin:${username}`, mode: 'pin', stored: result.vault, revision: result.revision, payload, at: Date.now() };
  return connectionStatus();
}

export async function lock() {
  await chrome.storage.session.remove(['pinSecret', 'siteKey']);
  forgetCaches();
}

/** Forget this vault in the extension. Signing out of loginscout.com itself is left to the site. */
export async function disconnect() {
  await chrome.storage.session.remove(['pinSecret', 'siteKey']);
  await chrome.storage.local.remove('pinVault');
  forgetCaches();
}

/** Drop cached session state so the next call re-checks loginscout.com (after a sign-in there). */
export function refreshSiteSession() {
  siteSessionCache = { at: 0, value: null };
  vaultCache = null;
}

/** `{ plan, limit }` for the connected vault. */
export async function currentPlan() {
  const ctx = await context();
  if (planCache.owner === ctx.owner && Date.now() - planCache.at < PLAN_TTL_MS) return planCache.value;
  const value = await api('/api/billing/status', { body: { ...ctx.auth }, cookies: ctx.cookies });
  planCache = { owner: ctx.owner, at: Date.now(), value };
  return value;
}

/** POST to /api/mail/temp as the connected vault. */
export async function tempMail(action, payload = {}) {
  const ctx = await context();
  return api('/api/mail/temp', { body: { action, ...payload, ...ctx.auth }, cookies: ctx.cookies });
}
