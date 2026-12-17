import { identityMatchesAllowlist, normalizeUsername, parseAllowlist } from './auth.js';
import { FIRST_PROJECTS, HUB_TABLES_SQL, MAIN_PROJECT_ID, PROJECTS_TABLE_SQL, getProject } from './admin-projects.js';
import { stripeRequest } from './billing.js';
import { memoryGet, memorySet } from './short-cache.js';
import { SCHEMA_KEYS, ensureSchema } from './schema-meta.js';
import {
  fivesimFetch,
  loadActivationOrder,
  normalizeCountries,
  normalizeProducts,
  POPULAR_COUNTRIES,
  POPULAR_PRODUCTS,
  publicOrderView,
  sanitizeCountry,
  sanitizeOperator,
  sanitizeOrderId,
  sanitizeProduct
} from './fivesim.js';
import {
  decodeMimeEncodedWords,
  latestMessagesForAddresses,
  mailboxPublicView,
  normalizeRecipientAddress,
  repairMojibake,
  summarizeMessagePreview,
  TEMP_MAIL_INBOX_LIMIT,
  TEMP_MAIL_KEEP_TTL_MS,
  TEMP_MAIL_PREVIEW_LIMIT
} from './temp-mail.js';

export function ownerAllowlist(env) {
  const owners = parseAllowlist(env?.OWNER_EMAILS || '');
  return owners.size ? owners : parseAllowlist(env?.ADMIN_EMAILS || env?.ADMIN_USERNAMES || '');
}

export function isOwnerIdentity(env, userId) {
  return identityMatchesAllowlist(ownerAllowlist(env), userId);
}

export function adminEmailsList(env) {
  return [...parseAllowlist(env?.ADMIN_EMAILS || env?.ADMIN_USERNAMES || '')];
}

export function permanentMailDomain(env) {
  return (
    String(env.PERMANENT_MAIL_DOMAIN || env.BRANDED_MAIL_DOMAIN || 'loginscout.com')
      .trim()
      .toLowerCase()
      .replace(/^@/, '') || 'loginscout.com'
  );
}

export function permanentMailboxLocals(env) {
  const raw = String(env.PERMANENT_MAILBOX_LOCALS || 'main,huz,scoutark')
    .split(',')
    .map((entry) =>
      String(entry || '')
        .trim()
        .toLowerCase()
        .replace(/[^a-z0-9._+-]/g, '')
    )
    .filter(Boolean);
  return raw.length ? [...new Set(raw)] : ['main', 'huz', 'scoutark'];
}

export function numberCreditPacks(env) {
  return [
    { id: '1', credits: 1, priceId: String(env.STRIPE_PRICE_NUMBER_CREDIT_1 || '').trim() },
    { id: '5', credits: 5, priceId: String(env.STRIPE_PRICE_NUMBER_CREDIT_5 || '').trim() },
    { id: '10', credits: 10, priceId: String(env.STRIPE_PRICE_NUMBER_CREDIT_10 || '').trim() }
  ].filter((pack) => pack.priceId);
}

export const ADMIN_OPS_SCHEMA_VERSION = 4;

export async function ensureAdminOpsTables(env) {
  if (!env.DB) throw new Error('D1 database binding DB is not configured.');
  return ensureSchema(env, SCHEMA_KEYS.adminOps, ADMIN_OPS_SCHEMA_VERSION, () => createAdminOpsTables(env));
}

async function createAdminOpsTables(env) {
  const now = nowIso();
  await env.DB.batch([
    env.DB.prepare(`CREATE TABLE IF NOT EXISTS number_credits (
      user_id TEXT PRIMARY KEY,
      balance INTEGER NOT NULL DEFAULT 0,
      updated_at TEXT NOT NULL
    )`),
    env.DB.prepare(`CREATE TABLE IF NOT EXISTS admin_number_orders (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      phone TEXT NOT NULL DEFAULT '',
      country TEXT NOT NULL DEFAULT '',
      operator TEXT NOT NULL DEFAULT '',
      product TEXT NOT NULL DEFAULT '',
      status TEXT NOT NULL DEFAULT '',
      payload TEXT NOT NULL DEFAULT '{}',
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    )`),
    env.DB.prepare(
      `CREATE INDEX IF NOT EXISTS idx_admin_number_orders_updated ON admin_number_orders(updated_at DESC)`
    ),
    env.DB.prepare(`CREATE TABLE IF NOT EXISTS admin_shared_accounts (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL DEFAULT '',
      platform TEXT NOT NULL DEFAULT '',
      category TEXT NOT NULL DEFAULT 'Social',
      username TEXT NOT NULL DEFAULT '',
      email TEXT NOT NULL DEFAULT '',
      password TEXT NOT NULL DEFAULT '',
      url TEXT NOT NULL DEFAULT '',
      notes TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL DEFAULT '',
      updated_at TEXT NOT NULL,
      project_id TEXT NOT NULL DEFAULT '${MAIN_PROJECT_ID}'
    )`),
    env.DB.prepare(PROJECTS_TABLE_SQL),
    ...HUB_TABLES_SQL.map((sql) => env.DB.prepare(sql)),
    ...FIRST_PROJECTS.map((project) =>
      env.DB.prepare('INSERT OR IGNORE INTO admin_projects (id, name, url, created_at, updated_at) VALUES (?, ?, ?, ?, ?)')
        .bind(project.id, project.name, project.url, now, now)
    )
  ]);

  for (const statement of [
    `ALTER TABLE admin_number_orders ADD COLUMN payload TEXT NOT NULL DEFAULT '{}'`,
    `ALTER TABLE admin_number_orders ADD COLUMN credit_refunded INTEGER NOT NULL DEFAULT 0`,
    `ALTER TABLE admin_shared_accounts ADD COLUMN created_at TEXT NOT NULL DEFAULT ''`,
    // Logins saved before projects existed all belong to LoginScout.
    `ALTER TABLE admin_shared_accounts ADD COLUMN project_id TEXT NOT NULL DEFAULT '${MAIN_PROJECT_ID}'`
  ]) {
    try {
      await env.DB.prepare(statement).run();
    } catch {
      // Column already exists.
    }
  }

  try {
    await env.DB.prepare(
      `UPDATE admin_shared_accounts
       SET created_at = COALESCE(NULLIF(created_at, ''), updated_at, ?)
       WHERE created_at IS NULL OR created_at = ''`
    )
      .bind(nowIso())
      .run();
  } catch {
    // Older local tables may not have created_at until the ALTER above lands.
  }

  // The ALTERs above ignore errors. Reading logins needs this column, so if it is missing
  // throw: the schema version is not written and the next request tries again.
  await env.DB.prepare('SELECT project_id FROM admin_shared_accounts LIMIT 1').first();
}

