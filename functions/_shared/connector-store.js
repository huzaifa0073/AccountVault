/**
 * AI connector (MCP) storage: OAuth clients, sign-in requests, codes, tokens,
 * the user's grants ("Connected AI apps") and an activity log.
 *
 * Tokens and codes are stored only as SHA-256 hashes. A grant is one AI app a
 * user allowed; revoking it deletes its tokens, so the app is cut off at once.
 *
 * AI apps identify themselves in one of two ways, and neither writes a row per app:
 * - Client ID Metadata Documents (CIMD): the client_id is an https URL of a JSON
 *   document the app publishes (Claude, Claude Code, ChatGPT, Antigravity). It is
 *   fetched and cached in oauth_clients, one row per app, not per user.
 * - Dynamic client registration (RFC 7591): the registration is signed into the
 *   client_id itself, so /oauth/register needs no database write and no rate limit
 *   (Claude and ChatGPT register from a few shared server addresses).
 */
import { SCHEMA_KEYS, ensureSchema } from './schema-meta.js';

export const CONNECTOR_SCOPE = 'vault';
export const ACCESS_TOKEN_TTL_MS = 60 * 60 * 1000;
export const REFRESH_TOKEN_TTL_MS = 90 * 24 * 60 * 60 * 1000;
/** Long enough to create an account and type in an emailed code on the consent page. */
const REQUEST_TTL_MS = 30 * 60 * 1000;
const CODE_TTL_MS = 5 * 60 * 1000;
/** Password reads allowed per connected app per hour. Slows a tricked AI that tries to read the whole vault. */
export const PASSWORD_READS_PER_HOUR = 30;
/** Adds and changes allowed per connected app per hour. */
export const WRITES_PER_HOUR = 120;
/** Temporary-inbox checks allowed per connected app per hour (each can wait up to 25 s for a code). */
export const INBOX_READS_PER_HOUR = 120;
/** /oauth/authorize calls allowed per IP address per hour. They come from the person's own browser. */
export const AUTHORIZE_STARTS_PER_HOUR = 120;
/**
 * A refresh token may be used one extra time within this window (two windows refreshing at
 * once, a lost response). Any other reuse means it was copied.
 */
const REFRESH_REUSE_GRACE_MS = 2 * 60 * 1000;
/** Client metadata documents are fetched again after an hour, and a cached copy is used for a day if that fails. */
const CLIENT_DOCUMENT_FRESH_MS = 60 * 60 * 1000;
const CLIENT_DOCUMENT_STALE_MS = 24 * 60 * 60 * 1000;
const CLIENT_DOCUMENT_MAX_BYTES = 16 * 1024;
const ACTIVITY_KEEP = 300;
const HOUR_MS = 60 * 60 * 1000;

/**
 * 4: index connector_app_limits(user_id).
 * 3: rolling-hour limits (connector_app_limits), and the upgrade repairs every earlier layout.
 * 2: oauth_tokens gained family_id and reused. Older databases are upgraded in place below.
 */
const SCHEMA_VERSION = 4;

/** Columns that tables made by earlier builds of the connector may lack. */
const ADDED_COLUMNS = [
  `ALTER TABLE oauth_requests ADD COLUMN client_name TEXT NOT NULL DEFAULT ''`,
  `ALTER TABLE oauth_requests ADD COLUMN app_host TEXT NOT NULL DEFAULT ''`,
  `ALTER TABLE oauth_requests ADD COLUMN trusted INTEGER NOT NULL DEFAULT 0`,
  `ALTER TABLE oauth_requests ADD COLUMN answered TEXT`,
  `ALTER TABLE connector_grants ADD COLUMN trusted INTEGER NOT NULL DEFAULT 0`,
  `ALTER TABLE oauth_tokens ADD COLUMN family_id TEXT NOT NULL DEFAULT ''`,
  `ALTER TABLE oauth_tokens ADD COLUMN reused INTEGER NOT NULL DEFAULT 0`
];

