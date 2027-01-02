/**
 * /api/agent/project: manage one project's logins and send alerts with a project API key
 * made in the admin hub. Send it as "Authorization: Bearer lspk_…".
 *
 * GET
 *   (default)     the project and its logins, without passwords
 *   ?id=<login>   one login with its password
 * POST JSON { action, … }
 *   addAccount     { platform, title?, category?, username?, email?, password?, url?, notes? }
 *   updateAccount  { id, …only the fields to change }
 *   deleteAccount  { id }
 *   notify         { title, message?, level?: info | warning | emergency, url? }
 * Every change to a login is listed in the hub, where an admin can undo it.
 */
import { json } from '../../_shared/auth.js';
import { accountEventStatements, postAlert } from '../../_shared/admin-hub-events.js';
import { getSharedAccount, listSharedAccounts, saveSharedAccount } from '../../_shared/admin-ops.js';
import { useProjectKey } from '../../_shared/admin-project-keys.js';
import { cleanWebUrl } from '../../_shared/admin-projects.js';

const CORS = {
  'access-control-allow-origin': '*',
  'access-control-allow-methods': 'GET, POST, OPTIONS',
  'access-control-allow-headers': 'authorization, x-api-key, content-type',
  'access-control-max-age': '86400'
};
const HEADERS = { 'cache-control': 'no-store', 'x-robots-tag': 'noindex', ...CORS };
const FIELD_LIMITS = { platform: 60, title: 120, category: 20, username: 200, email: 200, password: 500, url: 500, notes: 4000 };
const CATEGORIES = ['Social', 'Work', 'Gaming'];
const LOGINS_PER_PROJECT = 300;

function fail(message, status = 400, code = 'invalid_input', extra = {}) {
  throw Object.assign(new Error(message), { status, code, ...extra });
}

async function respond(work) {
  try {
    return json({ ok: true, ...(await work()) }, 200, HEADERS);
  } catch (error) {
    const status = Number(error?.status) || 500;
    const ours = status < 500;
    if (!ours) console.error('agent project request failed', error);
    return json(
      {
        ok: false,
        error: ours ? error.message : 'Could not complete the request. Try again shortly.',
        code: ours ? error.code || 'invalid_input' : 'server_error',
        ...(error?.existingId ? { existingId: error.existingId } : {})
      },
      status,
      { ...HEADERS, ...(error?.retryAfter ? { 'retry-after': String(error.retryAfter) } : {}) }
    );
  }
}

function view(account, { withPassword = false } = {}) {
  const { password, projectId: _projectId, ...rest } = account;
  return { ...rest, hasPassword: Boolean(password), ...(withPassword ? { password } : {}) };
}

/** The login fields in a request. A misspelled field is an error, never silently dropped. */
function readFields(body) {
  const fields = {};
  for (const [name, value] of Object.entries(body)) {
    if (name === 'action' || name === 'id') continue;
    if (!Object.hasOwn(FIELD_LIMITS, name)) fail(`Unknown field "${name}". Use ${Object.keys(FIELD_LIMITS).join(', ')}.`);
    if (value !== null && typeof value !== 'string') fail(`${name} must be text.`);
    const text = name === 'password' ? value || '' : (value || '').trim();
    if (text.length > FIELD_LIMITS[name]) fail(`Keep ${name} to ${FIELD_LIMITS[name]} characters or fewer.`);
    fields[name] = text;
  }
  if (fields.platform === '') fail('platform is required, like "Instagram".');
  if (fields.url) fields.url = cleanWebUrl(fields.url);
  if (fields.category !== undefined) {
    const category = CATEGORIES.find((item) => item.toLowerCase() === fields.category.toLowerCase());
    if (!category) fail(`category must be ${CATEGORIES.join(', ')}.`);
    fields.category = category;
  }
  return fields;
}

const handle = (account) => account.username || account.email || account.title;
const plain = (value) => String(value || '').toLowerCase().replace(/^@+/, '');
/** `same` in SQL, given the plain and the exact value. SQLite only lowercases A to Z, hence the exact one. */
const sameSql = (column) => `(lower(ltrim(${column}, '@')) = ? OR ${column} = ?)`;
const same = (a, b) => Boolean(plain(a)) && plain(a) === plain(b);

async function ownAccount(env, key, id) {
  const account = await getSharedAccount(env, String(id || '').trim());
  if (!account || account.projectId !== key.project.id) fail(`No login with that id in ${key.project.name}.`, 404, 'not_found');
  return account;
}

async function projectAccounts(env, key) {
  return (await listSharedAccounts(env)).filter((account) => account.projectId === key.project.id);
}