function fail(message, status = 400, code = '') {
  const error = new Error(message);
  error.status = status;
  if (code) error.code = code;
  throw error;
}

function nowIso() {
  return new Date().toISOString();
}

function farFutureIso() {
  return new Date(Date.now() + TEMP_MAIL_KEEP_TTL_MS * 40).toISOString();
}

export async function listPermanentMailboxes(env, { limit = 50 } = {}) {
  const domain = permanentMailDomain(env);
  const locals = permanentMailboxLocals(env);
  const protectedAddresses = new Set(locals.map((local) => `${local}@${domain}`));
  const take = Math.min(Math.max(Number(limit) || 50, 1), 80);
  const { results } = await env.DB.prepare(
    `SELECT address, user_id, local_part, created_at, expires_at, is_active, kept, label
     FROM temp_mailboxes
     WHERE permanent = 1 AND address LIKE ?
     ORDER BY local_part ASC
     LIMIT ?`
  )
    .bind(`%@${domain}`, take)
    .all();

  const boxes = results || [];
  const appearances = await loadMailboxAppearances(env);
  const previews = await latestMessagesForAddresses(
    env,
    boxes.map((row) => row.address),
    { limit: TEMP_MAIL_PREVIEW_LIMIT }
  );

  return boxes.map((row) => {
    const address = row.address;
    const summary = summarizeMessagePreview(previews.get(address) || []);
    return {
      address,
      userId: row.user_id || '',
      label: row.label || address.split('@')[0],
      protected: protectedAddresses.has(address),
      appearance: appearances.get(address) || null,
      messageCount: summary.messageCount,
      messageCountCapped: summary.messageCountCapped,
      // Read state lives on the server (read_at), so badges are right on every
      // device and survive clearing the browser cache.
      unreadCount: summary.unreadCount,
      unreadCapped: summary.messageCountCapped && summary.unreadCount >= summary.messageCount,
      latestSubject: repairMojibake(decodeMimeEncodedWords(summary.latestSubject || '')) || 'No messages yet',
      latestReceivedAt: summary.latestReceivedAt || null,
      latestCode: summary.latestCode || null
    };
  });
}

export async function ensurePermanentMailboxes(env, ownerId) {
  const domain = permanentMailDomain(env);
  const locals = permanentMailboxLocals(env);
  const owner = normalizeUsername(ownerId) || 'admin';
  const expires = farFutureIso();
  const created = nowIso();
  let seeded = 0;

  for (const local of locals) {
    const address = `${local}@${domain}`;
    const existing = await env.DB.prepare('SELECT address, COALESCE(permanent, 0) AS permanent FROM temp_mailboxes WHERE address = ?')
      .bind(address)
      .first();
    if (existing) {
      // A configured name must not silently convert a user's temporary inbox.
      if (!Number(existing.permanent)) continue;
      await env.DB.prepare(
        `UPDATE temp_mailboxes
         SET permanent = 1, kept = 1, expires_at = ?, label = CASE WHEN label = '' THEN ? ELSE label END
         WHERE address = ?`
      )
        .bind(expires, local, address)
        .run()
        .catch(() => {});
      continue;
    }
    await env.DB.prepare(
      `INSERT INTO temp_mailboxes
        (address, user_id, local_part, created_at, expires_at, is_active, kept, label, permanent)
       VALUES (?, ?, ?, ?, ?, 0, 1, ?, 1)`
    )
      .bind(address, owner, local, created, expires, local)
      .run();
    seeded += 1;
  }

  return { seeded, mailboxes: await listPermanentMailboxes(env) };
}

