/**
 * API keys for one project in the admin hub. An admin hands a key to an AI agent, which manages
 * that project's logins and sends alerts at /api/agent/project. A key never reaches another
 * project, other admin actions, or mailboxes. Only its SHA-256 is stored; it is shown once.
 * Like an emergency login, it only works while the admin who made it is still an admin.
 */
import { isAdminIdentity } from './admin.js';
import { ensureAdminOpsTables } from './admin-ops.js';
import { getProject } from './admin-projects.js';
import { base64Url, sha256Hex } from './mailbox-keys.js';

export const PROJECT_KEY_PREFIX = 'lspk_';
export const PROJECT_KEY_HOURLY_LIMIT = 600;
export const PROJECT_KEYS_PER_PROJECT = 10;
const HOUR_MS = 60 * 60 * 1000;

function fail(message, status = 400, code = 'invalid_input', extra = {}) {
  throw Object.assign(new Error(message), { status, code, ...extra });
}

function publicKey(env, row) {
  return {
    id: row.id,
    projectId: row.project_id,
    name: row.name || '',
    hint: row.key_hint || '',
    createdBy: row.created_by || '',
    works: isAdminIdentity(env, row.created_by),
    createdAt: row.created_at,
    lastUsedAt: row.last_used_at || null
  };
}

/** Every project's active keys, newest first. */
export async function listProjectKeys(env) {
  await ensureAdminOpsTables(env);
  const { results } = await env.DB.prepare(
    `SELECT id, project_id, name, key_hint, created_by, created_at, last_used_at
       FROM admin_project_keys WHERE revoked_at IS NULL ORDER BY created_at DESC LIMIT 500`
  ).all();
  return (results || []).map((row) => publicKey(env, row));
}

/** The returned `key` is never stored or shown again. */
export async function createProjectKey(env, admin, { projectId, name = '' } = {}) {
  await ensureAdminOpsTables(env);
  const project = await getProject(env, String(projectId || '').trim());
  if (!project) fail('That project no longer exists.', 404, 'not_found');
  const label = String(name || '').replace(/\s+/g, ' ').trim().slice(0, 60);
  if (!label) fail('Name the agent that will use this key.');
  const active = await env.DB.prepare('SELECT COUNT(*) AS count FROM admin_project_keys WHERE project_id = ? AND revoked_at IS NULL')
    .bind(project.id)
    .first();
  if (Number(active?.count || 0) >= PROJECT_KEYS_PER_PROJECT) {
    fail(`This project already has ${PROJECT_KEYS_PER_PROJECT} keys. Revoke one first.`, 409, 'limit');
  }
  const key = PROJECT_KEY_PREFIX + base64Url(crypto.getRandomValues(new Uint8Array(30)));
  const row = {
    id: crypto.randomUUID(),
    project_id: project.id,
    name: label,
    key_hint: `${key.slice(0, PROJECT_KEY_PREFIX.length + 4)}…${key.slice(-4)}`,
    created_by: String(admin?.email || ''),
    created_at: new Date().toISOString()
  };
  await env.DB.prepare(
    'INSERT INTO admin_project_keys (id, key_hash, key_hint, project_id, name, created_by, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)'
  )
    .bind(row.id, await sha256Hex(key), row.key_hint, row.project_id, row.name, row.created_by, row.created_at)
    .run();
  return { key, apiKey: publicKey(env, row) };
}

export async function revokeProjectKey(env, id) {
  await ensureAdminOpsTables(env);
  const result = await env.DB.prepare('UPDATE admin_project_keys SET revoked_at = ? WHERE id = ? AND revoked_at IS NULL')
    .bind(new Date().toISOString(), String(id || ''))
    .run();
  if (!result?.meta?.changes) fail('Key not found or already revoked.', 404, 'not_found');
}

/** Only from a header: this key can read and change passwords, so it must not end up in URLs and logs. */
function keyFromRequest(request) {
  const match = (request.headers.get('authorization') || '').match(/^Bearer\s+(\S+)$/i);
  const key = String(match ? match[1] : request.headers.get('x-api-key') || '').trim();
  return key.startsWith(PROJECT_KEY_PREFIX) && key.length <= 120 ? key : '';
}

/**
 * Checks the request's key, counts it against the hourly limit, and returns the one project it is for.
 * @returns {Promise<{ id: string, name: string, createdBy: string, project: { id: string, name: string, url: string } }>}
 */
export async function useProjectKey(env, request, { now = Date.now() } = {}) {
  const key = keyFromRequest(request);
  if (!key) fail('Send the project API key as "Authorization: Bearer lspk_…".', 401, 'unauthorized');
  await ensureAdminOpsTables(env);
  const row = await env.DB.prepare(
    `UPDATE admin_project_keys
        SET last_used_at = ?,
            window_count = CASE WHEN window_start <= ? THEN 1 ELSE window_count + 1 END,
            window_start = CASE WHEN window_start <= ? THEN ? ELSE window_start END
      WHERE key_hash = ? AND revoked_at IS NULL
      RETURNING id, project_id, name, created_by, window_count, window_start`
  )
    .bind(new Date(now).toISOString(), now - HOUR_MS, now - HOUR_MS, now, await sha256Hex(key))
    .first();
  const project = row ? await getProject(env, row.project_id) : null;
  if (!project) fail('This API key is not valid or was revoked.', 401, 'unauthorized');
  if (!isAdminIdentity(env, row.created_by)) fail('The person who made this API key is no longer an admin. Ask for a new key.', 401, 'unauthorized');
  if (Number(row.window_count) > PROJECT_KEY_HOURLY_LIMIT) {
    fail(`Too many requests. This key allows ${PROJECT_KEY_HOURLY_LIMIT} an hour.`, 429, 'rate_limited', {
      retryAfter: Math.max(1, Math.ceil((Number(row.window_start) + HOUR_MS - now) / 1000))
    });
  }
  return { id: row.id, name: row.name || 'Agent', createdBy: row.created_by || '', project };
}
