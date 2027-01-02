/**
 * Projects in the admin hub. Each shared login belongs to one project, so one
 * brand's accounts never mix with another's.
 *
 * LoginScout is the built-in project: the dashboard (users, mailboxes, numbers)
 * belongs to it, so it can't be renamed or deleted.
 */
export const MAIN_PROJECT_ID = 'loginscout';
const MAIN_PROJECT = Object.freeze({ id: MAIN_PROJECT_ID, name: 'LoginScout', url: 'https://loginscout.com' });

export const PROJECT_NAME_LIMIT = 40;

export const PROJECTS_TABLE_SQL = `CREATE TABLE IF NOT EXISTS admin_projects (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  url TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
)`;

/**
 * Agents' keys (admin-project-keys.js) and the hub's feed (admin-hub-events.js).
 * An event's kind is 'alert', or what an agent did to a login: 'added', 'changed' or 'deleted'.
 */
export const HUB_TABLES_SQL = Object.freeze([
  `CREATE TABLE IF NOT EXISTS admin_project_keys (
    id TEXT PRIMARY KEY,
    key_hash TEXT NOT NULL UNIQUE,
    key_hint TEXT NOT NULL DEFAULT '',
    project_id TEXT NOT NULL,
    name TEXT NOT NULL DEFAULT '',
    created_by TEXT NOT NULL DEFAULT '',
    created_at TEXT NOT NULL,
    last_used_at TEXT,
    revoked_at TEXT,
    window_start INTEGER NOT NULL DEFAULT 0,
    window_count INTEGER NOT NULL DEFAULT 0
  )`,
  `CREATE TABLE IF NOT EXISTS admin_hub_events (
    id TEXT PRIMARY KEY,
    project_id TEXT NOT NULL,
    key_id TEXT NOT NULL DEFAULT '',
    agent TEXT NOT NULL DEFAULT '',
    kind TEXT NOT NULL,
    level TEXT NOT NULL DEFAULT 'info',
    title TEXT NOT NULL,
    body TEXT NOT NULL DEFAULT '',
    url TEXT NOT NULL DEFAULT '',
    account_id TEXT NOT NULL DEFAULT '',
    snapshot TEXT NOT NULL DEFAULT '',
    created_at TEXT NOT NULL,
    read_at TEXT,
    undone_at TEXT,
    emailed_at TEXT
  )`,
  'CREATE INDEX IF NOT EXISTS idx_admin_hub_events_created ON admin_hub_events(created_at DESC)',
  'CREATE INDEX IF NOT EXISTS idx_admin_hub_events_unread ON admin_hub_events(project_id) WHERE read_at IS NULL'
]);

/** Added once, when the table is created. Deleting one later sticks. */
export const FIRST_PROJECTS = Object.freeze([
  MAIN_PROJECT,
  Object.freeze({ id: 'readsurah', name: 'ReadSurah', url: 'https://readsurah.com' })
]);

function fail(message, status = 400, code = '') {
  throw Object.assign(new Error(message), { status, ...(code ? { code } : {}) });
}

function cleanName(value) {
  const name = String(value || '').replace(/\s+/g, ' ').trim();
  if (!name) fail('Enter a project name.');
  if (name.length > PROJECT_NAME_LIMIT) fail(`Keep the project name to ${PROJECT_NAME_LIMIT} characters or fewer.`);
  return name;
}

/** "readsurah.com" → "https://readsurah.com". Only web links, so a saved link is always safe to click. */
export function cleanWebUrl(value) {
  const text = String(value || '').trim();
  if (!text) return '';
  const hasScheme = /^[a-z][a-z0-9+.-]*:(?!\d)/i.test(text);
  let url = null;
  try {
    url = new URL(hasScheme ? text : `https://${text}`);
  } catch {
    // Reported below.
  }
  if (!url || !['http:', 'https:'].includes(url.protocol) || !url.hostname.includes('.')) {
    fail('Enter a website address like https://example.com, or leave it empty.');
  }
  return url.href.replace(/\/$/, '');
}

/** LoginScout first, then the others in the order they were added. */
export async function listProjects(env) {
  const { results } = await env.DB.prepare('SELECT id, name, url FROM admin_projects WHERE id <> ? ORDER BY created_at ASC, rowid ASC')
    .bind(MAIN_PROJECT_ID)
    .all();
  return [{ ...MAIN_PROJECT }, ...(results || []).map((row) => ({ id: row.id, name: row.name, url: row.url || '' }))];
}