export async function ensureConnectorTables(env) {
  await ensureSchema(env, SCHEMA_KEYS.connector, SCHEMA_VERSION, async () => {
    await env.DB.batch([
      // Cache of client metadata documents, one row per AI app (keyed by its URL client_id).
      env.DB.prepare(`CREATE TABLE IF NOT EXISTS oauth_clients (
        client_id TEXT PRIMARY KEY,
        client_name TEXT NOT NULL,
        redirect_uris TEXT NOT NULL,
        auth_method TEXT NOT NULL DEFAULT 'none',
        secret_hash TEXT,
        created_at TEXT NOT NULL
      )`),
      env.DB.prepare(`CREATE TABLE IF NOT EXISTS oauth_requests (
        id TEXT PRIMARY KEY,
        client_id TEXT NOT NULL,
        client_name TEXT NOT NULL,
        app_host TEXT NOT NULL DEFAULT '',
        trusted INTEGER NOT NULL DEFAULT 0,
        redirect_uri TEXT NOT NULL,
        state TEXT NOT NULL DEFAULT '',
        code_challenge TEXT NOT NULL,
        scope TEXT NOT NULL,
        answered TEXT,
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
        trusted INTEGER NOT NULL DEFAULT 0,
        scope TEXT NOT NULL,
        created_at TEXT NOT NULL,
        last_used_at TEXT,
        revoked_at TEXT
      )`),
      env.DB.prepare('CREATE INDEX IF NOT EXISTS connector_grants_user ON connector_grants(user_id)'),
      // One live grant per user and app, even when "Allow" is clicked twice at once.
      env.DB.prepare(
        'CREATE UNIQUE INDEX IF NOT EXISTS connector_grants_active ON connector_grants(user_id, client_id) WHERE revoked_at IS NULL'
      ),
      // family_id: one sign-in and every token rotated from it. Signing out on one device, or a
      // copied refresh token, ends that family only, not the app's other devices.
      env.DB.prepare(`CREATE TABLE IF NOT EXISTS oauth_tokens (
        token_hash TEXT PRIMARY KEY,
        kind TEXT NOT NULL,
        grant_id TEXT NOT NULL,
        family_id TEXT NOT NULL DEFAULT '',
        user_id TEXT NOT NULL,
        expires_at INTEGER NOT NULL,
        used_at INTEGER,
        reused INTEGER NOT NULL DEFAULT 0
      )`),
      env.DB.prepare(`CREATE TABLE IF NOT EXISTS connector_activity (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        grant_id TEXT NOT NULL,
        user_id TEXT NOT NULL,
        action TEXT NOT NULL,
        account_id TEXT NOT NULL DEFAULT '',
        account_name TEXT NOT NULL DEFAULT '',
        created_at TEXT NOT NULL
      )`),
      env.DB.prepare('CREATE INDEX IF NOT EXISTS connector_activity_user ON connector_activity(user_id, id)'),
      // Per-IP limits for /oauth/authorize.
      env.DB.prepare(`CREATE TABLE IF NOT EXISTS connector_rate_limits (
        bucket TEXT PRIMARY KEY,
        count INTEGER NOT NULL,
        window_start INTEGER NOT NULL
      )`),
      // Each connected app's rolling-hour limits (see takeSlot).
      env.DB.prepare(`CREATE TABLE IF NOT EXISTS connector_app_limits (
        bucket TEXT PRIMARY KEY,
        user_id TEXT NOT NULL,
        stamps TEXT NOT NULL
      )`),
      env.DB.prepare('CREATE INDEX IF NOT EXISTS connector_app_limits_user ON connector_app_limits(user_id)')
    ]);

    // Earlier builds made some tables without these columns. Each ALTER runs on its own, outside a
    // batch: where the column exists it fails, and in a batch that would undo the rest. Any other
    // error stops the upgrade, so the version is not recorded and the next request tries again.
    for (const sql of ADDED_COLUMNS) {
      try {
        await env.DB.prepare(sql).run();
      } catch (error) {
        if (!/duplicate column/i.test(String(error?.message ?? error))) throw error;
      }
    }
    await env.DB.batch([
      // Tokens from version 1 had no family: each app's old tokens become one, which is how they behaved.
      env.DB.prepare(`UPDATE oauth_tokens SET family_id = grant_id WHERE family_id = ''`),
      env.DB.prepare('CREATE INDEX IF NOT EXISTS oauth_tokens_grant_expires ON oauth_tokens(grant_id, expires_at)'),
      env.DB.prepare('CREATE INDEX IF NOT EXISTS oauth_tokens_family ON oauth_tokens(family_id)'),
      // Fails, so the version is not recorded, if any added column is still missing.
      env.DB.prepare('SELECT client_name, app_host, trusted, answered FROM oauth_requests LIMIT 0'),
      env.DB.prepare('SELECT trusted FROM connector_grants LIMIT 0'),
      env.DB.prepare('SELECT family_id, reused FROM oauth_tokens LIMIT 0')
    ]);
  });
}

function base64Url(bytes) {
  let binary = '';
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function base64UrlText(text) {
  return base64Url(new TextEncoder().encode(text));
}

function fromBase64UrlText(value) {
  const base64 = value.replace(/-/g, '+').replace(/_/g, '/') + '='.repeat((4 - (value.length % 4)) % 4);
  return new TextDecoder().decode(Uint8Array.from(atob(base64), (char) => char.charCodeAt(0)));
}

export function randomSecret(prefix = '', bytes = 32) {
  return prefix + base64Url(crypto.getRandomValues(new Uint8Array(bytes)));
}

export async function sha256Hex(value) {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(String(value)));
  return [...new Uint8Array(digest)].map((byte) => byte.toString(16).padStart(2, '0')).join('');
}

/** HMAC-SHA256 with the session secret, under a label so it can't be confused with session signatures. */
async function sign(env, label, value) {
  const secret = String(env?.SESSION_SECRET || '');
  if (!secret) throw new Error('SESSION_SECRET is not configured.');
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, [
    'sign'
  ]);
  const signature = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(`${label}:${value}`));
  return base64Url(new Uint8Array(signature));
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

/** App schemes of known AI apps. Other app schemes must be reverse-domain (com.example.app:), RFC 8252 §7.1. */
const KNOWN_APP_SCHEMES = new Set(['cursor:', 'vscode:', 'vscode-insiders:', 'windsurf:', 'zed:', 'raycast:']);

