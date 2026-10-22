CREATE TABLE IF NOT EXISTS vault_users (
  username TEXT PRIMARY KEY,
  auth_hash TEXT NOT NULL,
  vault_json TEXT NOT NULL,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

-- Google-only vaults use a stable random per-user key managed by the service.
-- This intentionally favors automatic unlock over zero-knowledge encryption.
CREATE TABLE IF NOT EXISTS vault_google_keys (
  user_id TEXT PRIMARY KEY,
  key_b64 TEXT NOT NULL,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS vault_subscriptions (
  user_id TEXT PRIMARY KEY,
  stripe_customer_id TEXT UNIQUE,
  stripe_subscription_id TEXT UNIQUE,
  plan TEXT NOT NULL DEFAULT 'free',
  status TEXT NOT NULL DEFAULT 'inactive',
  current_period_end INTEGER,
  cancel_at_period_end INTEGER NOT NULL DEFAULT 0,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS vault_usage (
  user_id TEXT PRIMARY KEY,
  account_count INTEGER NOT NULL DEFAULT 0,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS stripe_events (
  event_id TEXT PRIMARY KEY,
  processed_at TEXT NOT NULL
);

-- Disposable inboxes for New Entry verification codes (own-domain temp mail).
CREATE TABLE IF NOT EXISTS temp_mailboxes (
  address TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  local_part TEXT NOT NULL,
  created_at TEXT NOT NULL,
  expires_at TEXT NOT NULL,
  is_active INTEGER NOT NULL DEFAULT 0,
  kept INTEGER NOT NULL DEFAULT 0,
  label TEXT NOT NULL DEFAULT '',
  permanent INTEGER NOT NULL DEFAULT 0,
  pinned INTEGER NOT NULL DEFAULT 0
);

CREATE INDEX IF NOT EXISTS idx_temp_mailboxes_user ON temp_mailboxes(user_id);
CREATE INDEX IF NOT EXISTS idx_temp_mailboxes_expires ON temp_mailboxes(expires_at);
CREATE INDEX IF NOT EXISTS idx_temp_mailboxes_permanent ON temp_mailboxes(permanent, local_part);

CREATE TABLE IF NOT EXISTS temp_mail_sequences (
  name TEXT PRIMARY KEY,
  next_value INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS temp_mail_messages (
  id TEXT PRIMARY KEY,
  address TEXT NOT NULL,
  user_id TEXT NOT NULL,
  from_addr TEXT NOT NULL,
  subject TEXT NOT NULL,
  body_text TEXT NOT NULL,
  body_html TEXT NOT NULL DEFAULT '',
  code TEXT,
  received_at TEXT NOT NULL,
  read_at TEXT,
  FOREIGN KEY (address) REFERENCES temp_mailboxes(address) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_temp_mail_messages_address ON temp_mail_messages(address, received_at DESC);
CREATE INDEX IF NOT EXISTS idx_temp_mail_messages_user ON temp_mail_messages(user_id, received_at DESC);
CREATE INDEX IF NOT EXISTS idx_temp_mail_messages_address_preview
  ON temp_mail_messages(address, received_at DESC, subject, code);
CREATE INDEX IF NOT EXISTS idx_temp_mail_messages_user_unread
  ON temp_mail_messages(user_id, address, received_at DESC)
  WHERE read_at IS NULL OR read_at = '';
CREATE INDEX IF NOT EXISTS idx_temp_mail_messages_address_unread
  ON temp_mail_messages(address, received_at DESC)
  WHERE read_at IS NULL OR read_at = '';

-- One-time Google-signup welcome mail and marketing opt-outs (see migrations/0003_welcome_emails.sql).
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