export async function loadPermanentInbox(env, address, limit = TEMP_MAIL_INBOX_LIMIT, offset = 0) {
  const normalized = normalizeRecipientAddress(address);
  if (!normalized) fail('Choose an inbox address.');
  const take = Math.min(Math.max(Number(limit) || TEMP_MAIL_INBOX_LIMIT, 1), 100);
  const skip = Math.max(Number(offset) || 0, 0);

  const row = await env.DB.prepare(
    `SELECT address, user_id, local_part, created_at, expires_at, is_active, kept, label
     FROM temp_mailboxes WHERE address = ? AND COALESCE(permanent, 0) = 1`
  )
    .bind(normalized)
    .first();
  if (!row) fail('Inbox not found.', 404);

  const { results } = await env.DB.prepare(
    `SELECT id, address, user_id, from_addr, subject, body_text, body_html, code, received_at, read_at
     FROM temp_mail_messages
     WHERE address = ?
     ORDER BY received_at DESC
     LIMIT ? OFFSET ?`
  )
    .bind(normalized, take, skip)
    .all();

  const view = mailboxPublicView(row, results || []);
  view.limit = take;
  view.offset = skip;
  view.hasMore = (results || []).length >= take;
  return view;
}

/**
 * Marks permanent-mailbox mail read: one message, one mailbox, or (no
 * address) every permanent mailbox. Only touches permanent inboxes.
 */
export async function markPermanentRead(env, { address = '', messageId = '' } = {}) {
  const now = new Date().toISOString();
  const id = String(messageId || '').trim();
  const normalized = address ? normalizeRecipientAddress(address) : '';
  if (address && !normalized) fail('Choose an inbox address.');
  const permanent = `address IN (SELECT address FROM temp_mailboxes WHERE COALESCE(permanent, 0) = 1)`;
  const unread = `(read_at IS NULL OR read_at = '')`;
  let statement;
  if (id) {
    if (!normalized) fail('Inbox address is required.');
    statement = env.DB.prepare(`UPDATE temp_mail_messages SET read_at = ? WHERE id = ? AND address = ? AND ${unread} AND ${permanent}`).bind(now, id, normalized);
  } else if (normalized) {
    statement = env.DB.prepare(`UPDATE temp_mail_messages SET read_at = ? WHERE address = ? AND ${unread} AND ${permanent}`).bind(now, normalized);
  } else {
    statement = env.DB.prepare(`UPDATE temp_mail_messages SET read_at = ? WHERE ${unread} AND ${permanent}`).bind(now);
  }
  const result = await statement.run();
  return { marked: Number(result?.meta?.changes || 0) };
}

/** Marks one permanent-mailbox message unread again. */
export async function markPermanentUnread(env, { address = '', messageId = '' } = {}) {
  const id = String(messageId || '').trim();
  const normalized = normalizeRecipientAddress(address);
  if (!id) fail('Message id is required.');
  if (!normalized) fail('Inbox address is required.');
  const result = await env.DB.prepare(
    `UPDATE temp_mail_messages SET read_at = NULL
      WHERE id = ? AND address = ? AND address IN (SELECT address FROM temp_mailboxes WHERE COALESCE(permanent, 0) = 1)`
  )
    .bind(id, normalized)
    .run();
  if (!Number(result?.meta?.changes || 0)) fail('Message not found.', 404);
  return { marked: 1 };
}

export async function deletePermanentMessage(env, { messageId, address }) {
  const id = String(messageId || '').trim();
  const normalized = normalizeRecipientAddress(address);
  if (!id) fail('Message id is required.');
  if (!normalized) fail('Inbox address is required.');

  const mailbox = await env.DB.prepare(
    'SELECT address FROM temp_mailboxes WHERE address = ? AND COALESCE(permanent, 0) = 1'
  ).bind(normalized).first();
  if (!mailbox) fail('Inbox not found.', 404);

  const existing = await env.DB.prepare(
    'SELECT id FROM temp_mail_messages WHERE id = ? AND address = ?'
  )
    .bind(id, normalized)
    .first();
  if (!existing) fail('Message not found.', 404);

  await env.DB.prepare('DELETE FROM temp_mail_messages WHERE id = ? AND address = ?')
    .bind(id, normalized)
    .run();
  return { ok: true, messageId: id, address: normalized };
}

export async function assignPermanentMailbox(env, { address, userId }) {
  const normalized = normalizeRecipientAddress(address);
  const owner = normalizeUsername(userId);
  if (!normalized) fail('Inbox address is required.');
  if (!owner) fail('Enter an owner username or email.');

  const existing = await env.DB.prepare('SELECT address FROM temp_mailboxes WHERE address = ? AND COALESCE(permanent, 0) = 1')
    .bind(normalized)
    .first();
  if (!existing) fail('Inbox not found.', 404);

  const existingOwner = await requireExistingMailboxOwner(env, owner);

  await env.DB.prepare(
    `UPDATE temp_mailboxes
     SET user_id = ?, kept = 1, expires_at = ?, label = COALESCE(NULLIF(label, ''), local_part)
     WHERE address = ? AND COALESCE(permanent, 0) = 1`
  )
    .bind(existingOwner, farFutureIso(), normalized)
    .run();

  return {
    mailbox: {
      address: normalized,
      userId: existingOwner
    }
  };
}

