import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { postSignInPath } from '../functions/_shared/google.js';
import { finishFlow, readFlowCookies } from '../functions/_shared/oauth.js';
import { onRequestGet as googleStart } from '../functions/api/auth/google/start.js';
import { onRequestGet as googleCallback } from '../functions/api/auth/google/callback.js';

const ORIGIN = 'https://loginscout.com';
const env = { GOOGLE_CLIENT_ID: 'gid', GOOGLE_CLIENT_SECRET: 'gsecret', SESSION_SECRET: 'test-secret' };

function googleFetch(t, { verified = true } = {}) {
  const realFetch = globalThis.fetch;
  t.after(() => {
    globalThis.fetch = realFetch;
  });
  globalThis.fetch = async (url) =>
    String(url).includes('oauth2.googleapis.com/token')
      ? new Response(JSON.stringify({ access_token: 'at' }))
      : new Response(JSON.stringify({ email: 'scout@example.com', email_verified: verified, name: 'Scout' }));
}

function callback(cookie) {
  return googleCallback({
    request: new Request(`${ORIGIN}/api/auth/google/callback?code=c&state=s1`, { headers: { cookie } }),
    env
  });
}

test('a Google sign-in with no next lands in the vault, not on the homepage', async (t) => {
  googleFetch(t);
  const response = await callback('av_oauth_state=s1');
  assert.equal(response.status, 302);
  assert.equal(response.headers.get('location'), '/app');
  assert.ok(response.headers.getSetCookie().some((c) => c.startsWith('av_session=')), 'session cookie is set');
});

test('a Google sign-in keeps an explicit next such as the admin page', async (t) => {
  googleFetch(t);
  const response = await callback('av_oauth_state=s1; av_oauth_next=%2Fadmin%2Fsupport');
  assert.equal(response.headers.get('location'), '/admin/support');
});

test('unsafe next values fall back to the vault', () => {
  assert.equal(postSignInPath(undefined), '/app');
  assert.equal(postSignInPath(''), '/app');
  assert.equal(postSignInPath('//evil.example'), '/app');
  assert.equal(postSignInPath('https://evil.example/app'), '/app');
  assert.equal(postSignInPath('/app\\..\\admin'), '/app');
  assert.equal(postSignInPath('/app?add=1'), '/app?add=1');
});

test('Google errors return to /login, where the app shows them', async () => {
  const cancelled = await googleCallback({
    request: new Request(`${ORIGIN}/api/auth/google/callback?error=access_denied`),
    env
  });
  assert.equal(cancelled.headers.get('location'), `${ORIGIN}/login?auth_error=google_cancelled`);

  const badState = await callback('av_oauth_state=other');
  assert.equal(badState.headers.get('location'), `${ORIGIN}/login?auth_error=google_request`);

  const unconfigured = await googleStart({ request: new Request(`${ORIGIN}/api/auth/google/start`), env: {} });
  assert.equal(unconfigured.headers.get('location'), `${ORIGIN}/login?auth_error=google_config`);
});

test('an unverified Google email is refused and sent to /login', async (t) => {
  googleFetch(t, { verified: false });
  const response = await callback('av_oauth_state=s1');
  assert.equal(response.headers.get('location'), `${ORIGIN}/login?auth_error=google_identity`);
});

test('other providers also default to the vault after sign-in', async () => {
  assert.equal(readFlowCookies(new Request(`${ORIGIN}/api/auth/discord/callback`)).next, '/app');
  const response = await finishFlow(new Request(`${ORIGIN}/x`), env, { email: 'a@b.co', provider: 'discord' });
  assert.equal(response.headers.get('location'), '/app');
});

test('the sign-in buttons ask the provider to return to /app', () => {
  const source = readFileSync(new URL('../src/app/session/vault-session.js', import.meta.url), 'utf8');
  assert.match(source, /\/start\?next=\$\{encodeURIComponent\('\/app'\)\}/);
});
