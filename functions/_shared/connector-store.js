/**
 * AI connector (MCP) storage: OAuth clients, sign-in requests, codes, tokens,
 * the user's grants ("Connected AI apps") and an activity log.
 *
 * Tokens and codes are stored only as SHA-256 hashes. A grant is one AI app a
 * user allowed; revoking it deletes its tokens, so the app is cut off at once.
 */
import { SCHEMA_KEYS, ensureSchema } from './schema-meta.js';

export const CONNECTOR_SCOPE = 'vault';
export const ACCESS_TOKEN_TTL_MS = 60 * 60 * 1000;
export const REFRESH_TOKEN_TTL_MS = 90 * 24 * 60 * 60 * 1000;
const REQUEST_TTL_MS = 15 * 60 * 1000;
const CODE_TTL_MS = 5 * 60 * 1000;
/** Password reads allowed per connected app per hour. Slows a tricked AI that tries to read the whole vault. */
export const PASSWORD_READS_PER_HOUR = 30;
/** Adds and changes allowed per connected app per hour. */
export const WRITES_PER_HOUR = 120;
/** Calls to /oauth/register and /oauth/authorize (no sign-in needed) allowed per IP address per hour. */
export const SIGN_IN_STARTS_PER_HOUR = 30;
/** A refresh token used twice within this window (two app windows refreshing at once) is not treated as stolen. */
const REFRESH_REUSE_GRACE_MS = 60 * 1000;
const ACTIVITY_KEEP = 300;
const HOUR_MS = 60 * 60 * 1000;

const SCHEMA_VERSION = 1;

export async function ensureConnectorTables(env) {
  await ensureSchema(env, SCHEMA_KEYS.connector, SCHEMA_VERSION, async () => {
    await env.DB.batch([
      env.DB.prepare(`CREATE TABLE IF NOT EXISTS oauth_clients (
        client_id TEXT PRIMARY KEY,
        client_name TEXT NOT NULL,
        redirect_uris TEXT NOT NULL,
        auth_method TEXT NOT NULL DEFAULT 'none',
        secret_hash TEXT,
        created_at TEXT NOT NULL
      )`),
      env.DB.prepare('CREATE INDEX IF NOT EXISTS oauth_clients_created ON oauth_clients(created_at)'),
      env.DB.prepare(`CREATE TABLE IF NOT EXISTS oauth_requests (
        id TEXT PRIMARY KEY,
        client_id TEXT NOT NULL,
        redirect_uri TEXT NOT NULL,
        state TEXT NOT NULL DEFAULT '',
        code_challenge TEXT NOT NULL,
        scope TEXT NOT NULL,
        expires_at INTEGER NOT NULL
      )`),
      env.DB.prepare('CREATE INDEX IF NOT EXISTS oauth_requests_expires ON oauth_requests(expires_at)'),
      env.DB.prepare(`CREATE TABLE IF NOT EXISTS oauth_codes (
        code_hash TEXT PRIMARY KEY,
        client_id TEXT NOT NULL,
        user_id TEXT NOT NULL,
        grant_id TEXT NOT NULL,
        redirect_uri TEXT NOT NULL,
        code_challenge TEXT NOT NULL,
        scope TEXT NOT NULL,
        expires_at INTEGER NOT NULL
      )`),
      env.DB.prepare('CREATE INDEX IF NOT EXISTS oauth_codes_expires ON oauth_codes(expires_at)'),
      env.DB.prepare(`CREATE TABLE IF NOT EXISTS connector_grants (
        id TEXT PRIMARY KEY,
        user_id TEXT NOT NULL,
        client_id TEXT NOT NULL,
        client_name TEXT NOT NULL,
        redirect_host TEXT NOT NULL DEFAULT '',
        scope TEXT NOT NULL,
        created_at TEXT NOT NULL,
        last_used_at TEXT,
        revoked_at TEXT
      )`),
      env.DB.prepare('CREATE INDEX IF NOT EXISTS connector_grants_user ON connector_grants(user_id)'),
      env.DB.prepare('CREATE INDEX IF NOT EXISTS connector_grants_client ON connector_grants(client_id)'),
      // One live grant per user and app, even when "Allow" is clicked twice at once.
      env.DB.prepare(
        'CREATE UNIQUE INDEX IF NOT EXISTS connector_grants_active ON connector_grants(user_id, client_id) WHERE revoked_at IS NULL'
      ),
      env.DB.prepare(`CREATE TABLE IF NOT EXISTS oauth_tokens (
        token_hash TEXT PRIMARY KEY,
        kind TEXT NOT NULL,
        grant_id TEXT NOT NULL,
        user_id TEXT NOT NULL,
        expires_at INTEGER NOT NULL,
        used_at INTEGER
      )`),
      env.DB.prepare('CREATE INDEX IF NOT EXISTS oauth_tokens_grant ON oauth_tokens(grant_id)'),
      env.DB.prepare(`CREATE TABLE IF NOT EXISTS connector_activity (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        grant_id TEXT NOT NULL,
        user_id TEXT NOT NULL,
        action TEXT NOT NULL,
        account_id TEXT NOT NULL DEFAULT '',
        account_name TEXT NOT NULL DEFAULT '',
        created_at TEXT NOT NULL
      )`),
      env.DB.prepare(
        'CREATE INDEX IF NOT EXISTS connector_activity_grant ON connector_activity(grant_id, action, created_at)'
      ),
      env.DB.prepare('CREATE INDEX IF NOT EXISTS connector_activity_user ON connector_activity(user_id, id)'),
      env.DB.prepare(`CREATE TABLE IF NOT EXISTS connector_rate_limits (
        bucket TEXT PRIMARY KEY,
        count INTEGER NOT NULL,
        window_start INTEGER NOT NULL
      )`)
    ]);
  });
}