async function requireExistingMailboxOwner(env, userId) {
  const owner = normalizeUsername(userId);
  if (!owner) fail('Choose an existing LoginScout user.');
  const user = await env.DB.prepare('SELECT username FROM vault_users WHERE username = ? COLLATE NOCASE')
    .bind(owner)
    .first();
  if (!user) fail('Choose an existing LoginScout user.', 404);
  return user.username;
}

export async function createPermanentMailbox(env, { localPart, displayName, userId }) {
  const local = String(localPart || '').trim().toLowerCase();
  if (!/^[a-z0-9](?:[a-z0-9._-]{0,62}[a-z0-9])?$/.test(local) || local.includes('..')) {
    fail('Use 1-64 letters, numbers, dots, hyphens, or underscores for the address.');
  }
  const address = `${local}@loginscout.com`;
  const owner = await requireExistingMailboxOwner(env, userId);
  const label = String(displayName || '').trim().slice(0, 80) || local;
  const created = nowIso();

  const inserted = await env.DB.prepare(
    `INSERT INTO temp_mailboxes
      (address, user_id, local_part, created_at, expires_at, is_active, kept, label, permanent)
     SELECT ?, ?, ?, ?, ?, 0, 1, ?, 1
     WHERE NOT EXISTS (SELECT 1 FROM temp_mailboxes WHERE lower(address) = ?)`
  )
    .bind(address, owner, local, created, farFutureIso(), label, address)
    .run();
  if (!Number(inserted?.meta?.changes)) fail('This mailbox already exists.', 409);
  return { address, userId: owner, label, protected: false };
}

export async function deletePermanentMailbox(env, address) {
  const normalized = normalizeRecipientAddress(address);
  if (!normalized) fail('Inbox address is required.');
  const row = await env.DB.prepare(
    'SELECT address FROM temp_mailboxes WHERE address = ? AND COALESCE(permanent, 0) = 1'
  ).bind(normalized).first();
  if (!row) fail('Permanent mailbox not found.', 404);

  const protectedAddresses = new Set(
    permanentMailboxLocals(env).map((local) => `${local}@${permanentMailDomain(env)}`)
  );
  if (protectedAddresses.has(normalized)) fail('This is a required system mailbox and cannot be deleted.', 403);

  await ensureMailboxAppearanceTable(env);
  await env.DB.batch([
    env.DB.prepare('DELETE FROM admin_mailbox_appearance WHERE address = ?').bind(normalized),
    env.DB.prepare('DELETE FROM temp_mail_messages WHERE address = ?').bind(normalized),
    env.DB.prepare('DELETE FROM temp_mailboxes WHERE address = ? AND COALESCE(permanent, 0) = 1')
      .bind(normalized)
  ]);
  return { address: normalized };
}

export const MAILBOX_ICONS = Object.freeze([
  'mail', 'crown', 'user', 'lifebuoy', 'compass', 'shield', 'bolt', 'gamepad', 'star', 'bag', 'megaphone', 'code'
]);
export const MAILBOX_COLORS = Object.freeze(['green', 'blue', 'violet', 'amber', 'rose', 'teal', 'slate', 'ink']);
// Uploads are shrunk to a small square in the browser first; this caps the stored data URL.
export const MAILBOX_IMAGE_MAX = 60_000;
const MAILBOX_IMAGE_RE = /^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/]+={0,2}$/;

async function ensureMailboxAppearanceTable(env) {
  return ensureSchema(env, 'admin-mailbox-appearance', 1, async () => {
    await env.DB.prepare(
      `CREATE TABLE IF NOT EXISTS admin_mailbox_appearance (
        address TEXT PRIMARY KEY,
        icon TEXT NOT NULL DEFAULT '',
        color TEXT NOT NULL DEFAULT '',
        image TEXT NOT NULL DEFAULT '',
        updated_at TEXT NOT NULL DEFAULT '',
        updated_by TEXT NOT NULL DEFAULT ''
      )`
    ).run();
  });
}

async function loadMailboxAppearances(env) {
  await ensureMailboxAppearanceTable(env);
  const { results } = await env.DB.prepare('SELECT address, icon, color, image FROM admin_mailbox_appearance').all();
  return new Map(
    (results || []).map((row) => [row.address, { icon: row.icon || '', color: row.color || '', image: row.image || '' }])
  );
}

