-- One-time Google-signup welcome emails and marketing opt-outs.
-- Additive only. No DROP, no ALTER of existing tables.
--
-- Production apply (once) after merge:
--   npx wrangler d1 execute account-vault-db --remote --file=./migrations/0003_welcome_emails.sql
--
-- Database: account-vault-db
--   id: dc2c1849-a6ec-4a90-b5cb-5643bfa57a1e
--
-- Idempotent (CREATE TABLE IF NOT EXISTS / INSERT OR IGNORE). Safe to re-run.
-- Runtime ensureWelcomeEmailTables also creates these on first isolate after
-- deploy; applying this file still matters so every colo does not pay CREATE
-- TABLE on cold start, and so wrangler-applied schema matches.

CREATE TABLE IF NOT EXISTS welcome_emails (
  user_id TEXT PRIMARY KEY,
  email TEXT NOT NULL,
  sent_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS email_opt_outs (
  user_id TEXT PRIMARY KEY,
  email TEXT NOT NULL,
  opted_out_at TEXT NOT NULL,
  source TEXT NOT NULL DEFAULT 'welcome'
);

CREATE TABLE IF NOT EXISTS schema_meta (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL
);

INSERT OR IGNORE INTO schema_meta (key, value) VALUES
  ('welcome-email', '1');
