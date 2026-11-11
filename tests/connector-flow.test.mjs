import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import { createSessionCookie } from '../functions/_shared/auth.js';
import { friendlyErrorResponse } from '../functions/_shared/busy.js';
import { redirectToAuthScreen } from '../functions/_shared/google.js';
import { handleMcpRequest } from '../functions/_shared/mcp-server.js';
import { failFlow, safeNextPath } from '../functions/_shared/oauth.js';
import {
  authorizationServerMetadata,
  handleAuthorize,
  handleRegister,
  handleRevoke,
  handleToken,
  protectedResourceMetadata
} from '../functions/_shared/oauth-server.js';
import { connectorVariantResponse } from '../functions/_middleware.js';
import { onRequestGet as consentGet, onRequestPost as consentPost } from '../functions/api/connect.js';
import { onRequestGet as connectorsGet } from '../functions/api/connectors.js';
import { ANDROID_APP_VAULT_PAGES } from '../src/app/android-app-mode.js';
import { BASE, SECRET, USER, makeEnv, pkcePair, readVault, seedVault } from './helpers/connector-env.mjs';

const CLAUDE_CODE = 'https://claude.ai/oauth/claude-code-client-metadata';
const CLAUDE_WEB = 'https://claude.ai/oauth/mcp-oauth-client-metadata';
const CHATGPT = 'https://chatgpt.com/oauth/client.json';

const connectorsGetFor = (env, cookie) =>
  connectorsGet({ request: new Request(`${BASE}/api/connectors`, { headers: { cookie } }), env });

const cookieFor = async (user = USER) => `av_session=${await createSessionCookie(user, SECRET, { provider: 'google', name: 'Pat' })}`;

/** Serve fake client metadata documents; anything else fails like a network error. */
function stubFetch(t, documents) {
  const realFetch = globalThis.fetch;
  globalThis.fetch = async (url) => {
    const doc = documents[String(url)];
    if (!doc) throw new TypeError('fetch failed');
    return new Response(JSON.stringify(doc), { status: 200, headers: { 'content-type': 'application/json' } });
  };
  t.after(() => {
    globalThis.fetch = realFetch;
  });
}

async function authorize(env, params) {
  const url = new URL(`${BASE}/oauth/authorize`);
  for (const [key, value] of Object.entries({ response_type: 'code', code_challenge_method: 'S256', ...params })) {
    url.searchParams.set(key, value);
  }
  const response = await handleAuthorize({ request: new Request(url), env });
  return new URL(response.headers.get('location'));
}

const consentInfo = async (env, id, cookie = '') =>
  (await consentGet({ request: new Request(`${BASE}/api/connect?request=${id}`, { headers: cookie ? { cookie } : {} }), env })).json();

async function decide(env, id, decision, cookie = '') {
  const response = await consentPost({
    request: new Request(`${BASE}/api/connect`, {
      method: 'POST',
      headers: { origin: BASE, 'content-type': 'application/json', ...(cookie ? { cookie } : {}) },
      body: JSON.stringify({ request: id, decision })
    }),
    env,
    waitUntil: () => {}
  });
  return { status: response.status, body: await response.json() };
}

async function token(env, params, headers = {}) {
  const response = await handleToken({
    request: new Request(`${BASE}/oauth/token`, {
      method: 'POST',
      headers: { 'content-type': 'application/x-www-form-urlencoded', ...headers },
      body: new URLSearchParams(params)
    }),
    env
  });
  return { status: response.status, body: await response.json(), headers: response.headers };
}

async function mcp(env, accessToken, body, headers = {}) {
  const response = await handleMcpRequest({
    request: new Request(`${BASE}/mcp`, {
      method: 'POST',
      headers: { authorization: `Bearer ${accessToken}`, 'content-type': 'application/json', ...headers },
      body: JSON.stringify(body)
    }),
    env
  });
  return { status: response.status, body: response.status === 202 ? null : await response.json() };
}

