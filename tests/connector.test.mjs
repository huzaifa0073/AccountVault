import assert from 'node:assert/strict';
import { createHash, randomBytes } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import test from 'node:test';
import { PURGE_STEPS } from '../functions/_shared/account-deletion.js';
import { createSessionCookie } from '../functions/_shared/auth.js';
import {
  PASSWORD_READS_PER_HOUR,
  WRITES_PER_HOUR,
  isAllowedRedirectUri,
  pkceMatches,
  redirectMatches
} from '../functions/_shared/connector-store.js';
import { searchAccounts } from '../functions/_shared/connector-vault.js';
import { handleMcpRequest } from '../functions/_shared/mcp-server.js';
import { handleAuthorize, handleRegister, handleToken } from '../functions/_shared/oauth-server.js';
import { onRequestGet as consentGet, onRequestPost as consentPost } from '../functions/api/connect.js';
import { onRequestGet as connectorsGet, onRequestPost as connectorsPost } from '../functions/api/connectors.js';
import { mergeVaultPayloads, normalizeVaultPayload } from '../src/app/accounts.js';
import { isPrivatePath } from '../src/lib/seo-catalog.js';
import { isVaultPath } from '../src/lib/seo.js';

const BASE = 'https://loginscout.com';
const SECRET = 'test-session-secret';
const USER = 'player@example.com';
const read = (path) => readFileSync(new URL(path, import.meta.url), 'utf8');

/** Minimal D1 over node:sqlite: prepare/bind/first/all/run and transactional batch. */
function d1(db) {
  const statement = (sql, args = []) => ({
    bind: (...next) => statement(sql, next),
    async first() {
      return db.prepare(sql).get(...args) ?? null;
    },
    async all() {
      return { results: db.prepare(sql).all(...args) };
    },
    async run() {
      const info = db.prepare(sql).run(...args);
      return { meta: { changes: Number(info.changes) } };
    }
  });
  return {
    prepare: (sql) => statement(sql),
    async batch(statements) {
      db.exec('BEGIN');
      try {
        const results = [];
        for (const item of statements) results.push(await item.run());
        db.exec('COMMIT');
        return results;
      } catch (error) {
        db.exec('ROLLBACK');
        throw error;
      }
    }
  };
}

const b64 = (bytes) => Buffer.from(bytes).toString('base64');
const b64url = (buf) => buf.toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');

/** A signed-in vault exactly as the app stores it: random key in D1, AES-GCM blob in vault_users. */
async function seedVault(env, accounts) {
  env.DB.raw.exec(`
    CREATE TABLE IF NOT EXISTS vault_users (username TEXT PRIMARY KEY, auth_hash TEXT NOT NULL, vault_json TEXT NOT NULL, created_at TEXT, updated_at TEXT);
    CREATE TABLE IF NOT EXISTS vault_google_keys (user_id TEXT PRIMARY KEY, key_b64 TEXT NOT NULL, created_at TEXT, updated_at TEXT);
  `);
  const keyBytes = randomBytes(32);
  const key = await crypto.subtle.importKey('raw', keyBytes, { name: 'AES-GCM' }, false, ['encrypt', 'decrypt']);
  const iv = randomBytes(12);
  const ciphertext = await crypto.subtle.encrypt(
    { name: 'AES-GCM', iv },
    key,
    new TextEncoder().encode(JSON.stringify({ accounts, profile: { displayName: '', avatarUrl: '' } }))
  );
  const vault = {
    version: 1,
    keyMode: 'google',
    kdf: 'SERVER-MANAGED-RANDOM-KEY',
    cipher: 'AES-GCM-256',
    salt: b64(randomBytes(16)),
    iv: b64(iv),
    ciphertext: b64(new Uint8Array(ciphertext)),
    updatedAt: new Date().toISOString()
  };
  env.DB.raw.prepare('INSERT INTO vault_google_keys VALUES (?, ?, ?, ?)').run(USER, b64(keyBytes), 'now', 'now');
  env.DB.raw.prepare('INSERT INTO vault_users VALUES (?, ?, ?, ?, ?)').run(USER, '', JSON.stringify(vault), 'now', 'rev-1');
  return key;
}

async function readVault(env, key) {
  const row = env.DB.raw.prepare('SELECT vault_json FROM vault_users WHERE username = ?').get(USER);
  const stored = JSON.parse(row.vault_json);
  const plain = await crypto.subtle.decrypt(
    { name: 'AES-GCM', iv: Buffer.from(stored.iv, 'base64') },
    key,
    Buffer.from(stored.ciphertext, 'base64')
  );
  return { stored, payload: JSON.parse(new TextDecoder().decode(plain)) };
}

