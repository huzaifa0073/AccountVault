import assert from 'node:assert/strict';
import test from 'node:test';
import { base64UrlDecode, base64UrlEncode, createSessionCookie, readSession } from '../functions/_shared/auth.js';
import { requireAdmin } from '../functions/_shared/admin.js';
import { appleClientSecret, configuredProviders, verifyAppleIdToken } from '../functions/_shared/oauth.js';
import { onRequestGet as providersGet } from '../functions/api/auth/providers.js';
import { onRequestGet as appleStart } from '../functions/api/auth/apple/start.js';
import { onRequestPost as appleCallback } from '../functions/api/auth/apple/callback.js';
import { onRequestGet as discordStart } from '../functions/api/auth/discord/start.js';
import { onRequestGet as discordCallback } from '../functions/api/auth/discord/callback.js';
import { onRequestGet as microsoftStart } from '../functions/api/auth/microsoft/start.js';

const encoder = new TextEncoder();
const ORIGIN = 'https://loginscout.com';

async function applePrivateKeyPem() {
  const pair = await crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign', 'verify']);
  const der = new Uint8Array(await crypto.subtle.exportKey('pkcs8', pair.privateKey));
  const b64 = Buffer.from(der).toString('base64').match(/.{1,64}/g).join('\n');
  return { pem: `-----BEGIN PRIVATE KEY-----\n${b64}\n-----END PRIVATE KEY-----`, publicKey: pair.publicKey };
}

const baseEnv = { SESSION_SECRET: 'test-secret' };
const discordEnv = { ...baseEnv, DISCORD_CLIENT_ID: 'discord-id', DISCORD_CLIENT_SECRET: 'discord-secret' };

function setCookies(response) {
  return response.headers.getSetCookie?.() ?? [response.headers.get('set-cookie')];
}

function sessionFrom(response) {
  const cookie = setCookies(response).find((c) => c.startsWith('av_session='));
  return cookie ? decodeURIComponent(cookie.split(';')[0].slice('av_session='.length)) : '';
}

test('a provider is offered only when the session secret and all of its keys are set', () => {
  assert.deepEqual(configuredProviders({}), []);
  assert.deepEqual(configuredProviders({ DISCORD_CLIENT_ID: 'x', DISCORD_CLIENT_SECRET: 'y' }), [], 'no session secret');
  assert.deepEqual(configuredProviders({ ...baseEnv, APPLE_CLIENT_ID: 'a', APPLE_TEAM_ID: 't', APPLE_KEY_ID: 'k' }), []);
  assert.deepEqual(
    configuredProviders({ ...discordEnv, GOOGLE_CLIENT_ID: 'g', GOOGLE_CLIENT_SECRET: 's', MICROSOFT_CLIENT_ID: 'm' }),
    ['google', 'discord']
  );
});

test('/api/auth/providers lists configured providers other than Google', async () => {
  const response = await providersGet({ env: { ...discordEnv, GOOGLE_CLIENT_ID: 'g', GOOGLE_CLIENT_SECRET: 's' } });
  assert.deepEqual(await response.json(), { providers: ['discord'] });
});