/** @returns {Promise<null | { id: string, name: string, url: string }>} */
export async function getProject(env, id) {
  if (id === MAIN_PROJECT_ID) return { ...MAIN_PROJECT };
  const row = await env.DB.prepare('SELECT id, name, url FROM admin_projects WHERE id = ?').bind(id).first();
  return row ? { id: row.id, name: row.name, url: row.url || '' } : null;
}

/** A readable id for the address bar ("readsurah"), made unique if it is taken. */
function newProjectId(name, taken) {
  const slug = name
    .normalize('NFKD')
    .toLowerCase()
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  const random = crypto.randomUUID().slice(0, 8);
  if (!slug) return `project-${random}`;
  return taken.has(slug) ? `${slug}-${random}` : slug;
}

/** Creates a project, or renames one when `id` is given. */
export async function saveProject(env, raw) {
  const input = raw && typeof raw === 'object' ? raw : {};
  const name = cleanName(input.name);
  const url = cleanWebUrl(input.url);
  const id = String(input.id || '').trim();
  if (id === MAIN_PROJECT_ID) fail("The LoginScout project can't be changed.");

  const projects = await listProjects(env);
  const sameName = projects.find((project) => project.id !== id && project.name.toLowerCase() === name.toLowerCase());
  if (sameName) fail(`You already have a project called ${sameName.name}.`, 409);

  const now = new Date().toISOString();
  if (id) {
    const result = await env.DB.prepare('UPDATE admin_projects SET name = ?, url = ?, updated_at = ? WHERE id = ?')
      .bind(name, url, now, id)
      .run();
    if (!result?.meta?.changes) fail('That project no longer exists.', 404);
    return { id, name, url };
  }

  const created = { id: newProjectId(name, new Set(projects.map((project) => project.id))), name, url };
  await env.DB.prepare('INSERT INTO admin_projects (id, name, url, created_at, updated_at) VALUES (?, ?, ?, ?, ?)')
    .bind(created.id, name, url, now, now)
    .run();
  return created;
}

/** Logins an agent deleted that an admin can still bring back. */
const RESTORABLE = "FROM admin_hub_events WHERE project_id = ? AND kind = 'deleted' AND snapshot <> '' AND undone_at IS NULL";

/**
 * Deletes an empty project with its agent keys and feed. One that still holds logins is refused, so
 * no password is lost with it. If an agent deleted logins that can still be restored, the error code
 * is 'restorable' until `discardDeleted` says to lose those too.
 * The keys must go: a later project may reuse the same id.
 */
export async function deleteProject(env, rawId, { discardDeleted = false } = {}) {
  const id = String(rawId || '').trim();
  if (!id) fail('Project id is required.');
  if (id === MAIN_PROJECT_ID) fail("The LoginScout project can't be deleted.");
  const gone = 'NOT EXISTS (SELECT 1 FROM admin_projects WHERE id = ?)';
  const [result] = await env.DB.batch([
    env.DB.prepare(
      `DELETE FROM admin_projects
        WHERE id = ? AND NOT EXISTS (SELECT 1 FROM admin_shared_accounts WHERE project_id = ?)
          AND (? = 1 OR NOT EXISTS (SELECT 1 ${RESTORABLE}))`
    ).bind(id, id, discardDeleted ? 1 : 0, id),
    env.DB.prepare(`DELETE FROM admin_project_keys WHERE project_id = ? AND ${gone}`).bind(id, id),
    env.DB.prepare(`DELETE FROM admin_hub_events WHERE project_id = ? AND ${gone}`).bind(id, id)
  ]);
  if (!result?.meta?.changes) {
    if (!(await getProject(env, id))) fail('That project no longer exists.', 404);
    const restorable = Number((await env.DB.prepare(`SELECT COUNT(*) AS count ${RESTORABLE}`).bind(id).first())?.count || 0);
    const holdsLogins = await env.DB.prepare('SELECT 1 AS found FROM admin_shared_accounts WHERE project_id = ? LIMIT 1').bind(id).first();
    if (holdsLogins || !restorable) fail('This project still has logins. Move or delete them first.', 409);
    fail(
      `You can still restore ${restorable === 1 ? 'a login' : `${restorable} logins`} an agent deleted here, from Notifications. Deleting the project removes ${restorable === 1 ? 'it' : 'them'} for good.`,
      409,
      'restorable'
    );
  }
  return { id };
}
