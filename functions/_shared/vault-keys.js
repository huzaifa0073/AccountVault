/**
 * Per-user AES keys for signed-in vaults (keyMode 'google', used by every sign-in
 * provider). Shared by /api/vault and the AI connector.
 */

export async function ensureGoogleKeyTable(env) {
  // Runtime-safe create so production does not depend on a manual schema migrate.
  await env.DB.prepare(`CREATE TABLE IF NOT EXISTS vault_google_keys (
    user_id TEXT PRIMARY KEY,
    key_b64 TEXT NOT NULL,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
  )`).run();
}

function randomKeyBase64() {
  const bytes = crypto.getRandomValues(new Uint8Array(32));
  let binary = '';
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary);
}

// Google-only mode intentionally trades zero-knowledge encryption for convenience:
// LoginScout stores a random 256-bit AES key in D1 and returns it only to the
// authenticated session on this origin. Username/PIN vaults are encrypted with the PIN.
export async function googleKeyFor(env, userId) {
  await ensureGoogleKeyTable(env);
  const now = new Date().toISOString();
  await env.DB.prepare(
    `INSERT OR IGNORE INTO vault_google_keys (user_id, key_b64, created_at, updated_at)
     VALUES (?, ?, ?, ?)`
  )
    .bind(userId, randomKeyBase64(), now, now)
    .run();
  const row = await env.DB.prepare('SELECT key_b64 FROM vault_google_keys WHERE user_id = ?')
    .bind(userId)
    .first();
  if (!row?.key_b64) throw new Error('Google vault key could not be created.');
  return row.key_b64;
}
