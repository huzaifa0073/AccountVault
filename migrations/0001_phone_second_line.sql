-- Private number second line: outbound SMS, browser voice, usage caps.
--
-- PR #32 DATABASES ONLY. Run once.
--   npx wrangler d1 execute account-vault-db --remote --file=./migrations/0001_phone_second_line.sql
--
-- This file is not fully idempotent: SQLite cannot ADD COLUMN IF NOT EXISTS.
-- A second run fails on duplicate-column ALTERs — skip those errors and
-- continue, or rely on ensurePhoneLineTables (the runtime path), which
-- ignores duplicate-column errors.
--
-- Empty databases: the PR #32 CREATE TABLE IF NOT EXISTS statements below
-- create phone_messages / phone_lines first so the ALTERs have a table.
-- Production already has those tables from PR #32; IF NOT EXISTS no-ops.
-- Never run a destructive DROP.
--
-- Order matters: original tables → ALTERs → new tables/indexes.
-- Creating idx_phone_messages_peer before peer_number exists rolls back
-- the whole D1 batch.

CREATE TABLE IF NOT EXISTS phone_number_subscriptions (
  user_id TEXT PRIMARY KEY,
  stripe_customer_id TEXT,
  stripe_subscription_id TEXT UNIQUE,
  status TEXT NOT NULL DEFAULT 'inactive',
  current_period_end INTEGER,
  cancel_at_period_end INTEGER NOT NULL DEFAULT 0,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS phone_lines (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  phone_number TEXT NOT NULL,
  provider TEXT NOT NULL,
  provider_order_id TEXT NOT NULL DEFAULT '',
  provider_status TEXT NOT NULL DEFAULT 'ordering',
  status TEXT NOT NULL DEFAULT 'active',
  lapsed_at TEXT,
  release_after TEXT,
  released_at TEXT,
  last_alert_at TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS phone_messages (
  id TEXT PRIMARY KEY,
  line_id TEXT NOT NULL,
  user_id TEXT NOT NULL,
  from_number TEXT NOT NULL DEFAULT '',
  body TEXT NOT NULL DEFAULT '',
  code TEXT NOT NULL DEFAULT '',
  kind TEXT NOT NULL DEFAULT 'sms',
  media_count INTEGER NOT NULL DEFAULT 0,
  received_at TEXT NOT NULL,
  read_at TEXT
);

CREATE TABLE IF NOT EXISTS phone_usage (
  user_id TEXT NOT NULL,
  period TEXT NOT NULL,
  outbound_sms INTEGER NOT NULL DEFAULT 0,
  call_seconds INTEGER NOT NULL DEFAULT 0,
  updated_at TEXT NOT NULL,
  PRIMARY KEY (user_id, period)
);

CREATE TABLE IF NOT EXISTS phone_opt_outs (
  line_id TEXT NOT NULL,
  peer_number TEXT NOT NULL,
  opted_out_at TEXT NOT NULL,
  source TEXT NOT NULL DEFAULT 'stop',
  PRIMARY KEY (line_id, peer_number)
);

CREATE TABLE IF NOT EXISTS phone_calls (
  id TEXT PRIMARY KEY,
  line_id TEXT NOT NULL,
  user_id TEXT NOT NULL,
  direction TEXT NOT NULL,
  peer_number TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'ringing',
  provider_call_id TEXT NOT NULL DEFAULT '',
  started_at TEXT NOT NULL,
  ended_at TEXT,
  duration_seconds INTEGER NOT NULL DEFAULT 0,
  billed_seconds INTEGER NOT NULL DEFAULT 0
);

CREATE INDEX IF NOT EXISTS idx_phone_calls_line ON phone_calls(line_id, started_at DESC);
CREATE INDEX IF NOT EXISTS idx_phone_calls_provider ON phone_calls(provider_call_id);

CREATE TABLE IF NOT EXISTS phone_rate_limits (
  user_id TEXT NOT NULL,
  bucket TEXT NOT NULL,
  window_start TEXT NOT NULL,
  count INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (user_id, bucket, window_start)
);

CREATE TABLE IF NOT EXISTS phone_sms_recipients (
  user_id TEXT NOT NULL,
  day TEXT NOT NULL,
  peer_number TEXT NOT NULL,
  first_at TEXT NOT NULL,
  PRIMARY KEY (user_id, day, peer_number)
);

-- Not idempotent. Skip duplicate-column errors on a re-run.
ALTER TABLE phone_messages ADD COLUMN direction TEXT NOT NULL DEFAULT 'inbound';
ALTER TABLE phone_messages ADD COLUMN to_number TEXT NOT NULL DEFAULT '';
ALTER TABLE phone_messages ADD COLUMN peer_number TEXT NOT NULL DEFAULT '';
ALTER TABLE phone_messages ADD COLUMN status TEXT NOT NULL DEFAULT 'received';

ALTER TABLE phone_lines ADD COLUMN voice_credential_id TEXT NOT NULL DEFAULT '';
ALTER TABLE phone_lines ADD COLUMN voice_sip_username TEXT NOT NULL DEFAULT '';

CREATE INDEX IF NOT EXISTS idx_phone_messages_peer ON phone_messages(line_id, peer_number, received_at);
