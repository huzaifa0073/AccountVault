/**
 * The admin hub's feed: alerts agents send, and every change they make to a login.
 * A change keeps what was there before, so an admin can undo an agent's mistake.
 */
import { getSharedAccount, saveSharedAccount } from './admin-ops.js';
import { cleanWebUrl } from './admin-projects.js';
import { sendSystemEmail } from './outbound-mail.js';
import { SYSTEM_FROM } from './password-auth.js';

export const ALERT_LEVELS = Object.freeze(['info', 'warning', 'emergency']);
/** Per key per hour. Emergencies are counted on their own, so routine alerts can't use up their room. */
export const ALERTS_PER_HOUR = 30;
export const EMERGENCY_EMAILS_PER_HOUR = 5;
export const EVENT_KEEP_DAYS = 90;
/** Events on the first page. "Show older" asks for more. */
export const FEED_PAGE = 60;
const FEED_MAX = 5000;
const UNREAD_MAX = 300;
const HOUR_MS = 60 * 60 * 1000;

function fail(message, status = 400, code = 'invalid_input') {
  throw Object.assign(new Error(message), { status, code });
}

/** The saved copy holds a password, so the feed only says whether a change can be undone. */
function publicEvent(row) {
  return {
    id: row.id,
    projectId: row.project_id,
    agent: row.agent,
    kind: row.kind,
    level: row.level,
    title: row.title,
    message: row.body,
    url: row.url,
    createdAt: row.created_at,
    read: Boolean(row.read_at),
    undone: Boolean(row.undone_at),
    canUndo: Boolean(row.can_undo)
  };
}

/**
 * The newest `limit` events plus the unread ones from before that, so a busy agent can't push an
 * alert or a deletion out of sight. Open emergencies come first, then newest.
 * Also: whether there are `older` events, and how many are unread in each project.
 */
export async function listHubEvents(env, { limit } = {}) {
  const take = Math.min(Math.max(Math.trunc(Number(limit)) || FEED_PAGE, FEED_PAGE), FEED_MAX);
  // Agents' requests tidy up too, but a quiet hub must not keep old passwords either.
  const expired = await env.DB.prepare("SELECT 1 AS found FROM admin_hub_events WHERE created_at < ? AND (read_at IS NOT NULL OR snapshot <> '') LIMIT 1")
    .bind(keepSince())
    .first();
  if (expired) await env.DB.batch(pruneStatements(env));
  const [feed, unread, total] = await Promise.all([
    env.DB.prepare(
      `SELECT id, project_id, agent, kind, level, title, body, url, created_at, read_at, undone_at,
              (snapshot <> '' AND undone_at IS NULL) AS can_undo
         FROM admin_hub_events
        WHERE id IN (SELECT id FROM (SELECT id FROM admin_hub_events ORDER BY created_at DESC, rowid DESC LIMIT ?))
           OR id IN (SELECT id FROM (SELECT id FROM admin_hub_events WHERE read_at IS NULL
                      ORDER BY (level = 'emergency') DESC, (kind = 'deleted') DESC, created_at DESC, rowid DESC LIMIT ?))
        ORDER BY (level = 'emergency' AND read_at IS NULL) DESC, created_at DESC, rowid DESC`
    )
      .bind(take, UNREAD_MAX)
      .all(),
    env.DB.prepare('SELECT project_id, COUNT(*) AS count FROM admin_hub_events WHERE read_at IS NULL GROUP BY project_id').all(),
    env.DB.prepare('SELECT COUNT(*) AS count FROM admin_hub_events').first()
  ]);
  const events = (feed.results || []).map(publicEvent);
  return {
    events,
    older: Number(total?.count || 0) > events.length && take < FEED_MAX,
    unread: Object.fromEntries((unread.results || []).map((row) => [row.project_id, Number(row.count)]))
  };
}

const keepSince = (now = Date.now()) => new Date(now - EVENT_KEEP_DAYS * 24 * HOUR_MS).toISOString();