async function addAccount(env, key, body) {
  if (body.id) fail('addAccount makes a new login, so leave out id. To change one, use updateAccount.');
  const fields = readFields(body);
  if (!fields.platform) fail('platform is required, like "Instagram".');
  const by = plain(fields.username) ? 'username' : 'email';
  if (!plain(fields[by])) fail('Send a username or an email.');
  // Agents retry. The same account again is an update, not a second card.
  const refuseTwin = async () => {
    const accounts = await projectAccounts(env, key);
    const twin = accounts.find((account) => same(account.platform, fields.platform) && same(account[by], fields[by]));
    if (twin) fail('This login is already saved. Change it with updateAccount.', 409, 'exists', { existingId: twin.id });
    if (accounts.length >= LOGINS_PER_PROJECT) fail(`A project can hold ${LOGINS_PER_PROJECT} logins.`, 409, 'limit');
  };
  await refuseTwin();
  try {
    const account = await saveSharedAccount(
      env,
      { ...fields, projectId: key.project.id, mustBeNew: true },
      {
        // The same checks inside the write, for two requests at once.
        only: {
          sql: `NOT EXISTS (SELECT 1 FROM admin_shared_accounts
                             WHERE project_id = ? AND ${sameSql('platform')} AND ${sameSql(by)})
                AND (SELECT COUNT(*) FROM admin_shared_accounts WHERE project_id = ?) < ?`,
          args: [key.project.id, plain(fields.platform), fields.platform, plain(fields[by]), fields[by], key.project.id, LOGINS_PER_PROJECT]
        },
        after: (saved) =>
          accountEventStatements(env, key, {
            kind: 'added',
            title: `Added ${saved.platform} login ${handle(saved)}`,
            accountId: saved.id,
            guard: saved.updatedAt,
            quiet: true
          })
      }
    );
    return { action: 'addAccount', account: view(account) };
  } catch (error) {
    if (error?.code === 'stale') await refuseTwin();
    throw error;
  }
}

async function updateAccount(env, key, body) {
  const before = await ownAccount(env, key, body.id);
  const fields = readFields(body);
  // An empty title means "use the platform's name", as when adding.
  if (fields.title === '') fields.title = fields.platform || before.platform;
  const changed = Object.keys(fields).filter((name) => fields[name] !== before[name]);
  if (!changed.length) return { action: 'updateAccount', changed, account: view(before) };
  const only = (account) => Object.fromEntries(changed.map((name) => [name, account[name]]));
  const account = await saveSharedAccount(
    env,
    { ...before, ...fields, baseUpdatedAt: before.updatedAt },
    {
      before: (saved) =>
        accountEventStatements(env, key, {
          kind: 'changed',
          title: `Changed ${changed.join(', ')} on ${before.platform} login ${handle(before)}`,
          accountId: before.id,
          guard: before.updatedAt,
          snapshot: { before: only(before), after: only(saved) },
          quiet: !changed.some((name) => ['username', 'email', 'password'].includes(name))
        })
    }
  );
  return { action: 'updateAccount', changed, account: view(account) };
}

async function deleteAccount(env, key, body) {
  const before = await ownAccount(env, key, body.id);
  // One transaction: the login is only removed together with the copy that can bring it back.
  const results = await env.DB.batch([
    ...accountEventStatements(env, key, {
      kind: 'deleted',
      title: `Deleted ${before.platform} login ${handle(before)}`,
      accountId: before.id,
      guard: before.updatedAt,
      snapshot: { before }
    }),
    env.DB.prepare('DELETE FROM admin_shared_accounts WHERE id = ? AND project_id = ? AND updated_at = ?').bind(
      before.id,
      key.project.id,
      before.updatedAt
    )
  ]);
  if (!results.at(-1)?.meta?.changes) fail('This login changed just now. Read it again and retry.', 409, 'stale');
  return { action: 'deleteAccount', deleted: before.id };
}

async function notify(env, key, body) {
  return { action: 'notify', alert: await postAlert(env, key, body) };
}

const ACTIONS = { addAccount, updateAccount, deleteAccount, notify };

export function onRequestOptions() {
  return new Response(null, { status: 204, headers: CORS });
}

export function onRequestGet({ request, env }) {
  return respond(async () => {
    const key = await useProjectKey(env, request);
    const id = new URL(request.url).searchParams.get('id');
    if (id) return { project: key.project, account: view(await ownAccount(env, key, id), { withPassword: true }) };
    return { project: key.project, accounts: (await projectAccounts(env, key)).map((account) => view(account)) };
  });
}

export function onRequestPost({ request, env }) {
  return respond(async () => {
    const key = await useProjectKey(env, request);
    const body = await request.json().catch(() => null);
    if (!body || typeof body !== 'object' || Array.isArray(body)) fail('Send a JSON body like {"action":"addAccount", …}.');
    const action = String(body.action || '');
    if (!Object.hasOwn(ACTIONS, action)) fail(`Unknown action. Use ${Object.keys(ACTIONS).join(', ')}.`);
    return ACTIONS[action](env, key, body);
  });
}