/** Logo (icon + colour, or an uploaded image) and display name for a permanent mailbox. */
export async function updateMailboxAppearance(env, adminEmail, { address, label, icon = '', color = '', image = '' } = {}) {
  const normalized = normalizeRecipientAddress(address);
  if (!normalized) fail('Inbox address is required.');
  const row = await env.DB.prepare(
    'SELECT address FROM temp_mailboxes WHERE address = ? AND COALESCE(permanent, 0) = 1'
  ).bind(normalized).first();
  if (!row) fail('Permanent mailbox not found.', 404);

  const nextIcon = String(icon || '');
  const nextColor = String(color || '');
  const nextImage = String(image || '');
  if (nextIcon && !MAILBOX_ICONS.includes(nextIcon)) fail('Choose one of the listed icons.');
  if (nextColor && !MAILBOX_COLORS.includes(nextColor)) fail('Choose one of the listed colours.');
  if (nextImage && (nextImage.length > MAILBOX_IMAGE_MAX || !MAILBOX_IMAGE_RE.test(nextImage))) {
    fail('Use a PNG, JPG or WebP image under 60 KB.');
  }

  if (label != null) {
    const name = String(label).replace(/[\r\n<>]/g, ' ').trim().slice(0, 80);
    if (name) {
      await env.DB.prepare('UPDATE temp_mailboxes SET label = ? WHERE address = ? AND COALESCE(permanent, 0) = 1')
        .bind(name, normalized)
        .run();
    }
  }

  await ensureMailboxAppearanceTable(env);
  await env.DB.prepare(
    `INSERT INTO admin_mailbox_appearance (address, icon, color, image, updated_at, updated_by)
     VALUES (?, ?, ?, ?, ?, ?)
     ON CONFLICT(address) DO UPDATE SET
       icon = excluded.icon, color = excluded.color, image = excluded.image,
       updated_at = excluded.updated_at, updated_by = excluded.updated_by`
  )
    .bind(normalized, nextIcon, nextColor, nextImage, nowIso(), normalizeUsername(adminEmail))
    .run();
  return { address: normalized, appearance: { icon: nextIcon, color: nextColor, image: nextImage } };
}

function publicSharedAccount(row) {
  if (!row) return null;
  return {
    id: row.id,
    title: row.title || '',
    platform: row.platform || '',
    category: row.category || 'Social',
    username: row.username || '',
    email: row.email || '',
    password: row.password || '',
    url: row.url || '',
    notes: row.notes || '',
    projectId: row.project_id || MAIN_PROJECT_ID,
    updatedAt: row.updated_at || ''
  };
}

export async function listSharedAccounts(env) {
  // A login whose project is gone shows under LoginScout rather than nowhere.
  const { results } = await env.DB.prepare(
    `SELECT a.id, a.title, a.platform, a.category, a.username, a.email, a.password, a.url, a.notes, a.updated_at,
            p.id AS project_id
     FROM admin_shared_accounts a
     LEFT JOIN admin_projects p ON p.id = a.project_id
     ORDER BY a.updated_at DESC`
  ).all();
  return (results || []).map(publicSharedAccount);
}

export async function getSharedAccount(env, id) {
  const row = await env.DB.prepare(
    `SELECT id, title, platform, category, username, email, password, url, notes, updated_at, project_id
     FROM admin_shared_accounts WHERE id = ?`
  )
    .bind(id)
    .first();
  return publicSharedAccount(row);
}

/**
 * Saves a shared login.
 *   baseUpdatedAt  the version being edited. If an agent or another admin changed or deleted the
 *                  login since, nothing is written and the error code is 'stale' or 'deleted'.
 *   mustBeNew      never write over a login that already exists.
 * @param {{ only?: { sql: string, args: any[] }, before?: (saved: any) => any[], after?: (saved: any) => any[] }} [extra]
 *   only           one more condition for the write
 *   before, after  statements committed together with the save. `before` ones see the login as it was.
 */
export async function saveSharedAccount(env, raw, { only = { sql: '1 = 1', args: [] }, before = () => [], after = () => [] } = {}) {
  const account = raw && typeof raw === 'object' ? raw : {};
  const id = String(account.id || crypto.randomUUID()).trim() || crypto.randomUUID();
  const title = String(account.title || '').trim() || String(account.platform || '').trim() || 'Shared login';
  const platform = String(account.platform || '').trim() || 'Other';
  const category = String(account.category || 'Social').trim() || 'Social';
  const username = String(account.username || '').trim();
  const email = String(account.email || '').trim();
  const password = String(account.password || '');
  const url = String(account.url || '').trim();
  const notes = String(account.notes || '').trim();
  const base = String(account.baseUpdatedAt || '');
  const existing = await env.DB.prepare(
    `SELECT a.created_at, a.updated_at, p.id AS project_id
     FROM admin_shared_accounts a LEFT JOIN admin_projects p ON p.id = a.project_id WHERE a.id = ?`
  )
    .bind(id)
    .first();
  // The save time is also the version, so it must differ from the last one.
  let updated = nowIso();
  if (existing?.updated_at === updated) updated = new Date(Date.parse(updated) + 1).toISOString();
  const created = String(existing?.created_at || '').trim() || updated;
  // No project sent (a tab opened before projects existed): keep the one it is in.
  const projectId = String(account.projectId || '').trim() || existing?.project_id || MAIN_PROJECT_ID;

  // Checked inside the write itself, so a project or login that went away a moment ago can't slip through.
  const saved = { id, title, platform, category, username, email, password, url, notes, projectId, updatedAt: updated };
  const first = before(saved);
  const results = await env.DB.batch([
    ...first,
    env.DB.prepare(
      `INSERT INTO admin_shared_accounts
        (id, title, platform, category, username, email, password, url, notes, created_at, updated_at, project_id)
       SELECT ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?
        WHERE (? = '${MAIN_PROJECT_ID}' OR EXISTS (SELECT 1 FROM admin_projects WHERE id = ?))
          AND (? = '' OR EXISTS (SELECT 1 FROM admin_shared_accounts WHERE id = ? AND updated_at = ?))
          AND (? = 0 OR NOT EXISTS (SELECT 1 FROM admin_shared_accounts WHERE id = ?))
          AND (${only.sql})
       ON CONFLICT(id) DO UPDATE SET
        title = excluded.title,
        platform = excluded.platform,
        category = excluded.category,
        username = excluded.username,
        email = excluded.email,
        password = excluded.password,
        url = excluded.url,
        notes = excluded.notes,
        updated_at = excluded.updated_at,
        project_id = excluded.project_id`
    ).bind(
      id, title, platform, category, username, email, password, url, notes, created, updated, projectId,
      projectId, projectId, base, id, base, account.mustBeNew ? 1 : 0, id, ...only.args
    ),
    ...after(saved)
  ]);
  if (!results[first.length]?.meta?.changes) {
    if (!(await getProject(env, projectId))) fail('That project no longer exists. Pick another one.', 404, 'not_found');
    if (base && !(await getSharedAccount(env, id))) fail('This login was deleted while you were editing it.', 409, 'deleted');
    fail('This login changed while you were editing it.', 409, 'stale');
  }
  return getSharedAccount(env, id);
}

