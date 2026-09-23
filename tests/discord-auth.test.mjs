import assert from 'node:assert/strict';
import test from 'node:test';
import { googleAuthErrorMessage } from '../src/app/auth-messages.js';
import { onRequestGet as discordCallback } from '../functions/api/auth/discord/callback.js';
import { onRequestGet as discordStart } from '../functions/api/auth/discord/start.js';
import { onRequestGet as googleStart } from '../functions/api/auth/google/start.js';
import { createSessionCookie, readSession } from '../functions/_shared/auth.js';
import { discordAvatarUrl, discordDisplayName } from '../functions/_shared/discord.js';

const DISCORD_USER_ID = '80351110224678912';

function cookiesFrom(response) {
  const list = response.headers.getSetCookie?.() ?? [];
  return Object.fromEntries(
    list.map((cookie) => {
      const [pair] = cookie.split(';');
      const index = pair.indexOf('=');
      return [pair.slice(0, index).trim(), decodeURIComponent(pair.slice(index + 1))];
    })
  );
}

function cookieHeader(cookies) {
  return Object.entries(cookies)
    .map(([name, value]) => `${name}=${encodeURIComponent(value)}`)
    .join('; ');
}

test('Discord authorize URL uses identify and email and the request origin', async () => {
  const response = await discordStart({
    request: new Request('https://loginscout.com/api/auth/discord/start?next=/admin'),
    env: { DISCORD_CLIENT_ID: 'discord-client' }
  });
  assert.equal(response.status, 302);
  const location = new URL(response.headers.get('location'));
  assert.equal(location.origin, 'https://discord.com');
  assert.equal(location.pathname, '/api/oauth2/authorize');
  assert.equal(location.searchParams.get('client_id'), 'discord-client');
  assert.equal(location.searchParams.get('response_type'), 'code');
  assert.equal(location.searchParams.get('scope'), 'identify email');
  assert.equal(
    location.searchParams.get('redirect_uri'),
    'https://loginscout.com/api/auth/discord/callback'
  );
  const cookies = cookiesFrom(response);
  assert.equal(location.searchParams.get('state'), cookies.av_oauth_state);
  assert.equal(cookies.av_oauth_next, '/admin');
});

test('preview and local Discord callbacks follow the request origin', async () => {
  const preview = await discordStart({
    request: new Request('https://abc.accountvault.pages.dev/api/auth/discord/start'),
    env: { DISCORD_CLIENT_ID: 'discord-client' }
  });
  assert.equal(
    new URL(preview.headers.get('location')).searchParams.get('redirect_uri'),
    'https://abc.accountvault.pages.dev/api/auth/discord/callback'
  );

  const local = await discordStart({
    request: new Request('http://127.0.0.1:8788/api/auth/discord/start'),
    env: { DISCORD_CLIENT_ID: 'discord-client' }
  });
  assert.equal(
    new URL(local.headers.get('location')).searchParams.get('redirect_uri'),
    'http://127.0.0.1:8788/api/auth/discord/callback'
  );
  assert.equal(cookiesFrom(local).av_oauth_next, '');
});

test('Discord start without a client id returns to the auth screen', async () => {
  const response = await discordStart({
    request: new Request('https://loginscout.com/api/auth/discord/start'),
    env: {}
  });
  const location = new URL(response.headers.get('location'));
  assert.equal(location.origin, 'https://loginscout.com');
  assert.equal(location.pathname, '/');
  assert.equal(location.searchParams.get('auth_error'), 'discord_config');
});

test('Google start still requests openid email profile on the request origin', async () => {
  const response = await googleStart({
    request: new Request('https://loginscout.com/api/auth/google/start?next=/app'),
    env: { GOOGLE_CLIENT_ID: 'google-client' }
  });
  const location = new URL(response.headers.get('location'));
  assert.equal(location.origin, 'https://accounts.google.com');
  assert.equal(location.searchParams.get('scope'), 'openid email profile');
  assert.equal(location.searchParams.get('prompt'), 'select_account');
  assert.equal(
    location.searchParams.get('redirect_uri'),
    'https://loginscout.com/api/auth/google/callback'
  );
  assert.equal(cookiesFrom(response).av_oauth_next, '/app');
});

test('Discord callback rejects a cancelled or mismatched login', async () => {
  const env = {
    DISCORD_CLIENT_ID: 'discord-client',
    DISCORD_CLIENT_SECRET: 'discord-secret',
    SESSION_SECRET: 'test-secret'
  };
  const cancelled = await discordCallback({
    request: new Request('https://loginscout.com/api/auth/discord/callback?error=access_denied'),
    env
  });
  assert.equal(new URL(cancelled.headers.get('location')).searchParams.get('auth_error'), 'discord_cancelled');

  const mismatch = await discordCallback({
    request: new Request('https://loginscout.com/api/auth/discord/callback?code=abc&state=nope', {
      headers: { cookie: 'av_oauth_state=expected' }
    }),
    env
  });
  assert.equal(new URL(mismatch.headers.get('location')).searchParams.get('auth_error'), 'discord_request');
});

