import assert from 'node:assert/strict';
import test from 'node:test';
import {
  createSessionCookie,
  deviceAccountsCookieHeader,
  MAX_DEVICE_ACCOUNTS,
  readDeviceSessions
} from '../functions/_shared/auth.js';
import { onRequestGet as sessionGet } from '../functions/api/auth/session.js';
import { onRequestPost as switchPost } from '../functions/api/auth/switch.js';
import { onRequestPost as logoutPost } from '../functions/api/auth/logout.js';

const ORIGIN = 'https://loginscout.com';
const env = { SESSION_SECRET: 'device-accounts-test-secret' };

function token(email, extra = {}) {
  return createSessionCookie(email, env.SESSION_SECRET, { provider: 'google', name: email.split('@')[0], ...extra });
}

function cookieHeader({ session = '', device = [] } = {}) {
  const parts = [];
  if (session) parts.push(`av_session=${encodeURIComponent(session)}`);
  if (device.length) parts.push(`av_accounts=${encodeURIComponent(device.join('~'))}`);
  return parts.join('; ');
}

function request(path, { method = 'GET', cookies = {}, body, origin = ORIGIN } = {}) {
  const headers = { cookie: cookieHeader(cookies) };
  if (origin) headers.origin = origin;
  if (body !== undefined) headers['content-type'] = 'application/json';
  return new Request(`${ORIGIN}${path}`, { method, headers, body: body === undefined ? undefined : JSON.stringify(body) });
}

function setCookies(response) {
  return response.headers.getSetCookie();
}

function cookieValue(response, name) {
  const cookie = setCookies(response).find((item) => item.startsWith(`${name}=`));
  if (cookie === undefined) return undefined;
  return decodeURIComponent(cookie.split(';')[0].slice(name.length + 1));
}

function deviceEmails(value) {
  return readDeviceSessions(new Request(ORIGIN, { headers: { cookie: `av_accounts=${encodeURIComponent(value)}` } }), env).then(
    (list) => list.map((item) => item.email)
  );
}

test('the session endpoint keeps the current sign-in on the device list', async () => {
  const a = await token('alpha@example.com');
  let response = await sessionGet({ request: request('/api/auth/session', { cookies: { session: a } }), env });
  let body = await response.json();
  assert.equal(body.authenticated, true);
  assert.deepEqual(body.accounts.map((item) => [item.email, item.current]), [['alpha@example.com', true]]);
  assert.equal(JSON.stringify(body).includes(a), false, 'the signed value is never sent to the page');
  const kept = cookieValue(response, 'av_accounts');
  assert.deepEqual(await deviceEmails(kept), ['alpha@example.com']);
  assert.match(setCookies(response)[0], /HttpOnly; Secure; SameSite=Lax/);

  // A second account signs in on the same device: both are kept, newest first.
  const b = await token('bravo@example.com', { provider: 'discord' });
  response = await sessionGet({ request: request('/api/auth/session', { cookies: { session: b, device: [a] } }), env });
  body = await response.json();
  assert.deepEqual(body.accounts.map((item) => [item.email, item.provider, item.current]), [
    ['bravo@example.com', 'discord', true],
    ['alpha@example.com', 'google', false]
  ]);
  assert.deepEqual(await deviceEmails(cookieValue(response, 'av_accounts')), ['bravo@example.com', 'alpha@example.com']);

  // Nothing to change: no cookie is written.
  response = await sessionGet({ request: request('/api/auth/session', { cookies: { session: b, device: [b, a] } }), env });
  assert.equal(cookieValue(response, 'av_accounts'), undefined);

  // Signed out, the device list is still shown so the sign-in screen can offer it.
  response = await sessionGet({ request: request('/api/auth/session', { cookies: { device: [b, a] } }), env });
  body = await response.json();
  assert.equal(body.authenticated, false);
  assert.deepEqual(body.accounts.map((item) => [item.email, item.current]), [
    ['bravo@example.com', false],
    ['alpha@example.com', false]
  ]);
});