export async function deleteSharedAccount(env, id) {
  const key = String(id || '').trim();
  if (!key) fail('Account id is required.');
  await env.DB.batch([
    env.DB.prepare('DELETE FROM admin_shared_accounts WHERE id = ?').bind(key),
    // When an admin deletes a login it is gone: the copies kept for undo go with it.
    env.DB.prepare("UPDATE admin_hub_events SET snapshot = '' WHERE account_id = ?").bind(key)
  ]);
  return { ok: true, id: key };
}

export async function getNumberCreditBalance(env, userId) {
  const id = normalizeUsername(userId);
  if (!id) return 0;
  const row = await env.DB.prepare('SELECT balance FROM number_credits WHERE user_id = ?')
    .bind(id)
    .first();
  return Number(row?.balance || 0);
}

export async function grantNumberCredits(env, userId, credits) {
  const id = normalizeUsername(userId);
  const delta = Math.trunc(Number(credits));
  if (!id) fail('Enter an admin email to grant credits.');
  if (!Number.isFinite(delta) || delta === 0) fail('Enter a non-zero credit amount.');

  const current = await getNumberCreditBalance(env, id);
  const next = Math.max(0, current + delta);
  await env.DB.prepare(
    `INSERT INTO number_credits (user_id, balance, updated_at)
     VALUES (?, ?, ?)
     ON CONFLICT(user_id) DO UPDATE SET balance = excluded.balance, updated_at = excluded.updated_at`
  )
    .bind(id, next, nowIso())
    .run();
  return { userId: id, delta, balance: next };
}

export async function addNumberCredits(env, userId, credits) {
  return grantNumberCredits(env, userId, credits);
}

async function consumeNumberCredit(env, userId, { bypass = false } = {}) {
  const id = normalizeUsername(userId);
  if (bypass) {
    return { balance: await getNumberCreditBalance(env, id), bypass: true, spent: false };
  }
  const current = await getNumberCreditBalance(env, id);
  if (current < 1) fail('Buy or request number credits before purchasing.');
  const next = current - 1;
  await env.DB.prepare(
    `UPDATE number_credits SET balance = ?, updated_at = ? WHERE user_id = ?`
  )
    .bind(next, nowIso(), id)
    .run();
  return { balance: next, bypass: false, spent: true };
}

async function refundNumberCredit(env, userId) {
  const id = normalizeUsername(userId);
  const current = await getNumberCreditBalance(env, id);
  const next = current + 1;
  await env.DB.prepare(
    `INSERT INTO number_credits (user_id, balance, updated_at)
     VALUES (?, ?, ?)
     ON CONFLICT(user_id) DO UPDATE SET balance = excluded.balance, updated_at = excluded.updated_at`
  )
    .bind(id, next, nowIso())
    .run();
  return { balance: next, refunded: true };
}

function serializeOrder(order, userId) {
  const view = publicOrderView(order) || {};
  return {
    ...view,
    userId: userId || view.userId || ''
  };
}

const CLOSED_NUMBER_STATUSES = new Set(['CANCELED', 'CANCELLED', 'TIMEOUT', 'BANNED', 'FINISHED', 'EXPIRED']);

function isClosedNumberStatus(status) {
  return CLOSED_NUMBER_STATUSES.has(String(status || '').trim().toUpperCase());
}

function parseStoredNumber(row) {
  if (!row) return null;
  let payload = {};
  try {
    payload = JSON.parse(row.payload || '{}');
  } catch {
    payload = {};
  }
  return {
    ...payload,
    id: String(row.id || payload.id || ''),
    userId: row.user_id || payload.userId || '',
    phone: row.phone || payload.phone || '',
    country: row.country || payload.country || '',
    operator: row.operator || payload.operator || '',
    product: row.product || payload.product || '',
    status: row.status || payload.status || '',
    sms: Array.isArray(payload.sms) ? payload.sms : [],
    latestCode: payload.latestCode || '',
    latestSms: payload.latestSms || null,
    creditSpent: payload.creditSpent,
    creditRefunded: Number(row.credit_refunded || 0) === 1,
    createdAt: row.created_at
  };
}

