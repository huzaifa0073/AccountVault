-- AI connector (MCP at /mcp): cached client metadata documents, sign-in requests
-- and codes, tokens, each user's connected apps (grants), their activity log, and
-- limits (per IP for /oauth/authorize, per app for password reads and saves).
-- Additive only. No DROP, no ALTER of existing tables.
--
-- Optional. Runtime ensureConnectorTables (functions/_shared/connector-store.js)
-- creates exactly these tables on the first connector request, so the connector
-- works without this file. To create them ahead of time on a new database:
--   npx wrangler d1 execute account-vault-db --remote --file=./migrations/0004_ai_connector.sql
-- A remote --file run goes through D1's import, which pauses the database while
-- it runs; once the code has created the tables it changes nothing, so skip it.
--
-- Idempotent (CREATE ... IF NOT EXISTS / INSERT OR IGNORE) on an empty database or
-- one already at this version. Keep it in sync with the code: the test "migration
-- 0004 makes exactly the tables the code makes" in tests/connector-flow.test.mjs
-- checks it.
--
-- This is schema version 3. A database made by an earlier build of the connector
-- (missing columns) is upgraded by the runtime on its first connector request.
-- On such a database this file either fails as a whole (wrangler runs it as one
-- batch, so nothing is applied) or leaves the recorded version as it was; either
-- way the runtime upgrade then completes it, and after that the file runs cleanly.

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

-- Per-IP limits for /oauth/authorize.
CREATE TABLE IF NOT EXISTS connector_rate_limits (
  bucket TEXT PRIMARY KEY,
  count INTEGER NOT NULL,
  window_start INTEGER NOT NULL
);

-- Each connected app's rolling-hour limits: stamps lists when its latest actions of one
-- kind happened, oldest first, each as 13 digits (milliseconds) and ';'.
CREATE TABLE IF NOT EXISTS connector_app_limits (
  bucket TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  stamps TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS connector_app_limits_user ON connector_app_limits(user_id);

CREATE TABLE IF NOT EXISTS schema_meta (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL
);

INSERT OR IGNORE INTO schema_meta (key, value) VALUES
  ('ai-connector', '3');