test('sessions carry their provider, and older cookies read as Google', async () => {
  const request = (cookie) => new Request(`${ORIGIN}/`, { headers: { cookie: `av_session=${encodeURIComponent(cookie)}` } });
  const apple = await createSessionCookie('me@privaterelay.appleid.com', 'test-secret', { provider: 'apple' });
  assert.equal((await readSession(request(apple), baseEnv)).provider, 'apple');

  // A cookie minted before the provider field existed.
  const payload = base64UrlEncode(JSON.stringify({ email: 'old@example.com', exp: Math.floor(Date.now() / 1000) + 60 }));
  const key = await crypto.subtle.importKey('raw', encoder.encode('test-secret'), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const signature = base64UrlEncode(new Uint8Array(await crypto.subtle.sign('HMAC', key, encoder.encode(payload))));
  assert.equal((await readSession(request(`${payload}.${signature}`), baseEnv)).provider, 'google');

  const bogus = await createSessionCookie('x@example.com', 'test-secret', { provider: 'myspace' });
  assert.equal((await readSession(request(bogus), baseEnv)).provider, 'google');
});

test('admin stays Google-only even for an allowlisted email from another provider', async () => {
  const env = { ...baseEnv, ADMIN_EMAILS: 'owner@example.com' };
  const request = (cookie) => new Request(`${ORIGIN}/api/admin`, { headers: { cookie: `av_session=${encodeURIComponent(cookie)}` } });
  const discord = await createSessionCookie('owner@example.com', 'test-secret', { provider: 'discord' });
  const google = await createSessionCookie('owner@example.com', 'test-secret', { provider: 'google' });
  assert.equal(await requireAdmin(request(discord), env), null);
  assert.equal((await requireAdmin(request(google), env))?.email, 'owner@example.com');
});

test('start endpoints send visitors back with a config error until keys exist', async () => {
  for (const [start, code] of [[appleStart, 'apple_config'], [discordStart, 'discord_config'], [microsoftStart, 'microsoft_config']]) {
    const response = await start({ request: new Request(`${ORIGIN}/api/auth/x/start`), env: baseEnv });
    assert.equal(response.status, 303);
    assert.equal(response.headers.get('location'), `${ORIGIN}/login?auth_error=${code}`);
  }
});

test('Apple start uses form_post with SameSite=None state and nonce cookies', async () => {
  const { pem } = await applePrivateKeyPem();
  const env = { ...baseEnv, APPLE_CLIENT_ID: 'com.loginscout.web', APPLE_TEAM_ID: 'TEAM123', APPLE_KEY_ID: 'KEY123', APPLE_PRIVATE_KEY: pem };
  const response = await appleStart({ request: new Request(`${ORIGIN}/api/auth/apple/start?next=/app`), env });
  const location = new URL(response.headers.get('location'));
  assert.equal(location.origin, 'https://appleid.apple.com');
  assert.equal(location.searchParams.get('response_mode'), 'form_post');
  assert.equal(location.searchParams.get('redirect_uri'), `${ORIGIN}/api/auth/apple/callback`);
  const cookies = setCookies(response);
  for (const name of ['av_oauth_state', 'av_oauth_nonce', 'av_oauth_next']) {
    const cookie = cookies.find((c) => c.startsWith(`${name}=`));
    assert.ok(cookie, `${name} set`);
    assert.match(cookie, /SameSite=None/);
    assert.match(cookie, /Secure/);
  }
});

test('Apple client secret is an ES256 JWT signed by the configured key', async () => {
  const { pem, publicKey } = await applePrivateKeyPem();
  const env = { APPLE_CLIENT_ID: 'com.loginscout.web', APPLE_TEAM_ID: 'TEAM123', APPLE_KEY_ID: 'KEY123', APPLE_PRIVATE_KEY: pem.replace(/\n/g, '\\n') };
  const jwt = await appleClientSecret(env, 1_000_000);
  const [h, p, s] = jwt.split('.');
  const header = JSON.parse(Buffer.from(base64UrlDecode(h)).toString());
  const payload = JSON.parse(Buffer.from(base64UrlDecode(p)).toString());
  assert.deepEqual(header, { alg: 'ES256', kid: 'KEY123' });
  assert.deepEqual(payload, { iss: 'TEAM123', iat: 1_000_000, exp: 1_000_300, aud: 'https://appleid.apple.com', sub: 'com.loginscout.web' });
  const valid = await crypto.subtle.verify({ name: 'ECDSA', hash: 'SHA-256' }, publicKey, base64UrlDecode(s), encoder.encode(`${h}.${p}`));
  assert.equal(valid, true);
});

async function appleTokenFixture(claims) {
  const pair = await crypto.subtle.generateKey(
    { name: 'RSASSA-PKCS1-v1_5', modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]), hash: 'SHA-256' },
    true,
    ['sign', 'verify']
  );
  const jwk = { ...(await crypto.subtle.exportKey('jwk', pair.publicKey)), kid: 'apple-key-1', alg: 'RS256', use: 'sig' };
  const head = base64UrlEncode(JSON.stringify({ alg: 'RS256', kid: 'apple-key-1' }));
  const body = base64UrlEncode(JSON.stringify(claims));
  const sig = new Uint8Array(await crypto.subtle.sign('RSASSA-PKCS1-v1_5', pair.privateKey, encoder.encode(`${head}.${body}`)));
  const fetcher = async () => new Response(JSON.stringify({ keys: [jwk] }));
  return { token: `${head}.${body}.${base64UrlEncode(sig)}`, fetcher };
}