function base64Url(bytes) {
  let binary = '';
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

export function randomSecret(prefix = '', bytes = 32) {
  return prefix + base64Url(crypto.getRandomValues(new Uint8Array(bytes)));
}

export async function sha256Hex(value) {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(String(value)));
  return [...new Uint8Array(digest)].map((byte) => byte.toString(16).padStart(2, '0')).join('');
}

/** PKCE S256: base64url(SHA-256(verifier)) must equal the challenge sent at /oauth/authorize. */
export async function pkceMatches(verifier, challenge) {
  const value = String(verifier || '');
  if (!/^[A-Za-z0-9._~-]{43,128}$/.test(value)) return false;
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(value));
  return base64Url(new Uint8Array(digest)) === String(challenge || '');
}

function constantTimeEqual(a, b) {
  const left = String(a || '');
  const right = String(b || '');
  if (left.length !== right.length) return false;
  let diff = 0;
  for (let i = 0; i < left.length; i += 1) diff |= left.charCodeAt(i) ^ right.charCodeAt(i);
  return diff === 0;
}

function isLoopback(url) {
  return url.protocol === 'http:' && ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname);
}

/**
 * Where an AI app may send the user back after "Allow": https pages, loopback
 * http (desktop and CLI apps), or an app's own scheme (cursor://, vscode://).
 */
export function isAllowedRedirectUri(value) {
  let url;
  try {
    url = new URL(String(value || ''));
  } catch {
    return false;
  }
  if (url.hash || String(value).length > 500) return false;
  if (url.protocol === 'https:') return Boolean(url.hostname);
  if (url.protocol === 'http:') return isLoopback(url);
  const scheme = url.protocol.slice(0, -1).toLowerCase();
  if (['javascript', 'data', 'file', 'blob', 'about', 'vbscript', 'ftp', 'ws', 'wss'].includes(scheme)) return false;
  return /^[a-z][a-z0-9+.-]*$/.test(scheme);
}

/** Where "Allow" sends the user, as shown on the consent page. App schemes show the scheme, not a host. */
export function redirectHost(uri) {
  try {
    const url = new URL(uri);
    if (isLoopback(url)) return 'an app on this computer';
    if (url.protocol === 'https:') return url.host;
    return `${url.protocol}//`;
  } catch {
    return '';
  }
}

/** Redirects of AI apps LoginScout knows. Anything else gets a warning on the consent page. */
const KNOWN_REDIRECT_HOSTS = new Set(['claude.ai', 'claude.com', 'chatgpt.com', 'chat.openai.com']);
const KNOWN_APP_SCHEMES = new Set(['cursor:', 'vscode:', 'vscode-insiders:', 'windsurf:']);