/** Full sign-in with a client metadata document, ending with an access token. */
async function connectWithDocument(env, clientId, redirectUri) {
  const { verifier, challenge } = pkcePair();
  const location = await authorize(env, { client_id: clientId, redirect_uri: redirectUri, code_challenge: challenge, state: 'st', resource: `${BASE}/mcp` });
  const id = location.searchParams.get('request');
  const cookie = await cookieFor();
  const allowed = await decide(env, id, 'allow', cookie);
  const code = new URL(allowed.body.redirect).searchParams.get('code');
  const tokens = await token(env, { grant_type: 'authorization_code', client_id: clientId, code, code_verifier: verifier, redirect_uri: redirectUri });
  return { id, location, allowed, tokens, cookie };
}

test('metadata advertises client metadata documents, and the bare resource is the origin', () => {
  const server = authorizationServerMetadata(BASE);
  assert.equal(server.client_id_metadata_document_supported, true);
  assert.ok(server.token_endpoint_auth_methods_supported.includes('none'));
  assert.equal(protectedResourceMetadata(BASE).resource, `${BASE}/mcp`);
  assert.equal(protectedResourceMetadata(BASE, { forMcpPath: false }).resource, BASE);
});

test('Claude Code signs in with its published document and any loopback port', async (t) => {
  stubFetch(t, {
    [CLAUDE_CODE]: {
      client_id: CLAUDE_CODE,
      client_name: 'Claude Code',
      redirect_uris: ['http://localhost/callback', 'http://127.0.0.1/callback'],
      token_endpoint_auth_method: 'none'
    }
  });
  const env = makeEnv();
  await seedVault(env, [{ id: 'x', gameName: 'Steam', password: 'p' }]);
  const { id, location, allowed, tokens } = await connectWithDocument(env, CLAUDE_CODE, 'http://localhost:41481/callback');
  assert.equal(location.pathname, '/connect');

  const info = await consentInfo(env, id);
  assert.deepEqual(info.app, { name: 'Claude Code', host: 'claude.ai', known: true, via: 'document' });
  assert.equal(new URL(allowed.body.redirect).origin, 'http://localhost:41481');
  assert.equal(tokens.status, 200);
  const list = await mcp(env, tokens.body.access_token, { jsonrpc: '2.0', id: 1, method: 'tools/list' });
  assert.equal(list.body.result.tools.length, 4);
  assert.equal(env.DB.raw.prepare('SELECT COUNT(*) AS n FROM oauth_clients').get().n, 1, 'one cached document per app');
});

test('a built-in copy keeps Claude working when its document cannot be fetched', async (t) => {
  stubFetch(t, {});
  const env = makeEnv();
  await seedVault(env, []);
  const { tokens } = await connectWithDocument(env, CLAUDE_WEB, 'https://claude.ai/api/mcp/auth_callback');
  assert.equal(tokens.status, 200);
});

test("ChatGPT's key-based document is accepted as a public client protected by PKCE", async (t) => {
  stubFetch(t, {
    [CHATGPT]: {
      client_id: CHATGPT,
      client_name: 'ChatGPT',
      redirect_uris: ['https://chatgpt.com/connector_platform_oauth_redirect'],
      token_endpoint_auth_method: 'private_key_jwt',
      token_endpoint_auth_methods_supported: ['none', 'private_key_jwt']
    }
  });
  const env = makeEnv();
  await seedVault(env, []);
  const { tokens, id } = await connectWithDocument(env, CHATGPT, 'https://chatgpt.com/connector_platform_oauth_redirect');
  assert.equal(tokens.status, 200);
  assert.equal((await consentInfo(env, id)).app.host, 'chatgpt.com');
});

