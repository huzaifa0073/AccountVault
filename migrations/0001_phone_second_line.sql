-- Private number second line: outbound SMS, browser voice, usage caps.
-- Additive only. Safe to run once against production D1:
--   npx wrangler d1 execute account-vault-db --remote --file=./migrations/0001_phone_second_line.sql
-- Run the ALTERs (skipping duplicate-column errors) before CREATE INDEX on
-- peer_number. ensurePhoneLineTables does the same at runtime: PR #32 tables,
-- then ALTERs, then new tables/indexes. Never run a destructive DROP.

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

ALTER TABLE phone_messages ADD COLUMN direction TEXT NOT NULL DEFAULT 'inbound';
ALTER TABLE phone_messages ADD COLUMN to_number TEXT NOT NULL DEFAULT '';
ALTER TABLE phone_messages ADD COLUMN peer_number TEXT NOT NULL DEFAULT '';
ALTER TABLE phone_messages ADD COLUMN status TEXT NOT NULL DEFAULT 'received';

ALTER TABLE phone_lines ADD COLUMN voice_credential_id TEXT NOT NULL DEFAULT '';
ALTER TABLE phone_lines ADD COLUMN voice_sip_username TEXT NOT NULL DEFAULT '';

CREATE INDEX IF NOT EXISTS idx_phone_messages_peer ON phone_messages(line_id, peer_number, received_at);
