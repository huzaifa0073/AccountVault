CREATE TABLE IF NOT EXISTS vault_users (
  username TEXT PRIMARY KEY,
  auth_hash TEXT NOT NULL,
  vault_json TEXT NOT NULL,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);
