import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { SESSION_AUTH_KEY, SESSION_PIN_KEY } from '../src/app/constants.js';
import {
  AUTH_SESSION_HINT_KEY,
  fetchAuthSession,
  hasLocalVaultSession,
  headerAuthButtons,
  heroAuthButtons,
  parseAuthSession,
  readAuthHint,
  resolveMarketingAuth,
  writeAuthHint
} from '../src/lib/auth-session.js';

function memoryStore(initial = {}) {
  const data = { ...initial };
  return {
    getItem: (key) => (Object.prototype.hasOwnProperty.call(data, key) ? data[key] : null),
    setItem: (key, value) => {
      data[key] = String(value);
    },
    removeItem: (key) => {
      delete data[key];
    }
  };
}

test('Google session from /api/auth/session is authenticated only with an email', () => {
  assert.equal(parseAuthSession({ authenticated: true, email: 'bluep0073@gmail.com' }).authenticated, true);
  assert.equal(parseAuthSession({ authenticated: true, email: '  ' }).authenticated, false);
  assert.equal(parseAuthSession({ authenticated: false, email: 'bluep0073@gmail.com' }).authenticated, false);
  assert.equal(parseAuthSession(null).authenticated, false);
});

test('local PIN vault session still counts as signed in without a Google cookie', () => {
  const storage = memoryStore({ [SESSION_PIN_KEY]: '1' });
  assert.equal(hasLocalVaultSession(storage), true);
  assert.equal(hasLocalVaultSession(memoryStore({ [SESSION_AUTH_KEY]: 'hash' })), true);
  assert.equal(hasLocalVaultSession(memoryStore()), false);
});

test('expired or missing server session is logged out unless a local vault session exists', () => {
  assert.equal(resolveMarketingAuth({ session: { authenticated: false }, localVault: false, hint: false }), false);
  assert.equal(resolveMarketingAuth({ session: { authenticated: true }, localVault: false, hint: false }), true);
  assert.equal(resolveMarketingAuth({ session: { authenticated: false }, localVault: true, hint: false }), true);
});

test('a previous homepage visit can paint signed-in CTAs before the session fetch returns', () => {
  assert.equal(resolveMarketingAuth({ session: null, localVault: false, hint: true }), true);
});

test('logged-out header and hero keep Sign in and Create free vault', () => {
  assert.deepEqual(
    headerAuthButtons(false).map((item) => [item.label, item.href]),
    [
      ['Sign in', '/login'],
      ['Create free vault', '/signup']
    ]
  );
  assert.deepEqual(
    heroAuthButtons(false).map((item) => [item.label, item.href]),
    [
      ['Create free vault', '/signup'],
      ['Sign in', '/login']
    ]
  );
});

test('logged-in header and hero hide auth CTAs and point at the dashboard', () => {
  const header = headerAuthButtons(true);
  const hero = heroAuthButtons(true);
  assert.deepEqual(
    header.map((item) => [item.label, item.href]),
    [['My vault', '/app']]
  );
  assert.deepEqual(
    hero.map((item) => [item.label, item.href]),
    [['Open dashboard', '/app']]
  );
  assert.equal(
    header.some((item) => /sign in|create free vault/i.test(item.label)),
    false
  );
  assert.equal(
    hero.some((item) => /sign in|create free vault/i.test(item.label)),
    false
  );
});

test('auth hint persists across a homepage refresh and clears after expiry', () => {
  const storage = memoryStore();
  writeAuthHint(true, storage);
  assert.equal(readAuthHint(storage), true);
  writeAuthHint(false, storage);
  assert.equal(readAuthHint(storage), false);
  assert.equal(storage.getItem(AUTH_SESSION_HINT_KEY), null);
});

test('fetchAuthSession uses the existing session endpoint and ignores failed responses', async () => {
  const ok = await fetchAuthSession(async (url, options) => {
    assert.equal(url, '/api/auth/session');
    assert.equal(options.credentials, 'same-origin');
    return {
      ok: true,
      json: async () => ({ authenticated: true, email: 'bluep0073@gmail.com' })
    };
  });
  assert.equal(ok.authenticated, true);

  const expired = await fetchAuthSession(async () => ({
    ok: true,
    json: async () => ({ authenticated: false, email: null })
  }));
  assert.equal(expired.authenticated, false);

  const failed = await fetchAuthSession(async () => ({ ok: false, json: async () => ({}) }));
  assert.equal(failed.authenticated, false);
});

test('a stalled session request times out so logged-out CTAs still appear', async () => {
  let signal;
  await fetchAuthSession(async (url, options) => {
    signal = options.signal;
    return { ok: false, json: async () => ({}) };
  });
  assert.ok(signal instanceof AbortSignal, 'session fetch should carry an abort signal');
});

test('homepage header and hero consume the shared session helper', () => {
  const header = readFileSync(new URL('../src/lib/redesign/components/LandingHeader.svelte', import.meta.url), 'utf8');
  const hero = readFileSync(new URL('../src/lib/redesign/screens/LandingScreen.svelte', import.meta.url), 'utf8');
  assert.match(header, /headerAuthButtons/);
  assert.match(header, /ensureMarketingAuth/);
  assert.match(hero, /heroAuthButtons/);
  assert.match(hero, /ensureMarketingAuth/);
  assert.doesNotMatch(header, /href="\/login">Sign in/);
  assert.doesNotMatch(header, /href="\/signup">Create free vault/);
});