test('switching uses a sign-in already on this device and nothing else', async () => {
  const a = await token('alpha@example.com');
  const b = await token('bravo@example.com');
  let response = await switchPost({
    request: request('/api/auth/switch', { method: 'POST', cookies: { session: b, device: [b, a] }, body: { email: 'Alpha@Example.com' } }),
    env
  });
  assert.equal(response.status, 200);
  const body = await response.json();
  assert.equal(body.account.email, 'alpha@example.com');
  assert.equal(JSON.stringify(body).includes(a), false);
  assert.equal(cookieValue(response, 'av_session'), a);
  assert.deepEqual(await deviceEmails(cookieValue(response, 'av_accounts')), ['alpha@example.com', 'bravo@example.com']);
  assert.ok(setCookies(response).some((item) => item.startsWith('av_admin') || item.includes('Max-Age=0')), 'admin login ends');

  response = await switchPost({
    request: request('/api/auth/switch', { method: 'POST', cookies: { session: b, device: [b] }, body: { email: 'alpha@example.com' } }),
    env
  });
  assert.equal(response.status, 404, 'an account that is not on this device cannot be switched to');
  assert.equal(cookieValue(response, 'av_session'), undefined);

  const forged = `${a.split('.')[0]}.forged-signature`;
  response = await switchPost({
    request: request('/api/auth/switch', { method: 'POST', cookies: { device: [forged] }, body: { email: 'alpha@example.com' } }),
    env
  });
  assert.equal(response.status, 404, 'tampered values are ignored');

  response = await switchPost({
    request: request('/api/auth/switch', {
      method: 'POST',
      cookies: { session: b, device: [b, a] },
      body: { email: 'alpha@example.com' },
      origin: 'https://evil.example'
    }),
    env
  });
  assert.equal(response.status, 403, 'other sites cannot switch accounts');
});

test('sign out removes only the current account unless asked for all', async () => {
  const a = await token('alpha@example.com');
  const b = await token('bravo@example.com');

  let response = await logoutPost({ request: request('/api/auth/logout', { method: 'POST', cookies: { session: b, device: [b, a] } }), env });
  let body = await response.json();
  assert.equal(cookieValue(response, 'av_session'), '');
  assert.deepEqual(await deviceEmails(cookieValue(response, 'av_accounts')), ['alpha@example.com']);
  assert.deepEqual(body.accounts.map((item) => [item.email, item.current]), [['alpha@example.com', false]]);

  response = await logoutPost({
    request: request('/api/auth/logout', { method: 'POST', cookies: { session: b, device: [b, a] }, body: { scope: 'all' } }),
    env
  });
  assert.equal(cookieValue(response, 'av_session'), '');
  assert.equal(cookieValue(response, 'av_accounts'), '');
  assert.deepEqual((await response.json()).accounts, []);

  response = await logoutPost({
    request: request('/api/auth/logout', { method: 'POST', cookies: { session: b, device: [b, a] }, body: { email: 'alpha@example.com' } }),
    env
  });
  body = await response.json();
  assert.equal(cookieValue(response, 'av_session'), undefined, 'forgetting another account keeps the current sign-in');
  assert.deepEqual(await deviceEmails(cookieValue(response, 'av_accounts')), ['bravo@example.com']);
  assert.deepEqual(body.accounts.map((item) => [item.email, item.current]), [['bravo@example.com', true]]);

  // The old client sends no body at all.
  response = await logoutPost({ request: new Request(`${ORIGIN}/api/auth/logout`, { method: 'POST', headers: { cookie: cookieHeader({ session: a }) } }), env });
  assert.equal(cookieValue(response, 'av_session'), '');
});

test('the device list keeps at most five valid sign-ins and fits in a cookie', async () => {
  const tokens = [];
  for (let i = 0; i < 7; i += 1) tokens.push(await token(`user${i}@example.com`));
  const header = deviceAccountsCookieHeader(tokens);
  const value = decodeURIComponent(header.split(';')[0].slice('av_accounts='.length));
  assert.equal((await deviceEmails(value)).length, MAX_DEVICE_ACCOUNTS);

  const expired = `${btoa(JSON.stringify({ email: 'old@example.com', exp: 1, provider: 'google' })).replace(/=+$/g, '')}.x`;
  assert.deepEqual(await deviceEmails([expired, tokens[0]].join('~')), ['user0@example.com']);

  const longPicture = `https://example.com/${'p'.repeat(1900)}`;
  const big = [];
  for (let i = 0; i < 5; i += 1) big.push(await token(`big${i}@example.com`, { picture: longPicture }));
  const bigHeader = deviceAccountsCookieHeader(big);
  assert.ok(bigHeader.split(';')[0].length <= 3700, 'oldest sign-ins drop to stay under the cookie size limit');
  const kept = await deviceEmails(decodeURIComponent(bigHeader.split(';')[0].slice('av_accounts='.length)));
  assert.equal(kept[0], 'big0@example.com', 'the newest sign-in is always kept');
});