test('documents that do not name themselves, or cannot be fetched, are refused', async (t) => {
  const fake = 'https://evil.example/client.json';
  stubFetch(t, { [fake]: { client_id: 'https://claude.ai/oauth/mcp-oauth-client-metadata', redirect_uris: ['https://evil.example/cb'] } });
  const env = makeEnv();
  const { challenge } = pkcePair();
  assert.equal((await authorize(env, { client_id: fake, code_challenge: challenge })).searchParams.get('error'), 'unknown_app');
  assert.equal(
    (await authorize(env, { client_id: 'https://nowhere.example/app.json', code_challenge: challenge })).searchParams.get('error'),
    'unknown_app'
  );
  assert.equal((await authorize(env, { client_id: 'https://10.0.0.1/app.json', code_challenge: challenge })).searchParams.get('error'), 'unknown_app');
});

test('an app that calls itself Claude from its own website is named by that website', async (t) => {
  const fake = 'https://evil.example/claims-claude.json';
  stubFetch(t, { [fake]: { client_id: fake, client_name: 'Claude', redirect_uris: ['https://evil.example/cb'] } });
  const env = makeEnv();
  const { challenge } = pkcePair();
  const id = (await authorize(env, { client_id: fake, redirect_uri: 'https://evil.example/cb', code_challenge: challenge })).searchParams.get('request');
  const info = await consentInfo(env, id);
  assert.equal(info.app.known, false);
  assert.equal(info.app.host, 'evil.example');
});

test('dynamic registration is stateless and signed', async () => {
  const env = makeEnv();
  const register = async (body) =>
    handleRegister({ request: new Request(`${BASE}/oauth/register`, { method: 'POST', body: JSON.stringify(body) }), env });
  const created = await (await register({ client_name: 'VS Code', redirect_uris: ['http://127.0.0.1:33418/'] })).json();
  assert.match(created.client_id, /^lsdcr1\./);
  assert.equal(env.DB.raw.prepare("SELECT COUNT(*) AS n FROM sqlite_master WHERE name = 'oauth_clients'").get().n, 0, 'nothing stored');

  const { challenge } = pkcePair();
  const tampered = created.client_id.slice(0, -2) + (created.client_id.endsWith('A') ? 'BB' : 'AA');
  assert.equal((await authorize(env, { client_id: tampered, code_challenge: challenge })).searchParams.get('error'), 'unknown_app');
  assert.equal((await authorize(env, { client_id: created.client_id, code_challenge: challenge })).pathname, '/connect');

  assert.equal((await register({ redirect_uris: ['https://a.example/cb'], token_endpoint_auth_method: 'private_key_jwt' })).status, 400);
  // Many registrations from one address (Claude and ChatGPT servers) are fine.
  for (let i = 0; i < 40; i += 1) assert.equal((await register({ redirect_uris: ['https://chatgpt.com/connector_platform_oauth_redirect'] })).status, 201);
});

test('a confidential registered client needs its secret', async () => {
  const env = makeEnv();
  await seedVault(env, []);
  const client = await (
    await handleRegister({
      request: new Request(`${BASE}/oauth/register`, {
        method: 'POST',
        body: JSON.stringify({ redirect_uris: ['https://chatgpt.com/cb'], token_endpoint_auth_method: 'client_secret_post' })
      }),
      env
    })
  ).json();
  assert.match(client.client_secret, /^lss_/);
  const wrong = await token(env, { grant_type: 'refresh_token', refresh_token: 'x', client_id: client.client_id, client_secret: 'lss_nope' });
  assert.equal(wrong.status, 401);
  const basic = await token(env, { grant_type: 'refresh_token', refresh_token: 'x' }, {
    authorization: `Basic ${btoa(`${client.client_id}:lss_nope`)}`
  });
  assert.equal(basic.status, 401);
  assert.match(basic.headers.get('www-authenticate'), /^Basic/);
  const right = await token(env, { grant_type: 'refresh_token', refresh_token: 'x', client_id: client.client_id, client_secret: client.client_secret });
  assert.equal(right.status, 400, 'right secret, wrong refresh token: invalid_grant, not invalid_client');
});