async function readNumberOrder(env, id) {
  const row = await env.DB.prepare('SELECT * FROM admin_number_orders WHERE id = ?').bind(id).first();
  return parseStoredNumber(row);
}

function preserveStoredSms(view, previous, creditSpent) {
  const next = { ...view };
  if (creditSpent != null) next.creditSpent = Boolean(creditSpent);
  else if (previous && previous.creditSpent != null) next.creditSpent = Boolean(previous.creditSpent);
  if (next.sms?.length || !previous?.sms?.length) return next;
  const sms = previous.sms;
  return {
    ...next,
    sms,
    latestSms: previous.latestSms || sms[0] || null,
    latestCode: previous.latestCode || sms[0]?.code || '',
    status: isClosedNumberStatus(next.status) ? next.status : 'RECEIVED'
  };
}

async function upsertNumberOrder(env, userId, order, { creditSpent } = {}) {
  const previous = order?.id ? await readNumberOrder(env, String(order.id)) : null;
  const view = preserveStoredSms(serializeOrder(order, previous?.userId || userId), previous, creditSpent);
  if (!view.id) return view;
  const created = previous?.createdAt || nowIso();
  await env.DB.prepare(
    `INSERT INTO admin_number_orders
      (id, user_id, phone, country, operator, product, status, payload, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
     ON CONFLICT(id) DO UPDATE SET
      user_id = excluded.user_id,
      phone = excluded.phone,
      country = excluded.country,
      operator = excluded.operator,
      product = excluded.product,
      status = excluded.status,
      payload = excluded.payload,
      updated_at = excluded.updated_at`
  )
    .bind(
      view.id,
      normalizeUsername(view.userId || userId) || '',
      view.phone || '',
      view.country || '',
      view.operator || '',
      view.product || '',
      view.status || '',
      JSON.stringify(view),
      created,
      nowIso()
    )
    .run();
  return view;
}

export async function listNumberCreditBalances(env) {
  const { results } = await env.DB.prepare(
    `SELECT user_id, balance, updated_at FROM number_credits ORDER BY updated_at DESC LIMIT 50`
  ).all();
  return (results || []).map((row) => ({
    userId: row.user_id,
    balance: Number(row.balance || 0),
    updatedAt: row.updated_at
  }));
}

export async function listNumberOrders(env, limit = 40) {
  const take = Math.min(Math.max(Number(limit) || 40, 1), 80);
  const { results } = await env.DB.prepare(
    `SELECT * FROM admin_number_orders ORDER BY updated_at DESC LIMIT ?`
  )
    .bind(take)
    .all();

  return (results || []).map((row) => {
    let payload = {};
    try {
      payload = JSON.parse(row.payload || '{}');
    } catch {
      payload = {};
    }
    return {
      id: row.id,
      userId: row.user_id,
      phone: row.phone || payload.phone || '',
      country: row.country || payload.country || '',
      operator: row.operator || payload.operator || '',
      product: row.product || payload.product || '',
      status: row.status || payload.status || '',
      price: payload.price ?? row.price ?? null,
      expires: payload.expires || '',
      sms: payload.sms || [],
      latestCode: payload.latestCode || row.sms_code || '',
      latestSms: payload.latestSms || (row.sms_text ? { text: row.sms_text } : null),
      createdAt: row.created_at
    };
  });
}

// The 5sim catalog barely changes; keep it so the dashboard never waits on 5sim twice.
const CATALOG_TTL_MS = 10 * 60_000;
const CATALOG_TIMEOUT_MS = 6_000;

async function loadCountries(env) {
  const cached = memoryGet('fivesim:countries', env);
  if (cached) return cached;
  try {
    const payload = await fivesimFetch(env, '/guest/countries', { auth: false, timeoutMs: CATALOG_TIMEOUT_MS });
    const countries = normalizeCountries(payload);
    if (countries.length) return memorySet('fivesim:countries', countries, CATALOG_TTL_MS, env);
  } catch {
    // fall through
  }
  return POPULAR_COUNTRIES.map((slug) => ({
    slug,
    name: slug.replace(/_/g, ' ').replace(/\b\w/g, (char) => char.toUpperCase()),
    iso: '',
    operators: ['any']
  }));
}

async function loadProducts(env, country, operator) {
  const key = `fivesim:products:${sanitizeCountry(country)}:${sanitizeOperator(operator)}`;
  const cached = memoryGet(key, env);
  if (cached) return cached;
  try {
    const payload = await fivesimFetch(
      env,
      `/guest/products/${sanitizeCountry(country)}/${sanitizeOperator(operator)}`,
      { auth: false, timeoutMs: CATALOG_TIMEOUT_MS }
    );
    const products = normalizeProducts(payload);
    if (products.length) return memorySet(key, products, CATALOG_TTL_MS, env);
  } catch {
    // fall through
  }
  return POPULAR_PRODUCTS.map((slug) => ({
    slug,
    category: 'activation',
    qty: 0,
    price: 0
  }));
}