/**
 * Where an AI app may send the user back after "Allow": https pages, loopback http
 * (desktop and CLI apps), a known AI app's scheme, or a reverse-domain app scheme.
 * An allowlist, so a redirect can never launch an operating-system handler
 * (search-ms:, ms-msdt: …) with LoginScout's name on it.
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
  if (KNOWN_APP_SCHEMES.has(url.protocol)) return true;
  return /^[a-z][a-z0-9-]*(\.[a-z0-9-]+)+:$/.test(url.protocol);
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

/** Websites that publish client metadata documents of AI apps LoginScout recognizes. */
const KNOWN_DOCUMENT_HOSTS = new Set([
  'claude.ai',
  'claude.com',
  'chatgpt.com',
  'antigravity.google',
  'cursor.com',
  'www.cursor.com',
  'vscode.dev',
  'insiders.vscode.dev'
]);

/**
 * Exact sign-in return addresses of known AI apps, with the app's real name. A registered app
 * that returns to one of these is that app, whatever name it gave itself: only the real app
 * can receive the code there.
 */
const KNOWN_REDIRECTS = [
  { name: 'Claude', test: (u) => ['https://claude.ai', 'https://claude.com'].includes(u.origin) && u.pathname === '/api/mcp/auth_callback' },
  {
    name: 'ChatGPT',
    test: (u) =>
      u.origin === 'https://chatgpt.com' &&
      (u.pathname === '/connector_platform_oauth_redirect' || u.pathname.startsWith('/connector/oauth/'))
  },
  { name: 'VS Code', test: (u) => ['https://vscode.dev', 'https://insiders.vscode.dev'].includes(u.origin) && u.pathname === '/redirect' },
  { name: 'Cursor', test: (u) => u.origin === 'https://www.cursor.com' && u.pathname === '/agents/mcp/oauth/callback' },
  { name: 'Google Antigravity', test: (u) => u.origin === 'https://antigravity.google' && u.pathname === '/oauth-callback' },
  {
    name: 'Perplexity',
    test: (u) =>
      ['https://www.perplexity.ai', 'https://enterprise.perplexity.ai'].includes(u.origin) && u.pathname === '/rest/connections/oauth_callback'
  },
  { name: 'Cursor', test: (u) => u.protocol === 'cursor:' },
  { name: 'VS Code', test: (u) => u.protocol === 'vscode:' },
  { name: 'VS Code Insiders', test: (u) => u.protocol === 'vscode-insiders:' },
  { name: 'Windsurf', test: (u) => u.protocol === 'windsurf:' }
];

function knownRedirectName(uri) {
  try {
    const url = new URL(uri);
    return KNOWN_REDIRECTS.find((known) => known.test(url))?.name || '';
  } catch {
    return '';
  }
}

/**
 * Who is asking, as shown on the consent page and in Settings.
 * - A metadata document is named by the website that publishes it, which nobody else can do.
 * - A registered app returning to a known address is named after that app.
 * - A registered app returning to this computer (loopback) keeps its own name: it already runs here.
 * - Anything else is unrecognized and is named by where it would send the code.
 */
