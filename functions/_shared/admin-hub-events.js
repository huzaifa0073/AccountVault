/**
 * The admin hub's feed: alerts agents send, and every change they make to a login.
 * A change keeps the login as it was before, so an admin can undo an agent's mistake.
 */
import { isAdminIdentity } from './admin.js';
import { adminEmailsList, saveSharedAccount } from './admin-ops.js';
import { cleanWebUrl } from './admin-projects.js';
import { sendSystemEmail } from './outbound-mail.js';
import { SYSTEM_FROM } from './password-auth.js';

export const ALERT_LEVELS = Object.freeze(['info', 'warning', 'emergency']);
/** Per key per hour. Emergencies are counted on their own, so routine alerts can't use up their room. */
export const ALERTS_PER_HOUR = 30;
export const EMERGENCY_EMAILS_PER_HOUR = 5;
export const EVENT_KEEP_DAYS = 90;
const FEED_LIMIT = 60;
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

/** Open emergencies first, then newest; plus how many are unread in each project. */
export async function listHubEvents(env) {
  const [feed, unread] = await Promise.all([
    env.DB.prepare(
      `SELECT id, project_id, agent, kind, level, title, body, url, created_at, read_at, undone_at,
              (snapshot <> '' AND undone_at IS NULL) AS can_undo
         FROM admin_hub_events
        ORDER BY (level = 'emergency' AND read_at IS NULL) DESC, created_at DESC, rowid DESC
        LIMIT ?`
    )
      .bind(FEED_LIMIT)
      .all(),
    env.DB.prepare('SELECT project_id, COUNT(*) AS count FROM admin_hub_events WHERE read_at IS NULL GROUP BY project_id').all()
  ]);
  return {
    events: (feed.results || []).map(publicEvent),
    unread: Object.fromEntries((unread.results || []).map((row) => [row.project_id, Number(row.count)]))
  };
}

/**
 * A statement that records an agent's change to a login. Run it in the same batch as the change:
 * it only writes if the login is in the key's project at version `guard`.
 * `snapshot` is the login before the change; `version` is the version the change left behind ('' if deleted).
 */
export function accountEventStatement(env, key, { title, accountId, guard, snapshot = null, version = '', quiet = false }) {
  const now = new Date().toISOString();
  return env.DB.prepare(
    `INSERT INTO admin_hub_events
      (id, project_id, key_id, agent, kind, level, title, account_id, snapshot, version, created_at, read_at)
     SELECT ?, ?, ?, ?, 'account', 'info', ?, ?, ?, ?, ?, ?
      WHERE EXISTS (SELECT 1 FROM admin_shared_accounts WHERE id = ? AND project_id = ? AND updated_at = ?)`
  ).bind(
    crypto.randomUUID(),
    key.project.id,
    key.id,
    key.name,
    title,
    accountId,
    snapshot ? JSON.stringify(snapshot) : '',
    version,
    now,
    quiet ? now : null,
    accountId,
    key.project.id,
    guard
  );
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
    env.DB.prepare('DELETE FROM admin_hub_events WHERE read_at IS NOT NULL AND created_at < ?').bind(
      new Date(now - EVENT_KEEP_DAYS * 24 * HOUR_MS).toISOString()
    )
  ]);
  if (!posted?.meta?.changes) fail(`Too many alerts. This key allows ${ALERTS_PER_HOUR} an hour.`, 429, 'rate_limited');
  const emailed = emergency && (await emailEmergency(env, key, { id, title, message, url, createdAt, hourAgo }, deliver));
  return { id, level, emailed };
}

/** True only once the provider accepted the email. The alert is in the hub either way. */
async function emailEmergency(env, key, { id, title, message, url, createdAt, hourAgo }, deliver) {
  const to = isAdminIdentity(env, key.createdBy) ? key.createdBy : adminEmailsList(env).find((email) => email.includes('@'));
  if (!to) return false;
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
      to,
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

/** Marks events read: the given ids, or everything up to `before` (the newest one the admin had on screen). */
export async function markHubEventsRead(env, { ids = [], before = '' } = {}) {
  const now = new Date().toISOString();
  const list = (Array.isArray(ids) ? ids : []).map(String).slice(0, FEED_LIMIT);
  if (list.length) {
    await env.DB.prepare(`UPDATE admin_hub_events SET read_at = ? WHERE read_at IS NULL AND id IN (${list.map(() => '?').join(',')})`)
      .bind(now, ...list)
      .run();
    return;
  }
  if (!before) fail('Choose what to mark as read.');
  // Emergencies are only ever cleared one by one.
  await env.DB.prepare("UPDATE admin_hub_events SET read_at = ? WHERE read_at IS NULL AND level <> 'emergency' AND created_at <= ?")
    .bind(now, String(before))
    .run();
}

/** Puts a login back to how it was before an agent changed or deleted it. */
export async function undoHubEvent(env, rawId) {
  const row = await env.DB.prepare('SELECT id, snapshot, version, undone_at FROM admin_hub_events WHERE id = ?')
    .bind(String(rawId || ''))
    .first();
  if (!row) fail('That change is no longer listed.', 404, 'not_found');
  if (row.undone_at) fail('That change was already undone.', 409, 'conflict');
  if (!row.snapshot) fail("That change can't be undone.", 409, 'conflict');
  const before = JSON.parse(row.snapshot);
  const now = new Date().toISOString();
  try {
    // After an edit the login must still be at the version the agent left. After a deletion it must still be gone.
    return await saveSharedAccount(env, row.version ? { ...before, baseUpdatedAt: row.version } : { ...before, mustBeNew: true }, (saved) => [
      env.DB.prepare(
        `UPDATE admin_hub_events SET undone_at = ?, read_at = COALESCE(read_at, ?)
          WHERE id = ? AND EXISTS (SELECT 1 FROM admin_shared_accounts WHERE id = ? AND updated_at = ?)`
      ).bind(now, now, row.id, saved.id, saved.updatedAt)
    ]);
  } catch (error) {
    if (error?.code === 'stale' || error?.code === 'deleted') {
      fail('This login changed again after that. Undo the newer change first, or edit the login yourself.', 409, 'conflict');
    }
    throw error;
  }
}