/** After 90 days a read event goes. One nobody has read stays listed, without its copy of the login. */
function pruneStatements(env, now = Date.now()) {
  const cutoff = keepSince(now);
  return [
    env.DB.prepare('DELETE FROM admin_hub_events WHERE created_at < ? AND read_at IS NOT NULL').bind(cutoff),
    env.DB.prepare("UPDATE admin_hub_events SET snapshot = '' WHERE created_at < ? AND snapshot <> ''").bind(cutoff)
  ];
}

/**
 * Statements that record what an agent did to a login. Run them in the same batch as the change:
 * the event is only written if the login is in the key's project at version `guard`.
 * `snapshot` is what undo needs: { before } for a deletion (the whole login), or { before, after }
 * with only the changed fields.
 * @param {{ kind: 'added' | 'changed' | 'deleted', title: string, accountId: string, guard: string, snapshot?: any, quiet?: boolean }} event
 */
export function accountEventStatements(env, key, { kind, title, accountId, guard, snapshot = null, quiet = false }) {
  const now = new Date().toISOString();
  return [
    env.DB.prepare(
      `INSERT INTO admin_hub_events
        (id, project_id, key_id, agent, kind, level, title, account_id, snapshot, created_at, read_at)
       SELECT ?, ?, ?, ?, ?, 'info', ?, ?, ?, ?, ?
        WHERE EXISTS (SELECT 1 FROM admin_shared_accounts WHERE id = ? AND project_id = ? AND updated_at = ?)`
    ).bind(
      crypto.randomUUID(),
      key.project.id,
      key.id,
      key.name,
      kind,
      title,
      accountId,
      snapshot ? JSON.stringify(snapshot) : '',
      now,
      quiet ? now : null,
      accountId,
      key.project.id,
      guard
    ),
    ...pruneStatements(env)
  ];
}

function alertText(value, label, max) {
  if (value === undefined || value === null) return '';
  if (typeof value !== 'string') fail(`${label} must be text.`);
  const text = value.trim();
  if (text.length > max) fail(`Keep ${label} to ${max} characters or fewer.`);
  return text;
}

/** Posts an agent's alert to the hub. An emergency is also emailed to the admin who made the key. */
export async function postAlert(env, key, input, { now = Date.now(), deliver = sendSystemEmail } = {}) {
  const level = String(input.level || 'info').trim().toLowerCase();
  if (!ALERT_LEVELS.includes(level)) fail('level must be info, warning or emergency.');
  const title = alertText(input.title, 'title', 140).replace(/\s+/g, ' ');
  if (!title) fail('title is required.');
  const message = alertText(input.message, 'message', 4000);
  const url = cleanWebUrl(alertText(input.url, 'url', 500));
  const emergency = level === 'emergency';
  const hourAgo = new Date(now - HOUR_MS).toISOString();
  const createdAt = new Date(now).toISOString();
  const id = crypto.randomUUID();

  const [posted] = await env.DB.batch([
    env.DB.prepare(
      `INSERT INTO admin_hub_events (id, project_id, key_id, agent, kind, level, title, body, url, created_at)
       SELECT ?, ?, ?, ?, 'alert', ?, ?, ?, ?, ?
        WHERE (SELECT COUNT(*) FROM admin_hub_events
                WHERE key_id = ? AND kind = 'alert' AND created_at > ? AND (level = 'emergency') = ?) < ?`
    ).bind(id, key.project.id, key.id, key.name, level, title, message, url, createdAt, key.id, hourAgo, emergency ? 1 : 0, ALERTS_PER_HOUR),
    ...pruneStatements(env, now)
  ]);
  if (!posted?.meta?.changes) fail(`Too many alerts. This key allows ${ALERTS_PER_HOUR} an hour.`, 429, 'rate_limited');
  const emailed = emergency && (await emailEmergency(env, key, { id, title, message, url, createdAt, hourAgo }, deliver));
  return { id, level, emailed };
}

