import { normalizeUsername } from './auth.js';
import { SCHEMA_KEYS, ensureSchema } from './schema-meta.js';

export const ADMIN_ARCHIVE_SCHEMA_VERSION = 1;

export async function ensureUserArchive(env) {
  return ensureSchema(env, SCHEMA_KEYS.archive, ADMIN_ARCHIVE_SCHEMA_VERSION, async () => {
    await env.DB.prepare(`CREATE TABLE IF NOT EXISTS admin_user_archive (
      user_id TEXT PRIMARY KEY, archived_at TEXT NOT NULL, archived_by TEXT NOT NULL
    )`).run();
  });
}

// Only admin-list metadata changes. Authentication, billing and owned data stay intact.
export async function setUserArchive(env, admin, { userIds, archived }) {
  if (!Array.isArray(userIds) || !userIds.length || userIds.length > 100 || typeof archived !== 'boolean') {
    throw Object.assign(new Error('Select between 1 and 100 users.'), { status: 400 });
  }
  const ids = [...new Set(userIds.map(normalizeUsername))];
  if (ids.some(id => !id)) throw Object.assign(new Error('Invalid user.'), { status: 400 });
  await ensureUserArchive(env);
  for (const id of ids) {
    const user = await env.DB.prepare('SELECT username FROM vault_users WHERE username = ?').bind(id).first();
    if (!user) throw Object.assign(new Error('User no longer exists. Refresh the list.'), { status: 404 });
  }
  const now = new Date().toISOString();
  await env.DB.batch(ids.map(id => archived
    ? env.DB.prepare(`INSERT INTO admin_user_archive (user_id, archived_at, archived_by) VALUES (?, ?, ?)
        ON CONFLICT(user_id) DO UPDATE SET archived_at = excluded.archived_at, archived_by = excluded.archived_by`)
      .bind(id, now, admin.email)
    : env.DB.prepare('DELETE FROM admin_user_archive WHERE user_id = ?').bind(id)));
  return { count: ids.length, archived };
}