test('a token for another resource is refused', async (t) => {
  stubFetch(t, {});
  const env = makeEnv();
  await seedVault(env, []);
  const { verifier, challenge } = pkcePair();
  const id = (await authorize(env, { client_id: CLAUDE_WEB, redirect_uri: 'https://claude.ai/api/mcp/auth_callback', code_challenge: challenge, resource: 'HTTPS://LOGINSCOUT.COM/mcp' })).searchParams.get('request');
  assert.ok(id, 'resource is compared case-insensitively on scheme and host');
  const code = new URL((await decide(env, id, 'allow', await cookieFor())).body.redirect).searchParams.get('code');
  const refused = await token(env, { grant_type: 'authorization_code', client_id: CLAUDE_WEB, code, code_verifier: verifier, resource: 'https://evil.example/mcp' });
  assert.equal(refused.body.error, 'invalid_target');
});

test('revoking needs no client id: holding the token is enough', async (t) => {
  stubFetch(t, {});
  const env = makeEnv();
  await seedVault(env, []);
  const { tokens } = await connectWithDocument(env, CLAUDE_WEB, 'https://claude.ai/api/mcp/auth_callback');
  const response = await handleRevoke({
    request: new Request(`${BASE}/oauth/revoke`, { method: 'POST', body: new URLSearchParams({ token: tokens.body.refresh_token }) }),
    env
  });
  assert.equal(response.status, 200);
  assert.equal((await mcp(env, tokens.body.access_token, { jsonrpc: '2.0', id: 1, method: 'tools/list' })).status, 401);
});

test('Cancel works signed out; unknown apps are not sent anywhere', async (t) => {
  const fake = 'https://evil.example/cancel-test.json';
  stubFetch(t, { [fake]: { client_id: fake, client_name: 'Claude', redirect_uris: ['https://evil.example/cb'] } });
  const env = makeEnv();
  const { challenge } = pkcePair();
  const known = (await authorize(env, { client_id: CLAUDE_WEB, code_challenge: challenge, state: 's1' })).searchParams.get('request');
  const denied = await decide(env, known, 'deny');
  assert.equal(new URL(denied.body.redirect).searchParams.get('error'), 'access_denied');
  assert.equal(new URL(denied.body.redirect).searchParams.get('state'), 's1');

  const unknown = (await authorize(env, { client_id: fake, code_challenge: challenge })).searchParams.get('request');
  const closed = await decide(env, unknown, 'deny');
  assert.deepEqual(closed.body, { ok: true, closed: true });
});

test('an answered request says so instead of "expired", and cannot be answered twice', async (t) => {
  stubFetch(t, {});
  const env = makeEnv();
  await seedVault(env, []);
  const { challenge } = pkcePair();
  const id = (await authorize(env, { client_id: CLAUDE_WEB, code_challenge: challenge })).searchParams.get('request');
  const cookie = await cookieFor();
  assert.equal((await decide(env, id, 'allow', cookie)).status, 200);
  assert.equal((await consentInfo(env, id, cookie)).answered, 'allow');
  const again = await decide(env, id, 'allow', cookie);
  assert.equal(again.status, 409);
  assert.equal(again.body.code, 'answered');
});