export function isKnownRedirect(uri) {
  try {
    const url = new URL(uri);
    if (isLoopback(url)) return true;
    if (url.protocol === 'https:') return KNOWN_REDIRECT_HOSTS.has(url.hostname);
    return KNOWN_APP_SCHEMES.has(url.protocol);
  } catch {
    return false;
  }
}

/**
 * Exact match, except loopback redirects may use any port (RFC 8252 §7.3):
 * desktop apps pick a free port each time.
 */
export function redirectMatches(registered, requested) {
  if (registered.includes(requested)) return true;
  let asked;
  try {
    asked = new URL(requested);
  } catch {
    return false;
  }
  if (!isLoopback(asked)) return false;
  return registered.some((value) => {
    try {
      const url = new URL(value);
      return (
        isLoopback(url) && url.hostname === asked.hostname && url.pathname === asked.pathname && url.search === asked.search
      );
    } catch {
      return false;
    }
  });
}

/**
 * Fixed-window counter per bucket (for example "register:<ip>"). Returns false once over the limit.
 * One statement, so parallel requests can't slip past it.
 */
export async function withinRateLimit(env, bucket, limit, windowMs = HOUR_MS) {
  await ensureConnectorTables(env);
  const now = Date.now();
  const windowEnd = now - windowMs;
  const row = await env.DB.prepare(
    `INSERT INTO connector_rate_limits (bucket, count, window_start) VALUES (?, 1, ?)
     ON CONFLICT(bucket) DO UPDATE SET
       count = CASE WHEN window_start <= ? THEN 1 ELSE count + 1 END,
       window_start = CASE WHEN window_start <= ? THEN excluded.window_start ELSE window_start END
     RETURNING count`
  )
    .bind(bucket, now, windowEnd, windowEnd)
    .first();
  if (Math.random() < 0.01) {
    await env.DB.prepare('DELETE FROM connector_rate_limits WHERE window_start < ?').bind(windowEnd).run();
  }
  return Number(row?.count || 0) <= limit;
}

function cleanClientName(value) {
  const name = String(value || '')
    .replace(/[\u0000-\u001f\u007f<>]/g, '')
    .trim()
    .slice(0, 80);
  return name || 'AI app';
}

/**
 * RFC 7591 dynamic client registration. AI apps (Claude, ChatGPT, Cursor…)
 * register themselves the first time a user adds the connector.
 */
export async function registerClient(env, metadata = {}) {
  await ensureConnectorTables(env);
  const redirectUris = Array.isArray(metadata.redirect_uris) ? metadata.redirect_uris.map(String) : [];
  if (!redirectUris.length || redirectUris.length > 10 || !redirectUris.every(isAllowedRedirectUri)) {
    return { error: 'invalid_redirect_uri', error_description: 'Give 1 to 10 https, loopback or app redirect URIs.' };
  }
  const requested = String(metadata.token_endpoint_auth_method || 'none');
  const authMethod = ['client_secret_post', 'client_secret_basic'].includes(requested) ? requested : 'none';
  const clientId = crypto.randomUUID();
  const clientSecret = authMethod === 'none' ? '' : randomSecret('lss_');
  const clientName = cleanClientName(metadata.client_name);
  const now = new Date();

  // Clean up apps that registered over a week ago but were never allowed by anyone.
  await env.DB.prepare(
    `DELETE FROM oauth_clients WHERE created_at < ?
       AND client_id NOT IN (SELECT client_id FROM connector_grants)`
  )
    .bind(new Date(now.getTime() - 7 * 24 * HOUR_MS).toISOString())
    .run();
  await env.DB.prepare(
    `INSERT INTO oauth_clients (client_id, client_name, redirect_uris, auth_method, secret_hash, created_at)
     VALUES (?, ?, ?, ?, ?, ?)`
  )
    .bind(
      clientId,
      clientName,
      JSON.stringify(redirectUris),
      authMethod,
      clientSecret ? await sha256Hex(clientSecret) : null,
      now.toISOString()
    )
    .run();

  return {
    client: {
      client_id: clientId,
      client_id_issued_at: Math.floor(now.getTime() / 1000),
      ...(clientSecret ? { client_secret: clientSecret, client_secret_expires_at: 0 } : {}),
      client_name: clientName,
      redirect_uris: redirectUris,
      grant_types: ['authorization_code', 'refresh_token'],
      response_types: ['code'],
      token_endpoint_auth_method: authMethod,
      scope: CONNECTOR_SCOPE
    }
  };
}

