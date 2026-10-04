-- Cheap admin/temp-mail list polls: covering preview + permanent-mailbox indexes.
--
-- Do NOT apply from this agent. Production apply (once) after merge:
--   npx wrangler d1 execute account-vault-db --remote --file=./migrations/0002_d1_read_cap.sql
--
-- Database: account-vault-db
--   id: dc2c1849-a6ec-4a90-b5cb-5643bfa57a1e
--
-- Idempotent (CREATE INDEX IF NOT EXISTS). Safe to re-run.
-- Runtime ensureTempMailTables also creates these indexes on first isolate
-- after deploy; applying this file still matters so every colo does not
-- pay CREATE INDEX on cold start, and so wrangler-applied schema matches.

-- Permanent mailbox list (admin /admin poll). Query must use `permanent = 1`
-- (not COALESCE) so SQLite can use this index.
CREATE INDEX IF NOT EXISTS idx_temp_mailboxes_permanent
  ON temp_mailboxes(permanent, local_part);

-- Latest-message preview without touching body_html / body_text.
CREATE INDEX IF NOT EXISTS idx_temp_mail_messages_address_preview
  ON temp_mail_messages(address, received_at DESC, subject, code);

-- Sidebar / inbox unread counts (partial; needs read_at from prior ALTERs).
CREATE INDEX IF NOT EXISTS idx_temp_mail_messages_user_unread
  ON temp_mail_messages(user_id, address, received_at DESC)
  WHERE read_at IS NULL OR read_at = '';

CREATE INDEX IF NOT EXISTS idx_temp_mail_messages_address_unread
  ON temp_mail_messages(address, received_at DESC)
  WHERE read_at IS NULL OR read_at = '';

-- Lets each isolate skip CREATE/ALTER/backfill after one cheap PK read.
CREATE TABLE IF NOT EXISTS schema_meta (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL
);

INSERT OR IGNORE INTO schema_meta (key, value) VALUES
  ('temp-mail', '3'),
  ('admin-ops', '2'),
  ('billing', '1'),
  ('burner', '1'),
  ('free-temp-mail', '1'),
  ('support', '1'),
  ('pin-attempts', '1'),
  ('admin-user-archive', '1'),
  ('outbound-mail', '1'),
  ('phone-line', '2');