function makeEnv() {
  const raw = new DatabaseSync(':memory:');
  const DB = d1(raw);
  DB.raw = raw;
  return { DB, SESSION_SECRET: SECRET };
}

/** Runs the whole OAuth dance the way an AI app would and returns its access token. */
async function connect(env, { clientName = 'Claude' } = {}) {
  const redirectUri = 'https://claude.ai/api/mcp/auth_callback';
  let response = await handleRegister({
    request: new Request(`${BASE}/oauth/register`, {
      method: 'POST',
      body: JSON.stringify({ client_name: clientName, redirect_uris: [redirectUri] })
    }),
    env
  });
  const client = await response.json();
  const verifier = b64url(randomBytes(32));
  const challenge = b64url(createHash('sha256').update(verifier).digest());
  const authorize = new URL(`${BASE}/oauth/authorize`);
  Object.entries({
    response_type: 'code',
    client_id: client.client_id,
    redirect_uri: redirectUri,
    code_challenge: challenge,
    code_challenge_method: 'S256',
    state: 'st'
  }).forEach(([k, v]) => authorize.searchParams.set(k, v));
  response = await handleAuthorize({ request: new Request(authorize), env });
  const requestId = new URL(response.headers.get('location')).searchParams.get('request');

  const cookie = `av_session=${await createSessionCookie(USER, SECRET, { provider: 'google' })}`;
  response = await consentPost({
    request: new Request(`${BASE}/api/connect`, {
      method: 'POST',
      headers: { cookie, origin: BASE, 'content-type': 'application/json' },
      body: JSON.stringify({ request: requestId, decision: 'allow' })
    }),
    env
  });
  const code = new URL((await response.json()).redirect).searchParams.get('code');
  response = await handleToken({
    request: new Request(`${BASE}/oauth/token`, {
      method: 'POST',
      headers: { 'content-type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({ grant_type: 'authorization_code', code, client_id: client.client_id, code_verifier: verifier })
    }),
    env
  });
  const tokens = await response.json();
  return { ...tokens, client, cookie };
}

async function mcp(env, token, method, params = {}) {
  const response = await handleMcpRequest({
    request: new Request(`${BASE}/mcp`, {
      method: 'POST',
      headers: { authorization: `Bearer ${token}`, 'content-type': 'application/json' },
      body: JSON.stringify({ jsonrpc: '2.0', id: 1, method, params })
    }),
    env
  });
  return { status: response.status, body: response.status === 200 ? await response.json() : null, response };
}

const tool = async (env, token, name, args) => (await mcp(env, token, 'tools/call', { name, arguments: args })).body.result;

test('PKCE only accepts the verifier that made the challenge', async () => {
  const verifier = b64url(randomBytes(32));
  const challenge = b64url(createHash('sha256').update(verifier).digest());
  assert.equal(await pkceMatches(verifier, challenge), true);
  assert.equal(await pkceMatches(b64url(randomBytes(32)), challenge), false);
  assert.equal(await pkceMatches('short', challenge), false);
});

test('redirect URIs: https, loopback http and app schemes only', () => {
  assert.equal(isAllowedRedirectUri('https://claude.ai/api/mcp/auth_callback'), true);
  assert.equal(isAllowedRedirectUri('http://localhost:6274/oauth/callback'), true);
  assert.equal(isAllowedRedirectUri('http://127.0.0.1:33418/callback'), true);
  assert.equal(isAllowedRedirectUri('cursor://anysphere.cursor-retrieval/oauth/callback'), true);
  assert.equal(isAllowedRedirectUri('http://evil.example/callback'), false);
  assert.equal(isAllowedRedirectUri('javascript:alert(1)'), false);
  assert.equal(isAllowedRedirectUri('data:text/html,hi'), false);
  assert.equal(isAllowedRedirectUri('com.example.app:/oauth/callback'), true, 'reverse-domain app schemes');
  assert.equal(isAllowedRedirectUri('search-ms:query=x'), false, 'no operating-system handlers');
  assert.equal(isAllowedRedirectUri('ms-msdt:/id'), false);
  assert.equal(isAllowedRedirectUri('foo://cb'), false, 'unknown dotless schemes');
  assert.equal(isAllowedRedirectUri('https://claude.ai/cb#frag'), false);
});

test('MCP needs a token and points clients at the sign-in metadata', async () => {
  const env = makeEnv();
  const { status, response } = await mcp(env, '', 'initialize');
  assert.equal(status, 401);
  assert.match(response.headers.get('www-authenticate'), /resource_metadata="https:\/\/loginscout\.com\/\.well-known\/oauth-protected-resource\/mcp"/);
});

test('an AI app can search, read, add and update logins in the encrypted vault', async () => {
  const env = makeEnv();
  const key = await seedVault(env, [
    { id: 'steam-1', gameName: 'Steam', username: 'gaben', password: 's3cret', notes: 'main', updatedAt: '2026-01-01T00:00:00Z', extraField: 'kept' }
  ]);
  const { access_token: token } = await connect(env);

  const init = await mcp(env, token, 'initialize', { protocolVersion: '2025-06-18' });
  assert.equal(init.body.result.protocolVersion, '2025-06-18');
  assert.deepEqual(
    (await mcp(env, token, 'tools/list')).body.result.tools.map((t) => t.name),
    ['search_logins', 'get_login', 'add_login', 'update_login', 'list_inboxes', 'read_inbox']
  );

  const search = await tool(env, token, 'search_logins', { query: 'steam' });
  assert.equal(search.structuredContent.logins[0].id, 'steam-1');
  assert.equal('password' in search.structuredContent.logins[0], false, 'search never returns passwords');

  const login = await tool(env, token, 'get_login', { id: 'steam-1' });
  assert.equal(login.structuredContent.password, 's3cret');

  const added = await tool(env, token, 'add_login', { name: 'Epic Games', email: 'p@example.com', password: 'epic!', tags: ['Alt'] });
  assert.equal(added.isError, undefined);
  await tool(env, token, 'update_login', { id: 'steam-1', password: 'n3w' });

  const { stored, payload } = await readVault(env, key);
  assert.equal(stored.keyMode, 'google');
  assert.equal(payload.accounts.length, 2);
  const steam = payload.accounts.find((a) => a.id === 'steam-1');
  assert.equal(steam.password, 'n3w');
  assert.equal(steam.extraField, 'kept', 'fields the connector does not know about survive a save');
  const epic = payload.accounts.find((a) => a.gameName === 'Epic Games');
  assert.equal(epic.loginEmail, 'p@example.com');
  assert.equal(epic.service, 'alt');
  assert.notEqual(env.DB.raw.prepare('SELECT updated_at FROM vault_users').get().updated_at, 'rev-1');
});

test('the free plan limit applies to logins an AI app adds', async () => {
  const env = makeEnv();
  await seedVault(env, Array.from({ length: 5 }, (_, i) => ({ id: `a${i}`, gameName: `Game ${i}` })));
  const { access_token: token } = await connect(env);
  const result = await tool(env, token, 'add_login', { name: 'One too many' });
  assert.equal(result.isError, true);
  assert.match(result.content[0].text, /vault is full/);
});

test(`each app can read at most ${PASSWORD_READS_PER_HOUR} passwords an hour`, async () => {
  const env = makeEnv();
  await seedVault(env, [{ id: 'x', gameName: 'X', password: 'p' }]);
  const { access_token: token } = await connect(env);
  for (let i = 0; i < PASSWORD_READS_PER_HOUR; i += 1) {
    assert.equal((await tool(env, token, 'get_login', { id: 'x' })).isError, undefined);
  }
  const blocked = await tool(env, token, 'get_login', { id: 'x' });
  assert.equal(blocked.isError, true);
  assert.match(blocked.content[0].text, /last hour/);
});

test('disconnecting an app in Settings stops its token', async () => {
  const env = makeEnv();
  await seedVault(env, []);
  const { access_token: token, cookie } = await connect(env, { clientName: 'ChatGPT' });
  const list = await (await connectorsGet({ request: new Request(`${BASE}/api/connectors`, { headers: { cookie } }), env })).json();
  assert.equal(list.apps.length, 1);
  // It registered as "ChatGPT" but returns to Claude's sign-in address, so it is listed as Claude.
  assert.equal(list.apps[0].client_name, 'Claude');

  const revoked = await connectorsPost({
    request: new Request(`${BASE}/api/connectors`, {
      method: 'POST',
      headers: { cookie, origin: BASE, 'content-type': 'application/json' },
      body: JSON.stringify({ action: 'revoke', id: list.apps[0].id })
    }),
    env
  });
  assert.equal((await revoked.json()).revoked, true);
  assert.equal((await mcp(env, token, 'tools/list')).status, 401);
});

test('consent from another website is refused', async () => {
  const env = makeEnv();
  const cookie = `av_session=${await createSessionCookie(USER, SECRET, { provider: 'google' })}`;
  const response = await consentPost({
    request: new Request(`${BASE}/api/connect`, {
      method: 'POST',
      headers: { cookie, origin: 'https://evil.example', 'content-type': 'application/json' },
      body: JSON.stringify({ request: 'x', decision: 'allow' })
    }),
    env
  });
  assert.equal(response.status, 403);
});

test('search ranks exact names first and matches every word', () => {
  const accounts = [
    { id: '1', gameName: 'Steam Deck notes', updatedAt: '2026-02-01' },
    { id: '2', gameName: 'Steam', username: 'main', updatedAt: '2026-01-01' },
    { id: '3', gameName: 'Epic', username: 'main' }
  ];
  assert.deepEqual(searchAccounts(accounts, 'steam').logins.map((l) => l.id), ['2', '1']);
  assert.deepEqual(searchAccounts(accounts, 'steam main').logins.map((l) => l.id), ['2']);
});

test('account deletion removes connector data, and /connect stays private', () => {
  const sql = PURGE_STEPS.map((step) => step.sql).join('\n');
  for (const table of ['oauth_tokens', 'oauth_codes', 'connector_activity', 'connector_app_limits', 'connector_grants']) {
    assert.match(sql, new RegExp(`DELETE FROM ${table} `));
  }
  assert.equal(isPrivatePath('/connect'), true);
  assert.equal(isVaultPath('/connect'), true);
  assert.match(read('../static/robots.txt'), /Disallow: \/connect/);
});

test('parallel password reads cannot get past the hourly limit', async () => {
  const env = makeEnv();
  await seedVault(env, [{ id: 'x', gameName: 'X', password: 'p' }]);
  const { access_token: token } = await connect(env);
  const results = await Promise.all(
    Array.from({ length: PASSWORD_READS_PER_HOUR * 2 }, () => tool(env, token, 'get_login', { id: 'x' }))
  );
  assert.equal(results.filter((r) => !r.isError).length, PASSWORD_READS_PER_HOUR);
});

test('flooding the log with writes does not reset the password limit', async () => {
  const env = makeEnv();
  await seedVault(env, [{ id: 'x', gameName: 'X', password: 'p' }]);
  const { access_token: token } = await connect(env);
  for (let i = 0; i < PASSWORD_READS_PER_HOUR; i += 1) await tool(env, token, 'get_login', { id: 'x' });
  let writes = 0;
  for (let i = 0; i < WRITES_PER_HOUR + 5; i += 1) {
    if (!(await tool(env, token, 'update_login', { id: 'x', status: 'Active' })).isError) writes += 1;
  }
  assert.equal(writes, WRITES_PER_HOUR, 'writes have their own hourly limit');
  assert.equal((await tool(env, token, 'get_login', { id: 'x' })).isError, true);
});

test('a failed read does not use up the limit or show in the log', async () => {
  const env = makeEnv();
  await seedVault(env, []);
  const { access_token: token, cookie } = await connect(env);
  assert.equal((await tool(env, token, 'get_login', { id: 'missing' })).isError, true);
  const list = await (await connectorsGet({ request: new Request(`${BASE}/api/connectors`, { headers: { cookie } }), env })).json();
  assert.equal(list.activity.length, 0);
  assert.equal(env.DB.raw.prepare('SELECT COUNT(*) AS n FROM connector_activity').get().n, 0);
});

async function refresh(env, client, refreshToken) {
  const response = await handleToken({
    request: new Request(`${BASE}/oauth/token`, {
      method: 'POST',
      headers: { 'content-type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({ grant_type: 'refresh_token', refresh_token: refreshToken, client_id: client })
    }),
    env
  });
  return { status: response.status, body: await response.json() };
}

test('refresh: two at once both work, a late replay disconnects the app', async () => {
  const env = makeEnv();
  await seedVault(env, []);
  const { refresh_token: rt, client } = await connect(env);
  const [a, b] = await Promise.all([refresh(env, client.client_id, rt), refresh(env, client.client_id, rt)]);
  assert.deepEqual([a.status, b.status], [200, 200]);

  // Pretend the first use was four minutes ago (past the grace window): a replay now means the token was copied.
  env.DB.raw.prepare('UPDATE oauth_tokens SET used_at = ? WHERE used_at IS NOT NULL').run(Date.now() - 4 * 60 * 1000);
  assert.equal((await refresh(env, client.client_id, rt)).status, 400);
  assert.equal((await mcp(env, a.body.access_token, 'tools/list')).status, 401, 'the whole connection is cut off');
});

test('refresh with the wrong app does not burn the real token', async () => {
  const env = makeEnv();
  await seedVault(env, []);
  const { refresh_token: rt, client } = await connect(env);
  const other = await connect(env, { clientName: 'Other' });
  assert.equal((await refresh(env, other.client.client_id, rt)).status, 400);
  assert.equal((await refresh(env, client.client_id, rt)).status, 200);
});

async function registerApp(env, redirect, name = 'Claude') {
  const response = await handleRegister({
    request: new Request(`${BASE}/oauth/register`, {
      method: 'POST',
      body: JSON.stringify({ client_name: name, redirect_uris: [redirect] })
    }),
    env
  });
  return response.json();
}

test('/oauth/authorize never bounces errors to an unchecked redirect', async () => {
  const env = makeEnv();
  const client = await registerApp(env, 'https://attacker.example/cb');
  const response = await handleAuthorize({
    request: new Request(`${BASE}/oauth/authorize?client_id=${client.client_id}&response_type=token`),
    env
  });
  assert.equal(new URL(response.headers.get('location')).origin, BASE);
});

test('the consent page flags apps that send the vault somewhere unknown', async () => {
  const env = makeEnv();
  const start = async (redirect) => {
    const client = await registerApp(env, redirect);
    const challenge = b64url(createHash('sha256').update(b64url(randomBytes(32))).digest());
    const url = new URL(`${BASE}/oauth/authorize`);
    Object.entries({
      client_id: client.client_id,
      response_type: 'code',
      code_challenge: challenge,
      code_challenge_method: 'S256',
      redirect_uri: redirect
    }).forEach(([k, v]) => url.searchParams.set(k, v));
    const response = await handleAuthorize({ request: new Request(url), env });
    const id = new URL(response.headers.get('location')).searchParams.get('request');
    return (await consentGet({ request: new Request(`${BASE}/api/connect?request=${id}`), env })).json();
  };
  assert.equal((await start('https://claude.ai/api/mcp/auth_callback')).app.known, true);
  const fake = await start('https://attacker.example/cb');
  assert.equal(fake.app.known, false);
  assert.equal(fake.app.host, 'attacker.example');
  assert.equal((await start('com.example.app://claude.ai/cb')).app.host, 'com.example.app://');
  assert.equal(redirectMatches(['http://127.0.0.1:33418/callback'], 'http://127.0.0.1:51000/callback'), true);
  assert.equal(redirectMatches(['https://claude.ai/cb'], 'https://claude.ai/cb2'), false);
});

test('deleted logins stay deleted when two copies of the vault merge', () => {
  const at = '2026-03-01T00:00:00.000Z';
  const cloud = normalizeVaultPayload({
    accounts: [
      { id: 'a', gameName: 'A', updatedAt: '2026-01-01T00:00:00Z' },
      { id: 'b', gameName: 'B', updatedAt: '2026-01-01T00:00:00Z' },
      { id: 'c', gameName: 'C (added by AI)', updatedAt: '2026-03-02T00:00:00Z' }
    ]
  });
  const local = normalizeVaultPayload({
    accounts: [{ id: 'a', gameName: 'A', updatedAt: '2026-01-01T00:00:00Z' }],
    deleted: [{ id: 'b', at }]
  });
  const merged = mergeVaultPayloads(cloud, local);
  assert.deepEqual(merged.accounts.map((a) => a.id).sort(), ['a', 'c']);
  assert.deepEqual(merged.deleted, [{ id: 'b', at }]);

  // Edited on another device after the delete: the edit wins.
  const edited = normalizeVaultPayload({ accounts: [{ id: 'b', gameName: 'B', updatedAt: '2026-04-01T00:00:00Z' }] });
  assert.deepEqual(mergeVaultPayloads(edited, local).accounts.map((a) => a.id).sort(), ['a', 'b']);
});

test('update_login accepts tags as a string', async () => {
  const env = makeEnv();
  const key = await seedVault(env, [{ id: 'x', gameName: 'X' }]);
  const { access_token: token } = await connect(env);
  await tool(env, token, 'update_login', { id: 'x', tags: 'main, alt' });
  const { payload } = await readVault(env, key);
  assert.equal(payload.accounts[0].service, 'main, alt');
});