export function describeClient(client, redirectUri) {
  if (client?.kind === 'document') {
    const host = new URL(client.client_id).hostname;
    return { name: client.client_name, host, trusted: KNOWN_DOCUMENT_HOSTS.has(host) };
  }
  const host = redirectHost(redirectUri);
  const known = knownRedirectName(redirectUri);
  if (known) return { name: known, host, trusted: true };
  let loopback = false;
  try {
    loopback = isLoopback(new URL(redirectUri));
  } catch {
    /* not a URL: unrecognized */
  }
  return { name: client.client_name, host, trusted: loopback };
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
 * Fixed-window counter per bucket (for example "authorize:<ip>"). Returns false once over the limit.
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

const REGISTERED_PREFIX = 'lsdcr1.';
const AUTH_METHODS = ['none', 'client_secret_post', 'client_secret_basic'];

/**
 * RFC 7591 dynamic client registration, stateless: the registration (name,
 * redirect URIs, auth method) is signed into the client_id. Nothing is stored,
 * so a registration never expires and spamming this endpoint costs nothing.
 */
export async function registerClient(env, metadata = {}) {
  const redirectUris = Array.isArray(metadata.redirect_uris) ? metadata.redirect_uris.map(String) : [];
  if (
    !redirectUris.length ||
    redirectUris.length > 10 ||
    redirectUris.join('').length > 2000 ||
    !redirectUris.every(isAllowedRedirectUri)
  ) {
    return { error: 'invalid_redirect_uri', error_description: 'Give 1 to 10 https, loopback or app redirect URIs.' };
  }
  const requested = metadata.token_endpoint_auth_method;
  if (requested !== undefined && !AUTH_METHODS.includes(requested)) {
    return {
      error: 'invalid_client_metadata',
      error_description: 'token_endpoint_auth_method must be none, client_secret_post or client_secret_basic.'
    };
  }
  const authMethod = requested || 'none';
  const clientName = cleanClientName(metadata.client_name);
  const issuedAt = Math.floor(Date.now() / 1000);
  const payload = base64UrlText(
    JSON.stringify({ n: clientName, r: redirectUris, m: authMethod, t: issuedAt, x: randomSecret('', 6) })
  );
  const clientId = `${REGISTERED_PREFIX}${payload}.${await sign(env, 'oauth-client-v1', payload)}`;
  const clientSecret = authMethod === 'none' ? '' : `lss_${await sign(env, 'oauth-client-secret-v1', clientId)}`;

  return {
    client: {
      client_id: clientId,
      client_id_issued_at: issuedAt,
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

async function registeredClient(env, clientId) {
  if (!clientId.startsWith(REGISTERED_PREFIX) || clientId.length > 4096) return null;
  const body = clientId.slice(REGISTERED_PREFIX.length);
  const dot = body.lastIndexOf('.');
  if (dot <= 0) return null;
  const payload = body.slice(0, dot);
  if (!constantTimeEqual(body.slice(dot + 1), await sign(env, 'oauth-client-v1', payload))) return null;
  let data;
  try {
    data = JSON.parse(fromBase64UrlText(payload));
  } catch {
    return null;
  }
  // Registrations never expire, so ones signed under older, looser rules keep only the redirects
  // today's rules allow. /oauth/token and /oauth/revoke never redirect, so they keep working.
  const redirectUris = (Array.isArray(data?.r) ? data.r.map(String) : []).filter(isAllowedRedirectUri);
  return {
    client_id: clientId,
    client_name: cleanClientName(data.n),
    redirectUris,
    auth_method: AUTH_METHODS.includes(data.m) ? data.m : 'none',
    kind: 'registered'
  };
}

/**
 * A client_id that is a client metadata document URL (CIMD): https, a real host name
 * (no IP address or localhost) and a path.
 */
export function isClientDocumentUrl(value) {
  const raw = String(value || '');
  let url;
  try {
    url = new URL(raw);
  } catch {
    return false;
  }
  if (url.protocol !== 'https:' || url.username || url.password || url.hash || raw.length > 500) return false;
  if (!url.pathname || url.pathname === '/') return false;
  const host = url.hostname;
  if (host === 'localhost' || host.endsWith('.localhost') || host.startsWith('[') || /^[\d.]+$/.test(host)) return false;
  return host.includes('.');
}

/**
 * Copies of the documents the main AI apps publish (fetched 2026-11-11). Used only
 * when fetching the live document fails, so a network hiccup never blocks sign-in.
 */
const PINNED_CLIENT_DOCUMENTS = {
  'https://claude.ai/oauth/mcp-oauth-client-metadata': {
    client_name: 'Claude',
    redirect_uris: ['https://claude.ai/api/mcp/auth_callback']
  },
  'https://claude.ai/oauth/claude-code-client-metadata': {
    client_name: 'Claude Code',
    redirect_uris: ['http://localhost/callback', 'http://127.0.0.1/callback']
  },
  'https://chatgpt.com/oauth/client.json': {
    client_name: 'ChatGPT',
    redirect_uris: ['https://chatgpt.com/connector_platform_oauth_redirect']
  },
  'https://antigravity.google/oauth/client-metadata.json': {
    client_name: 'Google Antigravity',
    redirect_uris: ['https://antigravity.google/oauth-callback']
  },
  'https://vscode.dev/oauth/client-metadata.json': {
    client_name: 'Visual Studio Code',
    redirect_uris: ['http://127.0.0.1:33418/', 'https://vscode.dev/redirect']
  },
  'https://insiders.vscode.dev/oauth/client-metadata.json': {
    client_name: 'Visual Studio Code',
    redirect_uris: ['http://127.0.0.1:33418/', 'https://insiders.vscode.dev/redirect']
  }
};

async function readLimited(response, limit) {
  const reader = response.body?.getReader?.();
  if (!reader) return '';
  const chunks = [];
  let size = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > limit) {
      await reader.cancel().catch(() => {});
      return null;
    }
    chunks.push(value);
  }
  const bytes = new Uint8Array(size);
  let offset = 0;
  for (const chunk of chunks) {
    bytes.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return new TextDecoder().decode(bytes);
}

/**
 * Fetches a client metadata document: no redirects, 5-second timeout, 16 KB cap. `reachable` is
 * false when the website could not answer (network error, timeout, 429 or 5xx): trying again later
 * may work. Any other failure means the document is missing or invalid.
 */
async function fetchClientDocument(clientId) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 5000);
  let response;
  try {
    response = await fetch(clientId, {
      headers: { accept: 'application/json' },
      redirect: 'manual',
      signal: controller.signal
    });
  } catch {
    clearTimeout(timer);
    return { reachable: false, doc: null };
  }
  try {
    if (response.status === 429 || response.status >= 500) return { reachable: false, doc: null };
    if (response.status !== 200) return { reachable: true, doc: null };
    const text = await readLimited(response, CLIENT_DOCUMENT_MAX_BYTES);
    return { reachable: true, doc: text ? JSON.parse(text) : null };
  } catch (error) {
    // A body that isn't JSON is invalid; a connection lost or timed out while reading is unreachable.
    return { reachable: error instanceof SyntaxError, doc: null };
  } finally {
    clearTimeout(timer);
  }
}

/** getClient's answer when an app's document could not be fetched and no copy is at hand. */
export const DOCUMENT_UNREACHABLE = Object.freeze({ unreachable: true });

/**
 * Microsoft's Insiders document leaves out the address its own sign-in uses in remote windows
 * (VS Code hard-codes it, and the stable document lists it).
 */
const EXTRA_DOCUMENT_REDIRECTS = {
  'https://insiders.vscode.dev/oauth/client-metadata.json': ['https://vscode.dev/redirect']
};

function withExtraRedirects(clientId, redirectUris) {
  const extra = (EXTRA_DOCUMENT_REDIRECTS[clientId] || []).filter((uri) => !redirectUris.includes(uri));
  return extra.length ? [...redirectUris, ...extra] : redirectUris;
}

/**
 * The document must name itself (client_id equal to its URL) and list redirect URIs.
 * Clients are treated as public clients protected by PKCE: LoginScout advertises
 * only "none" and client secrets, so a key-based method in a document is ignored.
 */
function clientFromDocument(clientId, doc) {
  if (!doc || typeof doc !== 'object' || doc.client_id !== clientId) return null;
  const redirectUris = Array.isArray(doc.redirect_uris) ? doc.redirect_uris.map(String) : [];
  if (!redirectUris.length || redirectUris.length > 20 || !redirectUris.every(isAllowedRedirectUri)) return null;
  return {
    client_id: clientId,
    client_name: cleanClientName(doc.client_name || new URL(clientId).hostname),
    redirectUris: withExtraRedirects(clientId, redirectUris),
    auth_method: 'none',
    kind: 'document'
  };
}

/** A cached document. Rows saved under older, looser rules are checked again, like live documents. */
function cachedDocumentClient(row) {
  let redirectUris;
  try {
    redirectUris = JSON.parse(row.redirect_uris);
  } catch {
    return null;
  }
  if (!Array.isArray(redirectUris) || !redirectUris.length || !redirectUris.every(isAllowedRedirectUri)) return null;
  return {
    client_id: row.client_id,
    client_name: row.client_name,
    redirectUris: withExtraRedirects(row.client_id, redirectUris),
    auth_method: 'none',
    kind: 'document'
  };
}

/**
 * Document URLs whose last fetch failed, so a slow or blocked host isn't fetched on every request
 * while a cached or built-in copy can be served. Without such a copy every request fetches again:
 * skipping would turn one failed fetch into minutes of "unknown app".
 */
const recentlyFailedDocuments = new Map();
const FAILED_DOCUMENT_RETRY_MS = 5 * 60 * 1000;

async function documentClient(env, clientId) {
  await ensureConnectorTables(env);
  const row = await env.DB.prepare('SELECT * FROM oauth_clients WHERE client_id = ?').bind(clientId).first();
  const cached = row ? cachedDocumentClient(row) : null;
  const age = cached ? Date.now() - Date.parse(row.created_at) : Infinity;
  if (cached && age < CLIENT_DOCUMENT_FRESH_MS) return cached;

  const pinned = PINNED_CLIENT_DOCUMENTS[clientId];
  const hasFallback = Boolean(pinned) || (cached && age < CLIENT_DOCUMENT_STALE_MS);
  const fallback = () => {
    if (cached && age < CLIENT_DOCUMENT_STALE_MS) return cached;
    return pinned ? clientFromDocument(clientId, { client_id: clientId, ...pinned }) : null;
  };
  if (hasFallback && Date.now() - (recentlyFailedDocuments.get(clientId) || 0) < FAILED_DOCUMENT_RETRY_MS) return fallback();

  const { reachable, doc } = await fetchClientDocument(clientId);
  const fetched = clientFromDocument(clientId, doc);
  if (fetched) {
    recentlyFailedDocuments.delete(clientId);
    const now = new Date();
    await env.DB.prepare(
      `INSERT INTO oauth_clients (client_id, client_name, redirect_uris, auth_method, secret_hash, created_at)
       VALUES (?, ?, ?, 'none', NULL, ?)
       ON CONFLICT(client_id) DO UPDATE SET
         client_name = excluded.client_name, redirect_uris = excluded.redirect_uris, created_at = excluded.created_at`
    )
      .bind(clientId, fetched.client_name, JSON.stringify(fetched.redirectUris), now.toISOString())
      .run();
    // Now and then, forget documents nobody has used for two days. Real apps are simply fetched again.
    if (Math.random() < 0.02) {
      await env.DB.prepare('DELETE FROM oauth_clients WHERE created_at < ?')
        .bind(new Date(now.getTime() - 2 * CLIENT_DOCUMENT_STALE_MS).toISOString())
        .run();
    }
    return fetched;
  }
  if (hasFallback) {
    if (recentlyFailedDocuments.size > 500) recentlyFailedDocuments.clear();
    recentlyFailedDocuments.set(clientId, Date.now());
    return fallback();
  }
  return reachable ? null : DOCUMENT_UNREACHABLE;
}

/**
 * Resolves a client_id from either a signed registration or a client metadata document URL.
 * Only /oauth/authorize needs a document (for its redirect URIs and name), so it is the only
 * place one is fetched: /oauth/token and /oauth/revoke pass fetchDocument: false and treat
 * document clients as the public clients they are, tied to codes and grants by client_id.
 * Returns DOCUMENT_UNREACHABLE when the app's website could not be reached.
 */
export async function getClient(env, clientId, { fetchDocument = true } = {}) {
  const id = String(clientId || '');
  if (id.startsWith(REGISTERED_PREFIX)) return registeredClient(env, id);
  if (!isClientDocumentUrl(id)) return null;
  if (!fetchDocument) return { client_id: id, client_name: '', redirectUris: [], auth_method: 'none', kind: 'document' };
  return documentClient(env, id);
}

/** Checks the client secret for confidential registered clients. Public clients (PKCE only) always pass. */
export async function clientSecretOk(env, client, secret) {
  if (!client) return false;
  if (client.auth_method === 'none') return true;
  if (!secret) return false;
  return constantTimeEqual(secret, `lss_${await sign(env, 'oauth-client-secret-v1', client.client_id)}`);
}

/** Saves a validated /oauth/authorize request so the consent page URL stays short. */
export async function createAuthRequest(env, { client, redirectUri, state, codeChallenge, scope }) {
  await ensureConnectorTables(env);
  const now = Date.now();
  await env.DB.prepare('DELETE FROM oauth_requests WHERE expires_at < ?').bind(now).run();
  const id = crypto.randomUUID();
  const { name, host, trusted } = describeClient(client, redirectUri);
  await env.DB.prepare(
    `INSERT INTO oauth_requests
       (id, client_id, client_name, app_host, trusted, redirect_uri, state, code_challenge, scope, expires_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  )
    .bind(id, client.client_id, name, host, trusted ? 1 : 0, redirectUri, String(state || ''), codeChallenge, scope, now + REQUEST_TTL_MS)
    .run();
  return id;
}

export async function getAuthRequest(env, id) {
  await ensureConnectorTables(env);
  const row = await env.DB.prepare('SELECT * FROM oauth_requests WHERE id = ? AND expires_at >= ?')
    .bind(String(id || ''), Date.now())
    .first();
  return row || null;
}

/**
 * Records the answer instead of deleting the request, so the back button or a
 * second tab says "already answered" rather than "expired". Returns false when
 * another tab answered first.
 */
async function markAnswered(env, requestId, decision) {
  const update = await env.DB.prepare('UPDATE oauth_requests SET answered = ? WHERE id = ? AND answered IS NULL')
    .bind(decision, requestId)
    .run();
  return Number(update.meta?.changes ?? 0) > 0;
}

export async function denyAuthRequest(env, request) {
  return markAnswered(env, request.id, 'deny');
}

/** "Allow": reuse this user's grant for the app (or make one) and issue a one-time code. Null if already answered. */
export async function approveAuthRequest(env, request, userId) {
  if (!(await markAnswered(env, request.id, 'allow'))) return null;
  const now = new Date();
  await env.DB.prepare(
    `INSERT OR IGNORE INTO connector_grants (id, user_id, client_id, client_name, redirect_host, trusted, scope, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
  )
    .bind(
      crypto.randomUUID(),
      userId,
      request.client_id,
      request.client_name,
      request.app_host,
      request.trusted ? 1 : 0,
      request.scope,
      now.toISOString()
    )
    .run();
  const grant = await env.DB.prepare(
    'SELECT id FROM connector_grants WHERE user_id = ? AND client_id = ? AND revoked_at IS NULL'
  )
    .bind(userId, request.client_id)
    .first();
  // An app connected before LoginScout recognized it shows its current name from now on. A document
  // app is named by its own website, so its row always follows. A registered app is named by each
  // request's redirect, so its row may only become less trusted or keep its host: a second, known
  // redirect must not turn an "Unrecognized app" row into a trusted one.
  const trusted = request.trusted ? 1 : 0;
  await env.DB.prepare(
    `UPDATE connector_grants SET client_name = ?, redirect_host = ?, trusted = ?
      WHERE id = ? AND (? = 1 OR ? = 0 OR redirect_host = ?)
        AND (client_name != ? OR redirect_host != ? OR trusted != ?)`
  )
    .bind(
      request.client_name,
      request.app_host,
      trusted,
      grant.id,
      isClientDocumentUrl(request.client_id) ? 1 : 0,
      trusted,
      request.app_host,
      request.client_name,
      request.app_host,
      trusted
    )
    .run();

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
    )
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

/** Whether the app is still connected. Checked per tool call: one request can run many calls. */
export async function grantIsActive(env, grantId) {
  const row = await env.DB.prepare('SELECT 1 AS live FROM connector_grants WHERE id = ? AND revoked_at IS NULL')
    .bind(grantId)
    .first();
  return Boolean(row);
}

/** A new sign-in (code exchange) starts a token family; refreshes pass their family on. */
export async function issueTokens(env, { grantId, userId, familyId = crypto.randomUUID() }) {
  const now = Date.now();
  const accessToken = randomSecret('lsa_');
  const refreshToken = randomSecret('lsr_');
  await env.DB.batch([
    env.DB.prepare('DELETE FROM oauth_tokens WHERE grant_id = ? AND expires_at < ?').bind(grantId, now),
    env.DB.prepare(
      'INSERT INTO oauth_tokens (token_hash, kind, grant_id, family_id, user_id, expires_at) VALUES (?, ?, ?, ?, ?, ?)'
    ).bind(await sha256Hex(accessToken), 'access', grantId, familyId, userId, now + ACCESS_TOKEN_TTL_MS),
    env.DB.prepare(
      'INSERT INTO oauth_tokens (token_hash, kind, grant_id, family_id, user_id, expires_at) VALUES (?, ?, ?, ?, ?, ?)'
    ).bind(await sha256Hex(refreshToken), 'refresh', grantId, familyId, userId, now + REFRESH_TOKEN_TTL_MS)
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
 * End one sign-in (a token family). When it was the app's last one and no sign-in code is
 * waiting, the app counts as disconnected and leaves Settings → Connected AI apps.
 */
async function revokeFamily(env, userId, grantId, familyId) {
  await env.DB.prepare('DELETE FROM oauth_tokens WHERE grant_id = ? AND family_id = ? AND user_id = ?')
    .bind(grantId, familyId, userId)
    .run();
  const revoked = await env.DB.prepare(
    `UPDATE connector_grants SET revoked_at = ?
      WHERE id = ? AND user_id = ? AND revoked_at IS NULL
        AND NOT EXISTS (SELECT 1 FROM oauth_tokens WHERE grant_id = ?)
        AND NOT EXISTS (SELECT 1 FROM oauth_codes WHERE grant_id = ? AND expires_at >= ?)`
  )
    .bind(new Date().toISOString(), grantId, userId, grantId, grantId, Date.now())
    .run();
  if (Number(revoked.meta?.changes ?? 0) > 0) await forgetLimits(env, userId, grantId).run();
}

/** A revoked grant's limit rows are never used again. */
function forgetLimits(env, userId, grantId) {
  return env.DB.prepare('DELETE FROM connector_app_limits WHERE bucket IN (?, ?, ?) AND user_id = ?').bind(
    `reads:${grantId}`,
    `writes:${grantId}`,
    `mail:${grantId}`,
    userId
  );
}

/**
 * Refresh tokens rotate. A used token is marked, not deleted, so reuse can be spotted: within
 * a couple of minutes it works once more (two windows refreshing at once, a lost response);
 * any other reuse means it was copied, so that sign-in (its token family) is ended.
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
    const graceUse =
      now - row.used_at <= REFRESH_REUSE_GRACE_MS &&
      Number(
        (await env.DB.prepare('UPDATE oauth_tokens SET reused = 1 WHERE token_hash = ? AND reused = 0').bind(hash).run()).meta
          ?.changes ?? 0
      ) > 0;
    if (!graceUse) {
      await revokeFamily(env, grant.user_id, grant.id, row.family_id);
      return null;
    }
  } else {
    const first = await env.DB.prepare('UPDATE oauth_tokens SET used_at = ? WHERE token_hash = ? AND used_at IS NULL')
      .bind(now, hash)
      .run();
    // Another request used it a moment ago: this one takes the single grace use.
    if (Number(first.meta?.changes ?? 0) === 0) return redeemRefreshToken(env, refreshToken, clientId);
  }
  return issueTokens(env, { grantId: grant.id, userId: grant.user_id, familyId: row.family_id });
}

/**
 * RFC 7009 revocation. A refresh token ends its sign-in (token family); an access token ends
 * just itself. Other devices signed in to the same app keep working. When the caller names a
 * client, the token must belong to it. Without one, holding the token is enough for public
 * clients (whoever has it could use it anyway) but not for clients with a secret.
 */
export async function revokeToken(env, token, clientId = null) {
  await ensureConnectorTables(env);
  const hash = await sha256Hex(token);
  const row = await env.DB.prepare(
    `SELECT t.kind, t.family_id, g.id AS grant_id, g.user_id, g.client_id FROM oauth_tokens t
       JOIN connector_grants g ON g.id = t.grant_id WHERE t.token_hash = ?`
  )
    .bind(hash)
    .first();
  if (!row) return;
  if (clientId) {
    if (row.client_id !== clientId) return;
  } else {
    const owner = await getClient(env, row.client_id, { fetchDocument: false });
    if (owner?.auth_method && owner.auth_method !== 'none') return;
  }
  if (row.kind === 'refresh') {
    await revokeFamily(env, row.user_id, row.grant_id, row.family_id);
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
    `SELECT id, client_name, redirect_host, trusted, created_at, last_used_at FROM connector_grants
      WHERE user_id = ? AND revoked_at IS NULL ORDER BY COALESCE(last_used_at, created_at) DESC`
  )
    .bind(userId)
    .all();
  return (results || []).map((row) => ({ ...row, trusted: Boolean(row.trusted) }));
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
    env.DB.prepare('DELETE FROM oauth_codes WHERE grant_id = ? AND user_id = ?').bind(id, userId),
    forgetLimits(env, userId, id)
  ]);
  return Number(update.meta?.changes ?? 0) > 0;
}

/** Each connected app's hourly limits: password reads, and adds and changes together. */
const ACTION_LIMITS = {
  get_login: { counter: 'reads', perHour: PASSWORD_READS_PER_HOUR },
  add_login: { counter: 'writes', perHour: WRITES_PER_HOUR },
  update_login: { counter: 'writes', perHour: WRITES_PER_HOUR },
  read_inbox: { counter: 'mail', perHour: INBOX_READS_PER_HOUR }
};

/**
 * connector_app_limits.stamps lists when the app's latest actions of one kind happened, oldest
 * first, each as 13 digits (milliseconds) and ';'. Only string functions read it, never a scan,
 * so a check reads one row however busy the app is.
 */
const STAMP_LENGTH = 14;
const stampOf = (ms) => `${String(Math.floor(ms)).padStart(13, '0')};`;
const limitBucket = (grant, action) => `${ACTION_LIMITS[action].counter}:${grant.id}`;
/** Log rows this young with no login name yet are actions still running; the trim leaves them. */
const IN_FLIGHT_MS = 5 * 60 * 1000;

/**
 * Takes a slot when fewer than the limit happened in the last hour: the entry `limit` places from
 * the end is the oldest that could still count, so the slot is free once that one is an hour old.
 * Keeps the newest limit - 1 entries plus the new one. One statement, so parallel calls can't get
 * past the limit, and the limit holds for any 60 minutes, not per clock hour.
 */
async function takeSlot(env, grant, action, at) {
  const span = ACTION_LIMITS[action].perHour * STAMP_LENGTH;
  const row = await env.DB.prepare(
    `INSERT INTO connector_app_limits (bucket, user_id, stamps) VALUES (?, ?, ?)
     ON CONFLICT(bucket) DO UPDATE SET stamps =
       CASE WHEN length(stamps) >= ? THEN substr(stamps, length(stamps) - ? + ${STAMP_LENGTH + 1}) ELSE stamps END
       || excluded.stamps
     WHERE length(stamps) < ? OR CAST(substr(stamps, length(stamps) - ? + 1, 13) AS INTEGER) <= ?
     RETURNING 1 AS taken`
  )
    .bind(limitBucket(grant, action), grant.user_id, stampOf(at), span, span, span, span, at - HOUR_MS)
    .first();
  return Boolean(row);
}

/** Gives back the slot taken at `at`, if it still counts. Never touches another call's slot. */
function giveBackSlot(env, grant, action, at) {
  const entry = `;${stampOf(at)}`;
  return env.DB.prepare(
    `UPDATE connector_app_limits
        SET stamps = substr(stamps, 1, instr(';' || stamps, ?) - 1) || substr(stamps, instr(';' || stamps, ?) + ${STAMP_LENGTH})
      WHERE bucket = ? AND instr(';' || stamps, ?) > 0`
  ).bind(entry, entry, limitBucket(grant, action), entry);
}

/**
 * Takes one of the app's slots for this kind of action, then logs the action before it runs.
 * Returns the reservation { id, at } for completeActivity or cancelActivity, or null when the
 * limit is reached.
 */
export async function reserveActivity(env, grant, action) {
  const at = Date.now();
  if (!(await takeSlot(env, grant, action, at))) return null;
  let row;
  try {
    row = await env.DB.prepare(
      'INSERT INTO connector_activity (grant_id, user_id, action, created_at) VALUES (?, ?, ?, ?) RETURNING id'
    )
      .bind(grant.id, grant.user_id, action, new Date(at).toISOString())
      .first();
  } catch (error) {
    await giveBackSlot(env, grant, action, at)
      .run()
      .catch(() => {});
    throw error;
  }
  // Trim old history now and then: every 50th entry, keeping each user's last 300, and never an
  // action that is still running.
  if (row.id % 50 === 0) {
    await env.DB.prepare(
      `DELETE FROM connector_activity WHERE user_id = ? AND id <= (
         SELECT id FROM connector_activity WHERE user_id = ? ORDER BY id DESC LIMIT 1 OFFSET ?
       ) AND NOT (account_name = '' AND created_at >= ?)`
    )
      .bind(grant.user_id, grant.user_id, ACTIVITY_KEEP, new Date(at - IN_FLIGHT_MS).toISOString())
      .run();
  }
  return { id: row.id, at };
}

/** Fills in which login a reserved log row was about. Throws when the row is gone, so nothing goes unlogged. */
export async function completeActivity(env, reservation, account = {}) {
  const update = await env.DB.prepare('UPDATE connector_activity SET account_id = ?, account_name = ? WHERE id = ?')
    .bind(String(account.id || ''), String(account.name || '').slice(0, 120), reservation.id)
    .run();
  if (Number(update.meta?.changes ?? 0) === 0) throw new Error('The activity log entry is missing.');
}

/** The action failed (unknown id, full vault…): it should not use up the limit or show in the log. */
export async function cancelActivity(env, grant, action, reservation) {
  await env.DB.batch([
    env.DB.prepare('DELETE FROM connector_activity WHERE id = ?').bind(reservation.id),
    giveBackSlot(env, grant, action, reservation.at)
  ]);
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