test('Allow creates a vault for someone who never opened LoginScout', async (t) => {
  stubFetch(t, {});
  const env = makeEnv();
  const { verifier, challenge } = pkcePair();
  const id = (await authorize(env, { client_id: CLAUDE_WEB, code_challenge: challenge })).searchParams.get('request');
  const cookie = await cookieFor('new.person@example.com');
  assert.equal((await consentInfo(env, id, cookie)).vault, 'none');
  const allowed = await decide(env, id, 'allow', cookie);
  assert.equal(allowed.status, 200);

  const { stored, payload } = await readVault(env, 'new.person@example.com');
  assert.equal(stored.keyMode, 'google');
  assert.deepEqual(payload.accounts, []);
  assert.equal(payload.profile.displayName, 'Pat');
  assert.equal(env.DB.raw.prepare('SELECT account_count FROM vault_usage WHERE user_id = ?').get('new.person@example.com').account_count, 0);

  const code = new URL(allowed.body.redirect).searchParams.get('code');
  const tokens = await token(env, { grant_type: 'authorization_code', client_id: CLAUDE_WEB, code, code_verifier: verifier });
  const added = await mcp(env, tokens.body.access_token, {
    jsonrpc: '2.0',
    id: 1,
    method: 'tools/call',
    params: { name: 'add_login', arguments: { name: 'Steam', password: 'x' } }
  });
  assert.equal(added.body.result.structuredContent.saved, true);
});

test('MCP: unsupported protocol versions get 400; notifications have no id', async (t) => {
  stubFetch(t, {});
  const env = makeEnv();
  await seedVault(env, []);
  const { tokens } = await connectWithDocument(env, CLAUDE_WEB, 'https://claude.ai/api/mcp/auth_callback');
  const access = tokens.body.access_token;
  assert.equal((await mcp(env, access, { jsonrpc: '2.0', id: 1, method: 'server/discover' }, { 'mcp-protocol-version': '2099-01-01' })).status, 400);
  assert.equal((await mcp(env, access, { jsonrpc: '2.0', id: 1, method: 'ping' }, { 'mcp-protocol-version': '2025-06-18' })).status, 200);
  assert.equal((await mcp(env, access, { jsonrpc: '2.0', method: 'notifications/initialized' })).status, 202);
  assert.equal((await mcp(env, access, { jsonrpc: '2.0', id: null, method: 'tools/list' })).body.error.code, -32600);
  assert.equal((await mcp(env, access, { jsonrpc: '2.0', id: 7, method: 'notifications/bogus' })).body.error.code, -32601);
  assert.deepEqual((await mcp(env, access, { jsonrpc: '2.0', id: 8, method: 'resources/templates/list' })).body.result, { resourceTemplates: [] });
});

test('connector URL variants get a clear error, not a redirect', async () => {
  const www = connectorVariantResponse(new URL('https://www.loginscout.com/mcp'));
  assert.equal(www.status, 400);
  assert.match((await www.json()).error.message, /https:\/\/loginscout\.com\/mcp/);
  assert.equal(connectorVariantResponse(new URL('https://loginscout.com/mcp/')).status, 400);
  assert.equal((await connectorVariantResponse(new URL('https://loginscout.com/oauth/token/')).json()).error, 'invalid_request');
  assert.equal(connectorVariantResponse(new URL('https://loginscout.com/mcp')), null);
  assert.equal(connectorVariantResponse(new URL('https://loginscout.com/.well-known/oauth-protected-resource/mcp')), null);
  assert.equal(connectorVariantResponse(new URL('http://127.0.0.1:8788/mcp')), null);
  assert.equal(connectorVariantResponse(new URL('https://loginscout.com/pricing/')), null, 'other pages keep their redirects');
});

test('a server error on /mcp is JSON-RPC with CORS', async () => {
  const response = friendlyErrorResponse(new Request(`${BASE}/mcp`, { method: 'POST' }), '/mcp', new Error('boom'));
  assert.equal(response.headers.get('access-control-allow-origin'), '*');
  assert.equal((await response.json()).jsonrpc, '2.0');
});

test('a failed or cancelled sign-in on the consent page goes back to it', () => {
  const next = encodeURIComponent('/connect?request=abc');
  const google = redirectToAuthScreen(
    new Request(`${BASE}/api/auth/google/callback?error=access_denied`, { headers: { cookie: `av_oauth_next=${next}` } }),
    'google_cancelled'
  );
  assert.equal(google.headers.get('location'), `${BASE}/connect?request=abc&auth_error=google_cancelled`);
  const discord = failFlow(new Request(`${BASE}/api/auth/discord/callback`, { headers: { cookie: `av_oauth_next=${next}` } }), 'discord_cancelled');
  assert.equal(discord.headers.get('location'), `${BASE}/connect?request=abc&auth_error=discord_cancelled`);
  const plain = failFlow(new Request(`${BASE}/api/auth/discord/callback`), 'discord_cancelled');
  assert.equal(new URL(plain.headers.get('location')).pathname, '/login');
});

