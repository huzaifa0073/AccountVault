-- AI connector (MCP at /mcp): cached client metadata documents, sign-in requests
-- and codes, tokens, each user's connected apps (grants), their activity log, and
-- per-IP limits for /oauth/authorize.
-- Additive only. No DROP, no ALTER of existing tables.
--
-- Production apply (once) after merge:
--   npx wrangler d1 execute account-vault-db --remote --file=./migrations/0004_ai_connector.sql
--
-- Idempotent (CREATE ... IF NOT EXISTS / INSERT OR IGNORE). Safe to re-run.
-- Runtime ensureConnectorTables (functions/_shared/connector-store.js) also
-- creates these on first use, so the connector works before this is applied.
-- Keep the two in sync.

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

CREATE TABLE IF NOT EXISTS oauth_tokens (
  token_hash TEXT PRIMARY KEY,
  kind TEXT NOT NULL,
  grant_id TEXT NOT NULL,
  user_id TEXT NOT NULL,
  expires_at INTEGER NOT NULL,
  used_at INTEGER
);
CREATE INDEX IF NOT EXISTS oauth_tokens_grant ON oauth_tokens(grant_id);

CREATE TABLE IF NOT EXISTS connector_activity (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  grant_id TEXT NOT NULL,
  user_id TEXT NOT NULL,
  action TEXT NOT NULL,
  account_id TEXT NOT NULL DEFAULT '',
  account_name TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS connector_activity_grant ON connector_activity(grant_id, action, created_at);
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
  ('ai-connector', '1');
