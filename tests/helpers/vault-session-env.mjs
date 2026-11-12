/**
 * Runs the real src/app/session/vault-session.js against a fake /api/vault, plus a helper that
 * writes the vault the way the AI connector does (decrypt, change, re-encrypt, new revision).
 * Import this before anything that touches browser globals.
 */
import { registerHooks } from 'node:module';

registerHooks({
  resolve(specifier, context, nextResolve) {
    if (specifier === 'logrocket') {
      return {
        url: 'data:text/javascript,export default { identify(){}, startNewSession(){}, init(){}, track(){} }',
        shortCircuit: true
      };
    }
    return nextResolve(specifier, context);
  }
});

function memoryStorage() {
  const map = new Map();
  return {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(k, String(v)),
    removeItem: (k) => map.delete(k),
    clear: () => map.clear(),
    key: (i) => [...map.keys()][i] ?? null,
    get length() {
      return map.size;
    }
  };
}

globalThis.localStorage = memoryStorage();
globalThis.sessionStorage = memoryStorage();
globalThis.window = globalThis;
globalThis.location = { pathname: '/app', search: '', hash: '', href: 'https://loginscout.com/app', assign() {}, replace() {} };
globalThis.document = { visibilityState: 'visible', addEventListener() {}, removeEventListener() {} };
globalThis.confirm = () => true;

const crypto = await import('../../src/app/crypto.js');
const { createVaultSession } = await import('../../src/app/session/vault-session.js');

export const tick = () => new Promise((resolve) => setTimeout(resolve, 0));
export const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
export const now = () => new Date().toISOString();

export function val(store) {
  let value;
  store.subscribe((next) => (value = next))();
  return value;
}

/** Fake /api/vault holding one vault; `pin` makes it a username + PIN vault instead of a signed-in one. */
export async function makeServer(initialPayload, { pin = '' } = {}) {
  const raw = globalThis.crypto.getRandomValues(new Uint8Array(32));
  const salt = globalThis.crypto.getRandomValues(new Uint8Array(16));
  const key = pin
    ? await crypto.deriveVaultKey(pin, salt)
    : await globalThis.crypto.subtle.importKey('raw', raw, { name: 'AES-GCM' }, false, ['encrypt', 'decrypt']);
  let rev = 1;
  const state = { vault: await crypto.encryptVault(initialPayload, key, salt, pin ? 'pin' : 'google'), revision: 'r1' };
  const gates = [];
  let offline = false;

  function respond(body) {
    if (body.action === 'googleKey') return [200, { ok: true, key: Buffer.from(raw).toString('base64') }];
    if (body.action === 'login') return [200, { ok: true, vault: state.vault, revision: state.revision }];
    if (body.action === 'save') {
      if (!body.baseRevision && !pin) return [409, { error: 'reload', code: 'vault_revision_required' }];
      if (body.baseRevision && body.baseRevision !== state.revision) {
        return [409, { error: 'conflict', code: 'vault_conflict', vault: state.vault, revision: state.revision }];
      }
      rev += 1;
      state.vault = body.vault;
      state.revision = `r${rev}`;
      return [200, { ok: true, revision: state.revision }];
    }
    return [400, { error: 'unknown' }];
  }

  globalThis.fetch = async (_url, init = {}) => {
    if (offline) throw new TypeError('Failed to fetch');
    const body = JSON.parse(init.body || '{}');
    const gate = gates.findIndex((g) => g.action === body.action);
    if (gate !== -1) {
      const held = gates.splice(gate, 1)[0];
      held.arrived();
      await held.released;
    }
    const [status, data] = respond(body);
    return new Response(JSON.stringify(data), { status, headers: { 'content-type': 'application/json' } });
  };

  return {
    /** While offline, every request fails the way fetch does without a network. */
    setOffline(value) {
      offline = value;
    },
    /** Hold the next request with this action until release() is called. */
    hold(action) {
      let release;
      let arrived;
      const released = new Promise((resolve) => (release = resolve));
      const arrivedPromise = new Promise((resolve) => (arrived = resolve));
      gates.push({ action, released, arrived });
      return { arrived: arrivedPromise, release };
    },
    read: () => crypto.decryptVault(state.vault, key),
    /** The AI connector's write (functions/_shared/connector-vault.js changeVault). */
    async aiChange(mutate) {
      const payload = await crypto.decryptVault(state.vault, key);
      mutate(payload);
      state.vault = await crypto.encryptVault(payload, key, salt, pin ? 'pin' : 'google');
      rev += 1;
      state.revision = `r${rev}`;
    }
  };
}

/** A signed-in tab with the vault open. */
export async function openTab() {
  const vault = createVaultSession({});
  vault.patchSession({ accessEmail: 'user@example.com', cloudUsername: 'user@example.com', identityLoading: false });
  await vault.openGoogleVault();
  return vault;
}

export { createVaultSession };