/** True only once the provider accepted the email. The alert is in the hub either way. */
async function emailEmergency(env, key, { id, title, message, url, createdAt, hourAgo }, deliver) {
  try {
    const claimed = await env.DB.prepare(
      `UPDATE admin_hub_events SET emailed_at = ?
        WHERE id = ? AND (SELECT COUNT(*) FROM admin_hub_events WHERE project_id = ? AND emailed_at > ?) < ?`
    )
      .bind(createdAt, id, key.project.id, hourAgo, EMERGENCY_EMAILS_PER_HOUR)
      .run();
    if (!claimed?.meta?.changes) return false;
    await deliver(env, {
      from: SYSTEM_FROM,
      to: [key.createdBy],
      subject: `Emergency in ${key.project.name}: ${title}`,
      text: [
        `${key.name} reported an emergency in ${key.project.name}.`,
        title,
        message,
        url,
        `Open the hub: https://loginscout.com/admin?project=${encodeURIComponent(key.project.id)}`
      ]
        .filter(Boolean)
        .join('\n\n')
    });
    return true;
  } catch (error) {
    console.error('emergency email failed', error?.message);
    return false;
  }
}

/** Marks exactly these events read, so nothing the admin hasn't been shown is ever cleared. */
export async function markHubEventsRead(env, ids) {
  const list = Array.isArray(ids) ? ids.map(String).slice(0, FEED_MAX + UNREAD_MAX) : [];
  if (!list.length) fail('Choose what to mark as read.');
  await env.DB.batch([
    env.DB.prepare('UPDATE admin_hub_events SET read_at = ? WHERE read_at IS NULL AND id IN (SELECT value FROM json_each(?))').bind(
      new Date().toISOString(),
      JSON.stringify(list)
    ),
    ...pruneStatements(env)
  ]);
}

/**
 * Takes back one thing an agent did. A deleted login comes back whole. For a change, only the fields
 * that change touched go back, and only if they still hold what the agent wrote: newer edits are kept.
 */
export async function undoHubEvent(env, rawId) {
  const row = await env.DB.prepare('SELECT id, kind, account_id, snapshot, undone_at FROM admin_hub_events WHERE id = ?')
    .bind(String(rawId || ''))
    .first();
  if (!row) fail('That change is no longer listed.', 404, 'not_found');
  if (row.undone_at) fail('That change was already undone.', 409, 'conflict');
  if (!row.snapshot) fail("That change can't be undone.", 409, 'conflict');
  const { before, after } = JSON.parse(row.snapshot);
  const now = new Date().toISOString();
  // Commits with the save and checks the same thing as the save, so both happen or neither does.
  const markUndone = (check, ...args) =>
    env.DB.prepare(`UPDATE admin_hub_events SET undone_at = ?, read_at = COALESCE(read_at, ?) WHERE id = ? AND undone_at IS NULL AND ${check}`).bind(
      now,
      now,
      row.id,
      ...args
    );
  const changedAgain = 'This login changed again after that. Undo the newer change first, or edit the login yourself.';
  try {
    if (row.kind === 'deleted') {
      const absent = 'NOT EXISTS (SELECT 1 FROM admin_shared_accounts WHERE id = ?)';
      return await saveSharedAccount(env, { ...before, mustBeNew: true }, { before: () => [markUndone(absent, row.account_id)] });
    }
    const current = await getSharedAccount(env, row.account_id);
    if (!current) fail('This login was deleted after that. Undo the deletion first.', 409, 'conflict');
    if (Object.keys(after).some((name) => current[name] !== after[name])) fail(changedAgain, 409, 'conflict');
    const unchanged = 'EXISTS (SELECT 1 FROM admin_shared_accounts WHERE id = ? AND updated_at = ?)';
    return await saveSharedAccount(
      env,
      { ...current, ...before, baseUpdatedAt: current.updatedAt },
      { before: () => [markUndone(unchanged, current.id, current.updatedAt)] }
    );
  } catch (error) {
    if (error?.code === 'stale' || error?.code === 'deleted') fail(changedAgain, 409, 'conflict');
    throw error;
  }
}