// ---------- App side ----------

import { readFileSync } from 'node:fs';
import { mount, unmount } from '../node_modules/svelte/src/index-client.js';
import { writable } from 'svelte/store';
import {
  canAddDeviceAccount,
  normalizeDeviceAccounts,
  otherDeviceAccounts
} from '../src/app/session/device-accounts.js';
import { installDom, loadSvelte } from './helpers/svelte-mount.mjs';

test('device accounts from the server are cleaned before the page shows them', () => {
  const list = normalizeDeviceAccounts([
    { email: 'Alpha@Example.com', name: 'Alpha', picture: 'https://img.example/a.png', provider: 'google', current: true },
    { email: 'alpha@example.com', name: 'Dupe' },
    { email: 'bravo@example.com', picture: 'javascript:alert(1)', provider: 'myspace' },
    { email: '' },
    null
  ]);
  assert.deepEqual(list, [
    { email: 'alpha@example.com', name: 'Alpha', picture: 'https://img.example/a.png', provider: 'google', current: true },
    { email: 'bravo@example.com', name: '', picture: '', provider: 'google', current: false }
  ]);
  assert.deepEqual(otherDeviceAccounts(list, 'alpha@example.com').map((item) => item.email), ['bravo@example.com']);
  assert.equal(canAddDeviceAccount(list), true);
  const full = Array.from({ length: 7 }, (_, i) => ({ email: `u${i}@example.com` }));
  assert.equal(normalizeDeviceAccounts(full).length, 5);
  assert.equal(canAddDeviceAccount(full), false);
});

function menuVault(overrides = {}) {
  const calls = { switched: [], added: [], signOutAll: 0 };
  const state = writable({
    accessEmail: 'alpha@example.com',
    accessProvider: 'google',
    deviceAccounts: [
      { email: 'alpha@example.com', name: 'Alpha', provider: 'google', current: true },
      { email: 'bravo@example.com', name: 'Bravo', provider: 'discord', current: false }
    ],
    ...overrides.snap
  });
  const vault = {
    state,
    async switchSignedInAccount(email) {
      calls.switched.push(email);
      if (overrides.switchError) throw new Error(overrides.switchError);
      return { ok: true };
    },
    async addSignedInAccount(provider) {
      calls.added.push(provider);
    },
    async signOutAllAccounts() {
      calls.signOutAll += 1;
    }
  };
  return { vault, calls };
}

async function settle() {
  for (let i = 0; i < 4; i += 1) await new Promise((resolve) => setTimeout(resolve, 20));
}

function byText(host, pattern) {
  return [...host.querySelectorAll('button, a')].find((el) => pattern.test(el.textContent || ''));
}

test('the account menu switches to another signed-in account', async () => {
  installDom();
  globalThis.fetch = async () => new Response(JSON.stringify({ providers: ['discord'] }), { status: 200 });
  const { default: Harness } = await loadSvelte('tests/helpers/AccountMenuHarness.svelte');
  const { vault, calls } = menuVault();
  const host = document.createElement('div');
  document.body.appendChild(host);
  const app = mount(Harness, { target: host, props: { vault } });
  await settle();

  host.querySelector('.am-trigger').click();
  await settle();
  const panel = host.querySelector('.am-panel');
  assert.ok(panel, 'the menu opens');
  assert.match(panel.textContent, /Login Scout/);
  assert.match(panel.textContent, /alpha@example\.com/);
  assert.match(panel.textContent, /Signed in with Google/);
  assert.match(panel.textContent, /Premium/);
  assert.match(panel.textContent, /10\s*of 100 logins/);
  assert.match(panel.textContent, /Switch account/);
  assert.equal([...panel.querySelectorAll('.am-account')].length, 1, 'only the other account is listed');

  byText(panel, /Bravo/).click();
  await settle();
  assert.deepEqual(calls.switched, ['bravo@example.com']);

  byText(panel, /Sign out of all/).click();
  await settle();
  assert.equal(calls.signOutAll, 1);

  unmount(app);
  host.remove();
});