test('Apple id tokens are checked for signature, issuer, audience, expiry and nonce', async () => {
  const now = 2_000_000;
  const claims = { iss: 'https://appleid.apple.com', aud: 'com.loginscout.web', exp: now + 600, sub: '001', email: 'a@privaterelay.appleid.com', email_verified: 'true', nonce: 'n1' };
  const { token, fetcher } = await appleTokenFixture(claims);
  const ok = await verifyAppleIdToken(token, { clientId: 'com.loginscout.web', nonce: 'n1', fetcher, now });
  assert.deepEqual(ok, { sub: '001', email: 'a@privaterelay.appleid.com', emailVerified: true });

  await assert.rejects(verifyAppleIdToken(token, { clientId: 'someone.else', nonce: 'n1', fetcher, now }), /audience/);
  await assert.rejects(verifyAppleIdToken(token, { clientId: 'com.loginscout.web', nonce: 'other', fetcher, now }), /nonce/);
  await assert.rejects(verifyAppleIdToken(token, { clientId: 'com.loginscout.web', nonce: 'n1', fetcher, now: now + 601 }), /expired/);
  const [h, , s] = token.split('.');
  const forged = `${h}.${base64UrlEncode(JSON.stringify({ ...claims, email: 'victim@example.com' }))}.${s}`;
  await assert.rejects(verifyAppleIdToken(forged, { clientId: 'com.loginscout.web', nonce: 'n1', fetcher, now }), /signature/);
});

test('Apple callback rejects a state that does not match its cookie', async () => {
  const { pem } = await applePrivateKeyPem();
  const env = { ...baseEnv, APPLE_CLIENT_ID: 'com.loginscout.web', APPLE_TEAM_ID: 'T', APPLE_KEY_ID: 'K', APPLE_PRIVATE_KEY: pem };
  const request = new Request(`${ORIGIN}/api/auth/apple/callback`, {
    method: 'POST',
    headers: { cookie: 'av_oauth_state=expected', 'content-type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ code: 'c', state: 'attacker' })
  });
  const response = await appleCallback({ request, env });
  assert.equal(response.headers.get('location'), `${ORIGIN}/login?auth_error=apple_request`);
  assert.equal(sessionFrom(response), '');
});

test('Discord sign-in requires a verified email and then mints a Discord session', async (t) => {
  const realFetch = globalThis.fetch;
  t.after(() => {
    globalThis.fetch = realFetch;
  });
  const callback = (verified) => {
    globalThis.fetch = async (url) =>
      String(url).includes('/oauth2/token')
        ? new Response(JSON.stringify({ access_token: 'at' }))
        : new Response(JSON.stringify({ id: '42', username: 'scout', global_name: 'Scout', avatar: null, email: 'Scout@Example.com', verified }));
    return discordCallback({
      request: new Request(`${ORIGIN}/api/auth/discord/callback?code=c&state=s1`, { headers: { cookie: 'av_oauth_state=s1; av_oauth_next=%2Fapp' } }),
      env: discordEnv
    });
  };

  const unverified = await callback(false);
  assert.equal(unverified.headers.get('location'), `${ORIGIN}/login?auth_error=discord_identity`);
  assert.equal(sessionFrom(unverified), '');

  const verified = await callback(true);
  assert.equal(verified.headers.get('location'), '/app');
  const cookie = sessionFrom(verified);
  const session = await readSession(new Request(`${ORIGIN}/`, { headers: { cookie: `av_session=${encodeURIComponent(cookie)}` } }), discordEnv);
  assert.deepEqual(session, { email: 'scout@example.com', name: 'Scout', picture: '', provider: 'discord' });
});
