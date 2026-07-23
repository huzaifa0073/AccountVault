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