export async function numberCatalog(env, { country = 'usa', operator = 'any' } = {}) {
  const nextCountry = sanitizeCountry(country || 'usa');
  const nextOperator = sanitizeOperator(operator || 'any');
  const [countries, products] = await Promise.all([
    loadCountries(env),
    loadProducts(env, nextCountry, nextOperator)
  ]);
  return { countries, products, country: nextCountry, operator: nextOperator };
}

export async function checkoutNumberCredits(env, request, { userId, pack }) {
  const packs = numberCreditPacks(env);
  const chosen =
    packs.find((item) => item.id === String(pack || '')) ||
    packs.find((item) => String(item.credits) === String(pack || ''));
  if (!chosen) fail('Choose a credit pack (1, 5, or 10). Stripe prices are not configured.');

  const origin = new URL(request.url).origin;
  const session = await stripeRequest(env, 'checkout/sessions', {
    mode: 'payment',
    'line_items[0][price]': chosen.priceId,
    'line_items[0][quantity]': '1',
    success_url: `${origin}/admin?numbers=success`,
    cancel_url: `${origin}/admin?numbers=cancelled`,
    client_reference_id: userId,
    'metadata[user_id]': userId,
    'metadata[kind]': 'number_credits',
    'metadata[credits]': String(chosen.credits),
    'metadata[pack]': chosen.id
  });
  return { url: session.url };
}

export async function buyAdminNumber(env, { userId, country, operator, product, ownerBypass }) {
  const credit = await consumeNumberCredit(env, userId, { bypass: ownerBypass });
  try {
    const order = await fivesimFetch(
      env,
      `/user/buy/activation/${sanitizeCountry(country || 'usa')}/${sanitizeOperator(operator || 'any')}/${sanitizeProduct(product)}`,
      { fresh: true }
    );
    const stored = await upsertNumberOrder(env, userId, order, { creditSpent: credit.spent });
    return { order: stored, credit };
  } catch (error) {
    if (credit.spent) await refundNumberCredit(env, userId);
    throw error;
  }
}

function smsCheckError(error) {
  const status = Number(error?.status) || 502;
  if (status >= 500 || status === 429) {
    const wrapped = new Error('Couldn’t check SMS right now. Try again.');
    wrapped.status = status === 429 ? 429 : 502;
    return wrapped;
  }
  if (/invalid activation/i.test(String(error?.message || ''))) return error;
  return error;
}

export async function checkAdminNumber(env, { id, userId }) {
  const orderId = sanitizeOrderId(id);
  const existing = await readNumberOrder(env, orderId);
  let live;
  try {
    live = await loadActivationOrder(env, orderId);
  } catch (error) {
    throw smsCheckError(error);
  }
  const stored = await upsertNumberOrder(env, existing?.userId || userId, live, {
    creditSpent: existing?.creditSpent
  });
  return { order: stored };
}

async function claimNumberRefund(env, orderId) {
  const result = await env.DB.prepare(
    `UPDATE admin_number_orders
     SET credit_refunded = 1, updated_at = ?
     WHERE id = ? AND COALESCE(credit_refunded, 0) = 0`
  )
    .bind(nowIso(), orderId)
    .run();
  return Number(result?.meta?.changes || 0) === 1;
}

export async function cancelAdminNumber(env, { id, userId, refund = true }) {
  const orderId = sanitizeOrderId(id);
  const existing = await readNumberOrder(env, orderId);
  const alreadyClosed = isClosedNumberStatus(existing?.status);
  let order;
  try {
    order = await fivesimFetch(env, `/user/cancel/${orderId}`, { fresh: true });
  } catch (error) {
    const message = String(error?.message || '');
    const alreadyGone = /cancel|expired|timeout|not found/i.test(message);
    if (!alreadyGone) throw error;
    order = {
      ...(existing || {}),
      id: orderId,
      status: 'CANCELED'
    };
  }
  const stored = await upsertNumberOrder(env, existing?.userId || userId, order, {
    creditSpent: existing?.creditSpent
  });
  let credit = null;
  const spentCredit = existing?.creditSpent !== false;
  if (refund && !alreadyClosed && spentCredit && existing) {
    const claimed = await claimNumberRefund(env, orderId);
    if (claimed) {
      try {
        credit = await refundNumberCredit(env, existing.userId || userId);
      } catch (error) {
        await env.DB.prepare('UPDATE admin_number_orders SET credit_refunded = 0 WHERE id = ?')
          .bind(orderId)
          .run();
        throw error;
      }
    }
  }
  return { order: stored, credit };
}

export async function removeAdminNumber(env, { id }) {
  const orderId = sanitizeOrderId(id);
  const existing = await readNumberOrder(env, orderId);
  if (!existing) return { removed: true, id: orderId };
  if (!isClosedNumberStatus(existing.status)) {
    fail('Cancel the active number before removing it from history.', 409);
  }
  await env.DB.prepare('DELETE FROM admin_number_orders WHERE id = ?').bind(orderId).run();
  return { removed: true, id: orderId };
}

export async function finishAdminNumber(env, { id, userId }) {
  const orderId = sanitizeOrderId(id);
  const order = await fivesimFetch(env, `/user/finish/${orderId}`);
  const stored = await upsertNumberOrder(env, userId, order);
  return { order: stored };
}