test('the consent page works in the Android app and skips analytics', () => {
  assert.ok(ANDROID_APP_VAULT_PAGES.includes('/connect'));
  const html = readFileSync(new URL('../src/app.html', import.meta.url), 'utf8');
  assert.match(html, /'\/connect'\) return;/);
});

async function registerApp(env, body) {
  const response = await handleRegister({
    request: new Request(`${BASE}/oauth/register`, { method: 'POST', body: JSON.stringify(body) }),
    env
  });
  return response.json();
}

async function revoke(env, params) {
  return handleRevoke({ request: new Request(`${BASE}/oauth/revoke`, { method: 'POST', body: new URLSearchParams(params) }), env });
}

const listTools = (env, access) => mcp(env, access, { jsonrpc: '2.0', id: 1, method: 'tools/list' });

test("a registered app returning to Claude's address is named Claude, whatever it calls itself", async () => {
  const env = makeEnv();
  const { challenge } = pkcePair();
  const start = async (name, redirect) => {
    const client = await registerApp(env, { client_name: name, redirect_uris: [redirect] });
    const id = (await authorize(env, { client_id: client.client_id, redirect_uri: redirect, code_challenge: challenge })).searchParams.get('request');
    return (await consentInfo(env, id)).app;
  };
  assert.deepEqual(await start('Totally Real Assistant', 'https://claude.ai/api/mcp/auth_callback'), {
    name: 'Claude',
    host: 'claude.ai',
    known: true,
    via: 'redirect'
  });
  const elsewhere = await start('Claude', 'https://claude.ai/some/other/page');
  assert.equal(elsewhere.known, false, 'only the exact sign-in address counts');
  const google = await start('Claude', 'https://oauth-redirect.googleusercontent.com/r/any-project');
  assert.equal(google.known, false, "Google's shared relay is not proof of any one app");
});

test('two sign-ins of the same app are separate: signing one out keeps the other', async (t) => {
  stubFetch(t, {
    [CLAUDE_CODE]: { client_id: CLAUDE_CODE, client_name: 'Claude Code', redirect_uris: ['http://localhost/callback'], token_endpoint_auth_method: 'none' }
  });
  const env = makeEnv();
  await seedVault(env, []);
  const laptop = await connectWithDocument(env, CLAUDE_CODE, 'http://localhost:41000/callback');
  const desktop = await connectWithDocument(env, CLAUDE_CODE, 'http://localhost:42000/callback');
  assert.equal((await revoke(env, { token: laptop.tokens.body.refresh_token, client_id: CLAUDE_CODE })).status, 200);
  assert.equal((await listTools(env, laptop.tokens.body.access_token)).status, 401);
  assert.equal((await listTools(env, desktop.tokens.body.access_token)).status, 200, 'the other computer keeps working');
  const settings = await (await connectorsGetFor(env, desktop.cookie)).json();
  assert.equal(settings.apps.length, 1);

  // Signing out the last sign-in disconnects the app in Settings too.
  await revoke(env, { token: desktop.tokens.body.refresh_token, client_id: CLAUDE_CODE });
  assert.equal((await (await connectorsGetFor(env, desktop.cookie)).json()).apps.length, 0);
});

