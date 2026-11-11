-- AI connector (MCP at /mcp): cached client metadata documents, sign-in requests
-- and codes, tokens, each user's connected apps (grants), their activity log, and
-- hourly counters (per IP for /oauth/authorize, per app for password reads and saves).
-- Additive only. No DROP, no ALTER of existing tables.
--
-- Production apply (once) after merge:
--   npx wrangler d1 execute account-vault-db --remote --file=./migrations/0004_ai_connector.sql
--
-- Idempotent (CREATE ... IF NOT EXISTS / INSERT OR IGNORE). Safe to re-run.
-- Runtime ensureConnectorTables (functions/_shared/connector-store.js) also
-- creates these on first use, so the connector works before this is applied.
-- Keep the two in sync (tests/connector-schema.test.mjs checks it).
--
-- This is schema version 2. A database that already has version 1 (oauth_tokens
-- without family_id) is upgraded by the runtime on its first connector request;
-- on such a database this file stops at the oauth_tokens_family index.

-- One row per AI app that identifies itself with a client metadata document (CIMD).
-- Apps that use dynamic registration need no row: their registration is signed into the client_id.
CREATE TABLE IF NOT EXISTS oauth_clients (
  client_id TEXT PRIMARY KEY,
  client_name TEXT NOT NULL,
  redirect_uris TEXT NOT NULL,
  auth_method TEXT NOT NULL DEFAULT 'none',
  secret_hash TEXT,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS oauth_requests (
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
);
CREATE INDEX IF NOT EXISTS oauth_requests_expires ON oauth_requests(expires_at);

CREATE TABLE IF NOT EXISTS oauth_codes (
  code_hash TEXT PRIMARY KEY,
  client_id TEXT NOT NULL,
  user_id TEXT NOT NULL,
  grant_id TEXT NOT NULL,
  redirect_uri TEXT NOT NULL,
  code_challenge TEXT NOT NULL,
  scope TEXT NOT NULL,
  expires_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS oauth_codes_expires ON oauth_codes(expires_at);

CREATE TABLE IF NOT EXISTS connector_grants (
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
);
CREATE INDEX IF NOT EXISTS connector_grants_user ON connector_grants(user_id);
CREATE UNIQUE INDEX IF NOT EXISTS connector_grants_active ON connector_grants(user_id, client_id) WHERE revoked_at IS NULL;

-- family_id: one sign-in and every token rotated from it. Signing out on one device,
-- or a copied refresh token, ends that family only, not the app's other devices.
CREATE TABLE IF NOT EXISTS oauth_tokens (
  token_hash TEXT PRIMARY KEY,
  kind TEXT NOT NULL,
  grant_id TEXT NOT NULL,
  family_id TEXT NOT NULL DEFAULT '',
  user_id TEXT NOT NULL,
  expires_at INTEGER NOT NULL,
  used_at INTEGER,
  reused INTEGER NOT NULL DEFAULT 0
);
CREATE INDEX IF NOT EXISTS oauth_tokens_grant_expires ON oauth_tokens(grant_id, expires_at);
CREATE INDEX IF NOT EXISTS oauth_tokens_family ON oauth_tokens(family_id);

CREATE TABLE IF NOT EXISTS connector_activity (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  grant_id TEXT NOT NULL,
  user_id TEXT NOT NULL,
  action TEXT NOT NULL,
  account_id TEXT NOT NULL DEFAULT '',
  account_name TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS connector_activity_user ON connector_activity(user_id, id);

CREATE TABLE IF NOT EXISTS connector_rate_limits (
  bucket TEXT PRIMARY KEY,
  count INTEGER NOT NULL,
  window_start INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS schema_meta (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL
);

INSERT OR IGNORE INTO schema_meta (key, value) VALUES
  ('ai-connector', '2');