test('Discord callback signs in with the verified email and stores name plus avatar', async () => {
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async (url) => {
    const href = String(url);
    if (href === 'https://discord.com/api/oauth2/token') {
      return new Response(JSON.stringify({ access_token: 'discord-token' }), { status: 200 });
    }
    if (href === 'https://discord.com/api/users/@me') {
      return new Response(
        JSON.stringify({
          id: DISCORD_USER_ID,
          username: 'nelly',
          global_name: 'Nelly',
          avatar: '8342729096ea3675442027381ff50dfe',
          email: 'Owner@Example.com',
          verified: true
        }),
        { status: 200 }
      );
    }
    throw new Error(`unexpected fetch ${href}`);
  };

  try {
    const response = await discordCallback({
      request: new Request('https://loginscout.com/api/auth/discord/callback?code=auth-code&state=state-token', {
        headers: { cookie: cookieHeader({ av_oauth_state: 'state-token', av_oauth_next: '/admin' }) }
      }),
      env: {
        DISCORD_CLIENT_ID: 'discord-client',
        DISCORD_CLIENT_SECRET: 'discord-secret',
        SESSION_SECRET: 'test-secret'
      }
    });

    assert.equal(response.status, 302);
    assert.equal(response.headers.get('location'), '/admin');
    const cookies = cookiesFrom(response);
    assert.equal(cookies.av_oauth_state, '');
    const session = await readSession(
      new Request('https://loginscout.com/', { headers: { cookie: `av_session=${encodeURIComponent(cookies.av_session)}` } }),
      { SESSION_SECRET: 'test-secret' }
    );
    assert.equal(session.email, 'owner@example.com');
    assert.equal(session.name, 'Nelly');
    assert.equal(session.provider, 'discord');
    assert.equal(
      session.picture,
      `https://cdn.discordapp.com/avatars/${DISCORD_USER_ID}/8342729096ea3675442027381ff50dfe.png`
    );
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test('Discord and Google sessions for the same email share one vault identity', async () => {
  const google = await createSessionCookie('Owner@Example.com', 'test-secret', {
    name: 'Owner',
    provider: 'google'
  });
  const discord = await createSessionCookie('owner@example.com', 'test-secret', {
    name: 'Nelly',
    provider: 'discord'
  });
  const env = { SESSION_SECRET: 'test-secret' };
  const googleSession = await readSession(
    new Request('https://loginscout.com/', { headers: { cookie: `av_session=${encodeURIComponent(google)}` } }),
    env
  );
  const discordSession = await readSession(
    new Request('https://loginscout.com/', { headers: { cookie: `av_session=${encodeURIComponent(discord)}` } }),
    env
  );
  assert.equal(googleSession.email, discordSession.email);
  assert.equal(googleSession.provider, 'google');
  assert.equal(discordSession.provider, 'discord');
});

test('Discord callback refuses an unverified or missing email', async () => {
  const originalFetch = globalThis.fetch;
  const env = {
    DISCORD_CLIENT_ID: 'discord-client',
    DISCORD_CLIENT_SECRET: 'discord-secret',
    SESSION_SECRET: 'test-secret'
  };

  async function callbackFor(user) {
    globalThis.fetch = async (url) => {
      const href = String(url);
      if (href.endsWith('/oauth2/token')) {
        return new Response(JSON.stringify({ access_token: 'discord-token' }), { status: 200 });
      }
      return new Response(JSON.stringify(user), { status: 200 });
    };
    return discordCallback({
      request: new Request('https://loginscout.com/api/auth/discord/callback?code=auth-code&state=state-token', {
        headers: { cookie: 'av_oauth_state=state-token' }
      }),
      env
    });
  }

  try {
    const unverified = await callbackFor({
      id: DISCORD_USER_ID,
      username: 'nelly',
      email: 'owner@example.com',
      verified: false
    });
    assert.equal(new URL(unverified.headers.get('location')).searchParams.get('auth_error'), 'discord_identity');
    assert.equal(cookiesFrom(unverified).av_session, undefined);

    const missing = await callbackFor({ id: DISCORD_USER_ID, username: 'nelly', verified: true });
    assert.equal(new URL(missing.headers.get('location')).searchParams.get('auth_error'), 'discord_identity');
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test('Discord profile helpers keep avatar URLs on the Discord CDN', () => {
  assert.equal(discordDisplayName({ global_name: 'Nelly', username: 'nelly' }), 'Nelly');
  assert.equal(discordDisplayName({ username: 'nelly' }), 'nelly');
  assert.equal(
    discordAvatarUrl({ id: DISCORD_USER_ID, avatar: 'a_8342729096ea3675442027381ff50dfe' }),
    `https://cdn.discordapp.com/avatars/${DISCORD_USER_ID}/a_8342729096ea3675442027381ff50dfe.gif`
  );
  assert.equal(
    discordAvatarUrl({ id: DISCORD_USER_ID, avatar: '../evil', discriminator: '0' }),
    `https://cdn.discordapp.com/embed/avatars/${Number((BigInt(DISCORD_USER_ID) >> 22n) % 6n)}.png`
  );
  assert.equal(discordAvatarUrl({ id: 'not-an-id', avatar: 'abcdabcd' }), '');
});

test('older Google sessions without a provider still read', async () => {
  const cookie = await createSessionCookie('owner@example.com', 'test-secret', { name: 'Owner' });
  const session = await readSession(
    new Request('https://loginscout.com/', { headers: { cookie: `av_session=${encodeURIComponent(cookie)}` } }),
    { SESSION_SECRET: 'test-secret' }
  );
  assert.equal(session.email, 'owner@example.com');
  assert.equal(session.provider, '');
});

test('auth screen messages cover Discord failures without inventing growth claims', () => {
  assert.match(googleAuthErrorMessage('discord_config'), /Discord sign-in is not available/);
  assert.match(googleAuthErrorMessage('discord_identity'), /verified email/);
  assert.match(googleAuthErrorMessage('discord_cancelled'), /cancelled/);
  assert.equal(googleAuthErrorMessage('google_config').includes('2x'), false);
  assert.equal(googleAuthErrorMessage('discord_unknown').includes('95%'), false);
});