export async function getClient(env, clientId) {
  await ensureConnectorTables(env);
  const row = await env.DB.prepare('SELECT * FROM oauth_clients WHERE client_id = ?').bind(String(clientId || '')).first();
  if (!row) return null;
  let redirectUris = [];
  try {
    redirectUris = JSON.parse(row.redirect_uris);
  } catch {
    /* treated as no redirect URIs */
  }
  return { ...row, redirectUris };
}

/** Checks the client secret for confidential clients. Public clients (PKCE only) always pass. */
export async function clientSecretOk(client, secret) {
  if (!client) return false;
  if (client.auth_method === 'none') return true;
  if (!secret) return false;
  return constantTimeEqual(await sha256Hex(secret), client.secret_hash);
}

/** Saves a validated /oauth/authorize request so the consent page URL stays short. */
export async function createAuthRequest(env, { clientId, redirectUri, state, codeChallenge, scope }) {
  await ensureConnectorTables(env);
  const now = Date.now();
  await env.DB.prepare('DELETE FROM oauth_requests WHERE expires_at < ?').bind(now).run();
  const id = crypto.randomUUID();
  await env.DB.prepare(
    `INSERT INTO oauth_requests (id, client_id, redirect_uri, state, code_challenge, scope, expires_at)
     VALUES (?, ?, ?, ?, ?, ?, ?)`
  )
    .bind(id, clientId, redirectUri, String(state || ''), codeChallenge, scope, now + REQUEST_TTL_MS)
    .run();
  return id;
}

export async function getAuthRequest(env, id) {
  await ensureConnectorTables(env);
  const row = await env.DB.prepare(
    `SELECT r.*, c.client_name FROM oauth_requests r
       JOIN oauth_clients c ON c.client_id = r.client_id
      WHERE r.id = ? AND r.expires_at >= ?`
  )
    .bind(String(id || ''), Date.now())
    .first();
  return row || null;
}

export async function deleteAuthRequest(env, id) {
  await env.DB.prepare('DELETE FROM oauth_requests WHERE id = ?').bind(String(id || '')).run();
}