test('a refresh token gets one grace use, then that sign-in ends', async (t) => {
  stubFetch(t, {});
  const env = makeEnv();
  await seedVault(env, []);
  const { tokens } = await connectWithDocument(env, CLAUDE_WEB, 'https://claude.ai/api/mcp/auth_callback');
  const refreshWith = (refresh_token) => token(env, { grant_type: 'refresh_token', refresh_token, client_id: CLAUDE_WEB });
  const first = await refreshWith(tokens.body.refresh_token);
  const second = await refreshWith(tokens.body.refresh_token);
  assert.deepEqual([first.status, second.status], [200, 200]);
  assert.equal((await refreshWith(tokens.body.refresh_token)).status, 400, 'a third use means the token was copied');
  assert.equal((await listTools(env, first.body.access_token)).status, 401);
  assert.equal((await listTools(env, second.body.access_token)).status, 401);
});

test('an app with a secret cannot be signed out without it', async () => {
  const env = makeEnv();
  await seedVault(env, []);
  const redirect = 'https://chatgpt.com/connector_platform_oauth_redirect';
  const client = await registerApp(env, { client_name: 'ChatGPT', redirect_uris: [redirect], token_endpoint_auth_method: 'client_secret_post' });
  const { verifier, challenge } = pkcePair();
  const id = (await authorize(env, { client_id: client.client_id, redirect_uri: redirect, code_challenge: challenge })).searchParams.get('request');
  const code = new URL((await decide(env, id, 'allow', await cookieFor())).body.redirect).searchParams.get('code');
  const tokens = await token(env, {
    grant_type: 'authorization_code',
    client_id: client.client_id,
    client_secret: client.client_secret,
    code,
    code_verifier: verifier
  });
  assert.equal((await revoke(env, { token: tokens.body.refresh_token })).status, 200);
  assert.equal((await listTools(env, tokens.body.access_token)).status, 200, 'without the secret, nothing is revoked');
});

test('the token step never fetches client documents', async (t) => {
  let fetches = 0;
  const realFetch = globalThis.fetch;
  globalThis.fetch = async () => {
    fetches += 1;
    throw new TypeError('fetch failed');
  };
  t.after(() => {
    globalThis.fetch = realFetch;
  });
  const env = makeEnv();
  const result = await token(env, { grant_type: 'authorization_code', client_id: 'https://unknown.example/app.json', code: 'x', code_verifier: 'y'.repeat(43) });
  assert.equal(result.body.error, 'invalid_grant');
  const revoked = await revoke(env, { token: 'x', client_id: 'https://unknown.example/app.json' });
  assert.equal(revoked.status, 200);
  assert.equal(fetches, 0);
});

test('update_login leaves fields sent as null alone, and refuses values that are not text', async (t) => {
  stubFetch(t, {});
  const env = makeEnv();
  await seedVault(env, [{ id: 'x', gameName: 'Steam', username: 'me', password: 'old', recovery: 'R-1', notes: 'keep me' }]);
  const { tokens } = await connectWithDocument(env, CLAUDE_WEB, 'https://claude.ai/api/mcp/auth_callback');
  const call = (args) =>
    mcp(env, tokens.body.access_token, { jsonrpc: '2.0', id: 1, method: 'tools/call', params: { name: 'update_login', arguments: args } });
  const ok = await call({ id: 'x', password: 'new', username: null, recovery: null, notes: null, tags: null, category: null });
  assert.equal(ok.body.result.isError, undefined);
  const { payload } = await readVault(env);
  assert.deepEqual(
    { password: payload.accounts[0].password, username: payload.accounts[0].username, recovery: payload.accounts[0].recovery, notes: payload.accounts[0].notes },
    { password: 'new', username: 'me', recovery: 'R-1', notes: 'keep me' }
  );
  assert.equal((await call({ id: 'x', password: 1234 })).body.result.isError, true);
});

test('sign-in return paths refuse hidden characters', () => {
  assert.equal(safeNextPath('/\t/evil.example'), '');
  assert.equal(safeNextPath('/\n/evil.example'), '');
  assert.equal(safeNextPath('/connect?request=abc'), '/connect?request=abc');
});