test('the account menu adds an account with any sign-in provider and shows switch errors', async () => {
  installDom();
  globalThis.fetch = async () => new Response(JSON.stringify({ providers: ['discord', 'apple'] }), { status: 200 });
  const { default: Harness } = await loadSvelte('tests/helpers/AccountMenuHarness.svelte');
  const { vault, calls } = menuVault({ switchError: 'That account is no longer signed in on this device. Sign in to it again.' });
  const host = document.createElement('div');
  document.body.appendChild(host);
  const app = mount(Harness, { target: host, props: { vault } });
  await settle();

  host.querySelector('.am-trigger').click();
  await settle();
  byText(host, /Bravo/).click();
  await settle();
  assert.match(host.querySelector('.am-panel').textContent, /no longer signed in on this device/);

  byText(host, /Add another account/).click();
  await settle();
  const panel = host.querySelector('.am-panel');
  assert.match(panel.textContent, /Continue with Google/);
  assert.match(panel.textContent, /Continue with Discord/);
  assert.match(panel.textContent, /Continue with Apple/);
  byText(panel, /Continue with Discord/).click();
  await settle();
  assert.deepEqual(calls.added, ['discord']);

  unmount(app);
  host.remove();
});

test('a single account still gets Add another account, and the old menu is gone', async () => {
  installDom();
  globalThis.fetch = async () => new Response(JSON.stringify({ providers: [] }), { status: 200 });
  const { default: Harness } = await loadSvelte('tests/helpers/AccountMenuHarness.svelte');
  const { vault } = menuVault({ snap: { deviceAccounts: [{ email: 'alpha@example.com', current: true }] } });
  const host = document.createElement('div');
  document.body.appendChild(host);
  const app = mount(Harness, { target: host, props: { vault, planName: 'Free' } });
  await settle();
  host.querySelector('.am-trigger').click();
  await settle();
  const panel = host.querySelector('.am-panel');
  assert.equal(panel.querySelectorAll('.am-account').length, 0);
  assert.ok(byText(panel, /Add another account/));
  assert.equal(byText(panel, /Sign out of all/), undefined, 'nothing else to sign out of');
  assert.ok(byText(panel, /Upgrade to Premium/), 'Free plans see the upgrade');
  unmount(app);
  host.remove();

  const sidebar = readFileSync(new URL('../src/lib/redesign/components/Sidebar.svelte', import.meta.url), 'utf8');
  assert.match(sidebar, /<AccountMenu /);
  assert.doesNotMatch(sidebar, /userMenuOpen/);
});

test('the account menu can add an account with email and password', async () => {
  installDom();
  globalThis.fetch = async () => new Response(JSON.stringify({ providers: [] }), { status: 200 });
  const { default: Harness } = await loadSvelte('tests/helpers/AccountMenuHarness.svelte');
  const { vault } = menuVault();
  const emailCalls = [];
  vault.signInWithEmail = async (details) => {
    emailCalls.push(details);
    throw new Error("That email and password don't match.");
  };
  vault.requestEmailCode = async (address) => emailCalls.push({ code: address });
  vault.finishEmailSignIn = async (details) => emailCalls.push({ verify: details });
  const host = document.createElement('div');
  document.body.appendChild(host);
  const app = mount(Harness, { target: host, props: { vault } });
  await settle();

  host.querySelector('.am-trigger').click();
  await settle();
  byText(host, /Add another account/).click();
  await settle();
  byText(host, /Continue with email/).click();
  await settle();
  const panel = host.querySelector('.am-panel');
  assert.match(panel.textContent, /Sign in with email/);

  const [emailInput, passwordInput] = panel.querySelectorAll('input');
  emailInput.value = 'me@my-domain.dev';
  emailInput.dispatchEvent(new window.Event('input', { bubbles: true }));
  passwordInput.value = 'my own password';
  passwordInput.dispatchEvent(new window.Event('input', { bubbles: true }));
  await settle();
  panel.querySelector('form').dispatchEvent(new window.Event('submit', { bubbles: true, cancelable: true }));
  await settle();
  assert.deepEqual(emailCalls, [{ email: 'me@my-domain.dev', password: 'my own password' }]);
  assert.match(panel.textContent, /don't match/, 'a wrong password shows the reason');

  byText(panel, /New\? Create with email/).click();
  await settle();
  const sendForm = host.querySelector('.am-panel form');
  assert.match(sendForm.textContent, /Create a login with your email/);
  sendForm.dispatchEvent(new window.Event('submit', { bubbles: true, cancelable: true }));
  await settle();
  assert.deepEqual(emailCalls[1], { code: 'me@my-domain.dev' });
  assert.match(host.querySelector('.am-panel').textContent, /We sent a 6-digit code to me@my-domain\.dev/);

  unmount(app);
  host.remove();
});