/** "Allow": reuse this user's grant for the app (or make one) and issue a one-time code. */
export async function approveAuthRequest(env, request, userId) {
  const now = new Date();
  await env.DB.prepare(
    `INSERT OR IGNORE INTO connector_grants (id, user_id, client_id, client_name, redirect_host, scope, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?)`
  )
    .bind(
      crypto.randomUUID(),
      userId,
      request.client_id,
      request.client_name,
      redirectHost(request.redirect_uri),
      request.scope,
      now.toISOString()
    )
    .run();
  const grant = await env.DB.prepare(
    'SELECT id FROM connector_grants WHERE user_id = ? AND client_id = ? AND revoked_at IS NULL'
  )
    .bind(userId, request.client_id)
    .first();

  const code = randomSecret('lsc_');
  await env.DB.batch([
    env.DB.prepare('DELETE FROM oauth_codes WHERE expires_at < ?').bind(now.getTime()),
    env.DB.prepare(
      `INSERT INTO oauth_codes (code_hash, client_id, user_id, grant_id, redirect_uri, code_challenge, scope, expires_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
    ).bind(
      await sha256Hex(code),
      request.client_id,
      userId,
      grant.id,
      request.redirect_uri,
      request.code_challenge,
      request.scope,
      now.getTime() + CODE_TTL_MS
    ),
    env.DB.prepare('DELETE FROM oauth_requests WHERE id = ?').bind(request.id)
  ]);
  return code;
}

/** One-time use: the code row is deleted as it is read. */
export async function takeAuthCode(env, code) {
  await ensureConnectorTables(env);
  const row = await env.DB.prepare('DELETE FROM oauth_codes WHERE code_hash = ? RETURNING *')
    .bind(await sha256Hex(code))
    .first();
  if (!row || row.expires_at < Date.now()) return null;
  return row;
}

async function activeGrant(env, grantId) {
  return env.DB.prepare('SELECT * FROM connector_grants WHERE id = ? AND revoked_at IS NULL')
    .bind(grantId)
    .first();
}

export async function issueTokens(env, { grantId, userId }) {
  const now = Date.now();
  const accessToken = randomSecret('lsa_');
  const refreshToken = randomSecret('lsr_');
  await env.DB.batch([
    env.DB.prepare('DELETE FROM oauth_tokens WHERE grant_id = ? AND expires_at < ?').bind(grantId, now),
    env.DB.prepare(
      'INSERT INTO oauth_tokens (token_hash, kind, grant_id, user_id, expires_at) VALUES (?, ?, ?, ?, ?)'
    ).bind(await sha256Hex(accessToken), 'access', grantId, userId, now + ACCESS_TOKEN_TTL_MS),
    env.DB.prepare(
      'INSERT INTO oauth_tokens (token_hash, kind, grant_id, user_id, expires_at) VALUES (?, ?, ?, ?, ?)'
    ).bind(await sha256Hex(refreshToken), 'refresh', grantId, userId, now + REFRESH_TOKEN_TTL_MS)
  ]);
  return {
    access_token: accessToken,
    token_type: 'Bearer',
    expires_in: Math.floor(ACCESS_TOKEN_TTL_MS / 1000),
    refresh_token: refreshToken,
    scope: CONNECTOR_SCOPE
  };
}

/**
 * Refresh tokens rotate. A used token is marked, not deleted, so reuse can be spotted:
 * within a minute it still works (two app windows refreshing at once); after that, reuse
 * means the token was copied, so the whole connection is cut off.
 */
export async function redeemRefreshToken(env, refreshToken, clientId) {
  await ensureConnectorTables(env);
  const hash = await sha256Hex(refreshToken);
  const row = await env.DB.prepare(`SELECT * FROM oauth_tokens WHERE token_hash = ? AND kind = 'refresh'`)
    .bind(hash)
    .first();
  const now = Date.now();
  if (!row || row.expires_at < now) return null;
  const grant = await activeGrant(env, row.grant_id);
  if (!grant || grant.client_id !== clientId) return null;

  if (row.used_at) {
    if (now - row.used_at > REFRESH_REUSE_GRACE_MS) {
      await revokeGrant(env, grant.user_id, grant.id);
      return null;
    }
  } else {
    await env.DB.prepare('UPDATE oauth_tokens SET used_at = ? WHERE token_hash = ? AND used_at IS NULL')
      .bind(now, hash)
      .run();
  }
  return issueTokens(env, { grantId: grant.id, userId: grant.user_id });
}

/** Revoking a refresh token disconnects the app; revoking an access token ends just that token. */
export async function revokeToken(env, token, clientId) {
  await ensureConnectorTables(env);
  const hash = await sha256Hex(token);
  const row = await env.DB.prepare(
    `SELECT t.kind, g.id AS grant_id, g.user_id, g.client_id FROM oauth_tokens t
       JOIN connector_grants g ON g.id = t.grant_id WHERE t.token_hash = ?`
  )
    .bind(hash)
    .first();
  if (!row || row.client_id !== clientId) return;
  if (row.kind === 'refresh') {
    await revokeGrant(env, row.user_id, row.grant_id);
  } else {
    await env.DB.prepare('DELETE FROM oauth_tokens WHERE token_hash = ?').bind(hash).run();
  }
}

/** Bearer token on an MCP request → the grant it belongs to, or null. */
export async function authenticateAccessToken(env, token) {
  if (!token || !env?.DB) return null;
  await ensureConnectorTables(env);
  const row = await env.DB.prepare(
    `SELECT g.* FROM oauth_tokens t
       JOIN connector_grants g ON g.id = t.grant_id
      WHERE t.token_hash = ? AND t.kind = 'access' AND t.expires_at >= ? AND g.revoked_at IS NULL`
  )
    .bind(await sha256Hex(token), Date.now())
    .first();
  if (!row) return null;
  // One write at most every 5 minutes keeps "last used" useful without a write per call.
  const lastUsed = row.last_used_at ? Date.parse(row.last_used_at) : 0;
  if (Date.now() - lastUsed > 5 * 60 * 1000) {
    await env.DB.prepare('UPDATE connector_grants SET last_used_at = ? WHERE id = ?')
      .bind(new Date().toISOString(), row.id)
      .run();
  }
  return row;
}

export async function listGrants(env, userId) {
  await ensureConnectorTables(env);
  const { results } = await env.DB.prepare(
    `SELECT id, client_name, redirect_host, created_at, last_used_at FROM connector_grants
      WHERE user_id = ? AND revoked_at IS NULL ORDER BY created_at DESC`
  )
    .bind(userId)
    .all();
  return results || [];
}

export async function revokeGrant(env, userId, grantId) {
  await ensureConnectorTables(env);
  const id = String(grantId || '');
  const update = await env.DB.prepare(
    'UPDATE connector_grants SET revoked_at = ? WHERE id = ? AND user_id = ? AND revoked_at IS NULL'
  )
    .bind(new Date().toISOString(), id, userId)
    .run();
  await env.DB.batch([
    env.DB.prepare('DELETE FROM oauth_tokens WHERE grant_id = ? AND user_id = ?').bind(id, userId),
    env.DB.prepare('DELETE FROM oauth_codes WHERE grant_id = ? AND user_id = ?').bind(id, userId)
  ]);
  return Number(update.meta?.changes ?? 0) > 0;
}

/** Which logged actions count toward each hourly limit. */
const ACTION_LIMITS = {
  get_login: { actions: ['get_login'], perHour: PASSWORD_READS_PER_HOUR },
  add_login: { actions: ['add_login', 'update_login'], perHour: WRITES_PER_HOUR },
  update_login: { actions: ['add_login', 'update_login'], perHour: WRITES_PER_HOUR }
};

/**
 * Logs an action before it runs, but only while the app is under its hourly limit.
 * Checking and logging happen in one statement, so parallel calls can't get past the limit.
 * Returns the log row id, or null when the limit is reached.
 */
export async function reserveActivity(env, grant, action) {
  const limit = ACTION_LIMITS[action];
  const since = new Date(Date.now() - HOUR_MS).toISOString();
  const placeholders = limit.actions.map(() => '?').join(', ');
  const row = await env.DB.prepare(
    `INSERT INTO connector_activity (grant_id, user_id, action, created_at)
     SELECT ?, ?, ?, ?
      WHERE (SELECT COUNT(*) FROM connector_activity
              WHERE grant_id = ? AND action IN (${placeholders}) AND created_at >= ?) < ?
     RETURNING id`
  )
    .bind(grant.id, grant.user_id, action, new Date().toISOString(), grant.id, ...limit.actions, since, limit.perHour)
    .first();
  if (!row) return null;
  // Trim old history, but never the last hour: those rows are what the limits count.
  await env.DB.prepare(
    `DELETE FROM connector_activity WHERE user_id = ? AND created_at < ? AND id <= (
       SELECT id FROM connector_activity WHERE user_id = ? ORDER BY id DESC LIMIT 1 OFFSET ?
     )`
  )
    .bind(grant.user_id, since, grant.user_id, ACTIVITY_KEEP)
    .run();
  return row.id;
}

/** Fills in which login a reserved log row was about. */
export async function completeActivity(env, activityId, account = {}) {
  await env.DB.prepare('UPDATE connector_activity SET account_id = ?, account_name = ? WHERE id = ?')
    .bind(String(account.id || ''), String(account.name || '').slice(0, 120), activityId)
    .run();
}

/** The action failed (unknown id, full vault…): it should not use up the limit or show in the log. */
export async function cancelActivity(env, activityId) {
  await env.DB.prepare('DELETE FROM connector_activity WHERE id = ?').bind(activityId).run();
}

export async function listActivity(env, userId, limit = 50) {
  await ensureConnectorTables(env);
  const { results } = await env.DB.prepare(
    `SELECT a.action, a.account_name, a.created_at, g.client_name FROM connector_activity a
       LEFT JOIN connector_grants g ON g.id = a.grant_id
      WHERE a.user_id = ? AND a.account_name != '' ORDER BY a.id DESC LIMIT ?`
  )
    .bind(userId, limit)
    .all();
  return results || [];
}
