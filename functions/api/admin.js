import {
  adminUnauthorized,
  canManageAdminLogins,
  complimentarySubscriptionId,
  isAdminIdentity,
  isComplimentarySubscriptionId,
  requireAdmin
} from '../_shared/admin.js';
import { deleteAccount } from '../_shared/account-deletion.js';
import { isSameSiteOrigin } from './account/delete.js';
import { createMailboxKey, listMailboxKeys, revokeMailboxKey } from '../_shared/mailbox-keys.js';
import { changeAdminLoginPassword, createAdminLogin, listAdminLogins, revokeAdminLogin } from '../_shared/admin-password.js';

import { listHubEvents, markHubEventsRead, undoHubEvent } from '../_shared/admin-hub-events.js';
import { createProjectKey, listProjectKeys, revokeProjectKey } from '../_shared/admin-project-keys.js';
import { deleteProject, listProjects, saveProject } from '../_shared/admin-projects.js';
import { growthReport, summarizeSignupSources } from '../_shared/signup-sources.js';
import { ensureUserArchive, setUserArchive } from '../_shared/admin-user-list.js';
import {
  adminEmailsList,
  assignPermanentMailbox,
  buyAdminNumber,
  cancelAdminNumber,
  checkAdminNumber,
  checkoutNumberCredits,
  createPermanentMailbox,
  deletePermanentMailbox,
  deletePermanentMessage,
  deleteSharedAccount,
  ensureAdminOpsTables,
  ensurePermanentMailboxes,
  finishAdminNumber,
  getNumberCreditBalance,
  grantNumberCredits,
  isOwnerIdentity,
  listNumberCreditBalances,
  listNumberOrders,
  listPermanentMailboxes,
  updateMailboxAppearance,
  removeAdminNumber,
  listSharedAccounts,
  loadPermanentInbox,
  markPermanentRead,
  numberCatalog,
  numberCreditPacks,
  saveSharedAccount
} from '../_shared/admin-ops.js';
import { json, normalizeUsername, readSession } from '../_shared/auth.js';
import { ensureBillingTables, PLAN_LIMITS } from '../_shared/billing.js';
import {
  ADMIN_LIST_TTL_MS,
  ADMIN_STATS_TTL_MS,
  jsonWithEtag,
  memoryDelete
} from '../_shared/short-cache.js';
import {
  ADMIN_D1_READS_PER_MINUTE,
  ADMIN_READ_ACTIONS,
  ADMIN_READ_MIN_INTERVAL_MS,
  cachedOrThrottled,
  limiterIdentity
} from '../_shared/read-limiter.js';
import { burnerPeriodKey, ensureBurnerTables } from '../_shared/burner-quota.js';
import {
  deletePermanentSent,
  listPermanentSent,
  outboundProviderStatus,
  sendPermanentMailboxEmail
} from '../_shared/outbound-mail.js';
import { ensureTempMailTables } from '../_shared/temp-mail.js';
import {
  adminOwnerId,
  adminUnreadCount,
  deletePendingAttachment,
  getTicketForAdmin,
  listTicketsForAdmin,
  replyAsAdmin,
  setTicketStatus
} from '../_shared/support.js';

const ADMIN_LOGIN_ACTIONS = new Set(['listAdminLogins', 'createAdminLogin', 'changeAdminPassword', 'revokeAdminLogin']);
const MAILBOX_KEY_ACTIONS = new Set(['listMailboxKeys', 'createMailboxKey', 'revokeMailboxKey']);
const PROJECT_KEY_ACTIONS = new Set(['createProjectKey', 'revokeProjectKey']);

/** Support desk actions. Returns null for non-support actions. */
async function handleSupportAction(env, admin, action, body) {
  if (action === 'supportUnread') return { ok: true, unreadCount: await adminUnreadCount(env) };
  if (action === 'supportTickets') {
    return {
      ok: true,
      ...(await listTicketsForAdmin(env, { status: body.status, query: body.query, limit: body.limit, offset: body.offset }))
    };
  }
  if (action === 'supportTicket') return { ok: true, ticket: await getTicketForAdmin(env, body.ticketId) };
  if (action === 'supportReply') {
    const ticket = await replyAsAdmin(env, admin, {
      ticketId: body.ticketId,
      body: body.body,
      attachmentIds: body.attachmentIds,
      status: body.status
    });
    return { ok: true, ticket };
  }
  if (action === 'supportStatus') {
    return { ok: true, ticket: await setTicketStatus(env, admin, { ticketId: body.ticketId, status: body.status }) };
  }
  if (action === 'supportRemoveAttachment') {
    return { ok: true, ...(await deletePendingAttachment(env, adminOwnerId(admin.email), body.attachmentId)) };
  }
  return null;
}

function adminReadCacheKey(action, body, email) {
  switch (action) {
    case 'me':
      return `admin:me:${email}`;
    case 'stats':
      return 'admin:stats';
    case 'growth':
      return `admin:growth:${body.days || ''}`;
    case 'signupSources':
      return `admin:signups:${body.days || ''}`;
    case 'listUsers':
      return `admin:users:${body.query || ''}:${body.limit || ''}:${body.offset || 0}:${body.view || ''}:${body.planFilter || ''}`;
    case 'listPermanentMailboxes':
      return `admin:mailboxes:${body.limit || ''}`;
    case 'permanentInbox':
      return `admin:inbox:${String(body.address || '').trim().toLowerCase()}:${body.limit || ''}:${body.offset || 0}`;
    case 'permanentSent':
      return `admin:sent:${String(body.address || '').trim().toLowerCase()}:${body.limit || ''}:${body.offset || 0}`;
    case 'listSharedAccounts':
      return `admin:shared:${email}:${body.events || ''}`;
    case 'listNumbers':
      return `admin:numbers:${body.limit || ''}:${email}`;
    case 'numberCredits':
      return `admin:credits:${email}`;
    case 'numberCatalog':
      return `admin:catalog:${body.country || ''}:${body.operator || ''}`;
    case 'outboundStatus':
      return 'admin:outbound';
    case 'supportUnread':
      return 'admin:support:unread';
    case 'supportTickets':
      return `admin:support:tickets:${body.status || ''}:${body.query || ''}:${body.limit || ''}:${body.offset || 0}`;
    case 'supportTicket':
      return `admin:support:ticket:${body.ticketId || ''}`;
    default:
      return `admin:${action}`;
  }
}

function adminReadTtl(action) {
  // Always fresh: a new project or login must show up right away, whichever isolate answers.
  if (action === 'listSharedAccounts') return 0;
  if (action === 'stats' || action === 'growth' || action === 'signupSources') return ADMIN_STATS_TTL_MS;
  if (action === 'supportUnread' || action === 'supportTickets' || action === 'supportTicket') return ADMIN_STATS_TTL_MS;
  return ADMIN_LIST_TTL_MS;
}

async function computeAdminRead(env, admin, action, body) {
  if (action === 'me') {
    return { ok: true, email: admin.email, name: admin.name || null, picture: admin.picture || null, delegated: Boolean(admin.delegated) };
  }
  if (action === 'outboundStatus') {
    return { ok: true, outbound: outboundProviderStatus(env) };
  }
  if (action.startsWith('support')) {
    return handleSupportAction(env, admin, action, body);
  }

  await ensureBillingTables(env);
  await ensureBurnerTables(env).catch(() => {});
  await ensureTempMailTables(env).catch(() => {});
  await ensureAdminOpsTables(env).catch(() => {});
  // Emergency logins never get owner perks (e.g. buying numbers without credits).
  const ownerBypass = !admin.delegated && isOwnerIdentity(env, admin.email);

  if (action === 'stats') return { ok: true, stats: await loadStats(env) };
  if (action === 'growth') return { ok: true, ...(await growthReport(env, { days: body.days })) };
  if (action === 'signupSources') return { ok: true, ...(await summarizeSignupSources(env, { days: body.days })) };
  if (action === 'listUsers') {
    const listing = await listUsers(env, {
      query: body.query,
      limit: body.limit,
      offset: body.offset,
      view: body.view,
      planFilter: body.planFilter
    });
    const stats = await loadStats(env);
    return { ok: true, stats, ...listing };
  }
  if (action === 'listPermanentMailboxes') {
    return { ok: true, mailboxes: await listPermanentMailboxes(env, { limit: body.limit }) };
  }
  if (action === 'permanentInbox') {
    return { ok: true, mailbox: await loadPermanentInbox(env, body.address, body.limit, body.offset) };
  }
  if (action === 'permanentSent') {
    return { ok: true, sent: await listPermanentSent(env, body.address, body.limit, body.offset) };
  }
  if (action === 'listSharedAccounts') {
    const [projects, accounts, feed, keys] = await Promise.all([
      listProjects(env),
      listSharedAccounts(env),
      listHubEvents(env, { limit: body.events }),
      // Only the admins who can manage agent keys get to see them.
      canManageAdminLogins(admin) ? listProjectKeys(env) : []
    ]);
    return { ok: true, projects, accounts, ...feed, keys };
  }
  if (action === 'numberCredits') {
    return {
      ok: true,
      balance: await getNumberCreditBalance(env, admin.email),
      ownerBypass,
      packs: numberCreditPacks(env)
    };
  }
  if (action === 'numberCatalog') {
    return { ok: true, ...(await numberCatalog(env, { country: body.country, operator: body.operator })) };
  }
  if (action === 'listNumbers') {
    const [orders, balances] = await Promise.all([
      listNumberOrders(env, body.limit),
      listNumberCreditBalances(env)
    ]);
    return {
      ok: true,
      orders,
      balances,
      adminEmails: adminEmailsList(env),
      balance: await getNumberCreditBalance(env, admin.email),
      ownerBypass
    };
  }
  return null;
}

function normalizePlan(plan) {
  const value = String(plan || '').trim().toLowerCase();
  if (value === 'premium' || value === 'pro' || value === 'free') return value;
  return '';
}

async function loadStats(env) {
  const period = burnerPeriodKey();
  const [users, paid, usage, burner, mailboxes] = await Promise.all([
    env.DB.prepare('SELECT COUNT(*) AS count FROM vault_users').first(),
    env.DB.prepare(
      `SELECT COUNT(*) AS count FROM vault_subscriptions
       WHERE status IN ('active', 'trialing') AND plan IN ('premium', 'pro')`
    ).first(),
    env.DB.prepare('SELECT COALESCE(SUM(account_count), 0) AS total FROM vault_usage').first(),
    env.DB
      .prepare(
        `SELECT COALESCE(SUM(buy_count), 0) AS total FROM burner_usage WHERE period = ?`
      )
      .bind(period)
      .first()
      .catch(() => ({ total: 0 })),
    env.DB
      .prepare('SELECT COUNT(*) AS count FROM temp_mailboxes')
      .first()
      .catch(() => ({ count: 0 }))
  ]);

  return {
    users: Number(users?.count || 0),
    paidSubscriptions: Number(paid?.count || 0),
    totalAccounts: Number(usage?.total || 0),
    burnerBuysThisMonth: Number(burner?.total || 0),
    tempMailboxes: Number(mailboxes?.count || 0),
    burnerPeriod: period
  };
}

export async function listUsers(env, { query = '', limit = 50, offset = 0, view = 'active', planFilter = '' } = {}) {
  await ensureUserArchive(env);
  const q = String(query || '').trim().toLowerCase();
  const take = Math.min(Math.max(Number(limit) || 100, 1), 250);
  const skip = Math.max(Number(offset) || 0, 0);
  const period = burnerPeriodKey();

  const params = [];
  const conditions = [];
  const archived = `EXISTS (SELECT 1 FROM admin_user_archive a WHERE a.user_id = u.username)`;
  if (view !== 'all') conditions.push(view === 'archived' ? archived : `NOT ${archived}`);
  if (q) {
    conditions.push('lower(u.username) LIKE ?');
    params.push(`%${q}%`);
  }
  if (['free', 'premium', 'pro'].includes(planFilter)) {
    conditions.push(`COALESCE((SELECT CASE WHEN status IN ('active', 'trialing') THEN plan ELSE 'free' END
      FROM vault_subscriptions WHERE user_id = u.username), 'free') = ?`);
    params.push(planFilter);
  }
  const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';

  const rows = await env.DB.prepare(
    `SELECT
        u.username AS user_id,
        ${archived} AS archived,
        u.auth_hash AS auth_hash,
        u.created_at AS created_at,
        u.updated_at AS updated_at,
        s.plan AS plan,
        s.status AS status,
        s.stripe_customer_id AS stripe_customer_id,
        s.stripe_subscription_id AS stripe_subscription_id,
        s.current_period_end AS current_period_end,
        s.cancel_at_period_end AS cancel_at_period_end,
        s.updated_at AS subscription_updated_at,
        COALESCE(g.account_count, 0) AS account_count,
        COALESCE(b.buy_count, 0) AS burner_buys
      FROM vault_users u
      LEFT JOIN vault_subscriptions s ON s.user_id = u.username
      LEFT JOIN vault_usage g ON g.user_id = u.username
      LEFT JOIN burner_usage b ON b.user_id = u.username AND b.period = ?
      ${where}
      ORDER BY u.created_at DESC
      LIMIT ? OFFSET ?`
  )
    .bind(period, ...params, take, skip)
    .all();

  const page = rows?.results || [];
  const mailboxCounts = new Map();
  if (page.length) {
    const placeholders = page.map(() => '?').join(',');
    const counts = await env.DB.prepare(
      `SELECT user_id, COUNT(*) AS mailbox_count
       FROM temp_mailboxes
       WHERE user_id IN (${placeholders})
       GROUP BY user_id`
    )
      .bind(...page.map((row) => row.user_id))
      .all();
    for (const row of counts?.results || []) {
      mailboxCounts.set(row.user_id, Number(row.mailbox_count || 0));
    }
  }

  const countRow = await env.DB.prepare(
    `SELECT COUNT(*) AS count FROM vault_users u ${where}`
  )
    .bind(...params)
    .first();

  return {
    users: page.map((row) => {
      const plan = row.plan || 'free';
      const status = row.status || 'inactive';
      const paid = ['active', 'trialing'].includes(status) && (plan === 'premium' || plan === 'pro');
      const complimentary = isComplimentarySubscriptionId(row.stripe_subscription_id);
      const authKind = row.auth_hash === 'google-managed' || String(row.user_id).includes('@')
        ? 'google'
        : 'username';
      return {
        userId: row.user_id,
        // Admin accounts can't be deleted from the dashboard, so the list hides Delete for them.
        isAdmin: isAdminIdentity(env, row.user_id),
        archived: Boolean(row.archived),
        authKind,
        createdAt: row.created_at,
        updatedAt: row.updated_at,
        plan,
        status,
        paid,
        complimentary,
        accountCount: Number(row.account_count || 0),
        accountLimit: PLAN_LIMITS[paid ? plan : 'free'],
        burnerBuysThisMonth: Number(row.burner_buys || 0),
        mailboxCount: Number(mailboxCounts.get(row.user_id) || 0),
        stripeCustomerId: row.stripe_customer_id || null,
        stripeSubscriptionId: row.stripe_subscription_id || null,
        currentPeriodEnd: row.current_period_end || null,
        cancelAtPeriodEnd: Boolean(row.cancel_at_period_end),
        subscriptionUpdatedAt: row.subscription_updated_at || null
      };
    }),
    total: Number(countRow?.count || 0),
    limit: take,
    offset: skip,
    query: q
  };
}

async function grantComplimentary(env, userId, plan) {
  const id = normalizeUsername(userId);
  if (!id) {
    const error = new Error('Enter a username or email to grant.');
    error.status = 400;
    throw error;
  }
  const nextPlan = normalizePlan(plan) || 'premium';
  if (nextPlan === 'free') {
    const error = new Error('Use revoke for free plan.');
    error.status = 400;
    throw error;
  }

  await ensureBillingTables(env);
  const existing = await env.DB.prepare(
    'SELECT stripe_customer_id, stripe_subscription_id FROM vault_subscriptions WHERE user_id = ?'
  )
    .bind(id)
    .first();

  const keepStripeId =
    existing?.stripe_subscription_id && !isComplimentarySubscriptionId(existing.stripe_subscription_id)
      ? existing.stripe_subscription_id
      : complimentarySubscriptionId(id);

  const now = new Date().toISOString();
  await env.DB.prepare(
    `INSERT INTO vault_subscriptions (
      user_id, stripe_customer_id, stripe_subscription_id, plan, status,
      current_period_end, cancel_at_period_end, updated_at
    ) VALUES (?, ?, ?, ?, 'active', NULL, 0, ?)
    ON CONFLICT(user_id) DO UPDATE SET
      stripe_subscription_id = excluded.stripe_subscription_id,
      plan = excluded.plan,
      status = 'active',
      cancel_at_period_end = 0,
      updated_at = excluded.updated_at`
  )
    .bind(id, existing?.stripe_customer_id || null, keepStripeId, nextPlan, now)
    .run();

  return { userId: id, plan: nextPlan, status: 'active', complimentary: isComplimentarySubscriptionId(keepStripeId) };
}

async function revokeComplimentary(env, userId) {
  const id = normalizeUsername(userId);
  if (!id) {
    const error = new Error('Enter a username or email to revoke.');
    error.status = 400;
    throw error;
  }

  await ensureBillingTables(env);
  const existing = await env.DB.prepare(
    'SELECT stripe_subscription_id, stripe_customer_id FROM vault_subscriptions WHERE user_id = ?'
  )
    .bind(id)
    .first();

  if (!existing) {
    return { userId: id, plan: 'free', status: 'inactive', complimentary: false };
  }

  const now = new Date().toISOString();
  const clearCompId = isComplimentarySubscriptionId(existing.stripe_subscription_id);

  // For Stripe-backed rows, mark inactive/free but keep Stripe ids for history.
  await env.DB.prepare(
    `UPDATE vault_subscriptions
     SET plan = 'free',
         status = 'inactive',
         cancel_at_period_end = 0,
         current_period_end = NULL,
         stripe_subscription_id = CASE WHEN ? = 1 THEN NULL ELSE stripe_subscription_id END,
         updated_at = ?
     WHERE user_id = ?`
  )
    .bind(clearCompId ? 1 : 0, now, id)
    .run();

  return { userId: id, plan: 'free', status: 'inactive', complimentary: false };
}

function adminError(message, status, code) {
  return Object.assign(new Error(message), { status, ...(code ? { code } : {}) });
}

/**
 * Permanently deletes a user for a "please delete my account" email, using the
 * same deleteAccount() as Settings. Google admins only (not emergency logins),
 * and `confirm` must repeat the user id so one misclick can't delete anyone.
 *
 * Check ownership before you run this (the rule on /delete-account and /help):
 * requests go to huz@loginscout.com. If the user signs in with Google or another
 * provider, the email must come from that same address. For username + PIN
 * accounts the email must include the username, and we may ask a few questions
 * to check it is theirs before we delete it. We reply and finish within 30 days.
 * @param {{ stripe?: Function, phoneProvider?: Function }} [deps] injectable for tests
 */
export async function deleteUserAsAdmin(env, admin, body = {}, deps = {}) {
  if (!admin?.email || admin.delegated) {
    throw adminError('Only an admin signed in with Google can delete accounts.', 403, 'admin_forbidden');
  }
  const id = normalizeUsername(body.userId || body.username);
  if (!id) throw adminError('Enter a username or email to delete.', 400);
  if (normalizeUsername(body.confirm) !== id) {
    throw adminError('Type the username or email again to confirm.', 400, 'confirmation_required');
  }
  if (isAdminIdentity(env, id)) throw adminError("Admin accounts can't be deleted here.", 400);

  const result = await deleteAccount(env, id, deps);
  if (!result.rowsDeleted && !result.cancelledSubscriptions.length && !result.releasedNumbers) {
    throw adminError('No account was found for that username or email. Nothing was deleted.', 404);
  }
  console.log('admin deleted account', id, 'by', admin.email);
  return { userId: id, ...result };
}

/** requireAdmin, but a database outage while checking an emergency login is a 503, not "signed out". */
async function adminOrUnavailable(request, env) {
  try {
    return await requireAdmin(request, env);
  } catch {
    return json({ error: 'Admin is temporarily unavailable. Try again in a minute.', code: 'unavailable' }, 503);
  }
}

export async function onRequestGet({ request, env }) {
  const admin = await adminOrUnavailable(request, env);
  if (admin instanceof Response) return admin;
  if (!admin) {
    const session = await readSession(request, env);
    return adminUnauthorized(Boolean(session?.email));
  }
  return jsonWithEtag(request, {
    ok: true,
    email: admin.email,
    name: admin.name || null,
    picture: admin.picture || null,
    // Signed in with an emergency email + password login (can't manage logins).
    delegated: Boolean(admin.delegated)
  });
}

export async function onRequestPost({ request, env }) {
  if (!env.DB) return json({ error: 'D1 database binding DB is not configured.' }, 500);

  const admin = await adminOrUnavailable(request, env);
  if (admin instanceof Response) return admin;
  if (!admin) {
    const session = await readSession(request, env);
    return adminUnauthorized(Boolean(session?.email));
  }

  let body = {};
  try {
    body = await request.json();
  } catch {
    body = {};
  }

  const action = String(body.action || 'listUsers').trim();

  function bust(...prefixes) {
    for (const prefix of prefixes) memoryDelete(prefix, env);
  }

  // Read-only mailbox API keys for other AI apps. Never cached; Google admins only, so a
  // handed-off emergency login can't mint long-lived access.
  if (MAILBOX_KEY_ACTIONS.has(action)) {
    if (!canManageAdminLogins(admin)) {
      return json({ error: 'Only an admin signed in with Google can manage mailbox API keys.', code: 'admin_forbidden' }, 403);
    }
    const noStore = { 'cache-control': 'no-store' };
    try {
      if (action === 'createMailboxKey') {
        const created = await createMailboxKey(env, admin, { address: body.address, name: body.name, access: body.access || 'read' });
        return json({ ok: true, ...created, keys: await listMailboxKeys(env) }, 200, noStore);
      }
      if (action === 'revokeMailboxKey') await revokeMailboxKey(env, body.id);
      return json({ ok: true, keys: await listMailboxKeys(env) }, 200, noStore);
    } catch (error) {
      if (!error?.status) console.error('mailbox key action failed', error);
      return json({ error: error?.status ? error.message : 'Could not update mailbox API keys.', code: error?.code }, error?.status || 500, noStore);
    }
  }

  // Project API keys for AI agents. Same rules as mailbox keys.
  if (PROJECT_KEY_ACTIONS.has(action)) {
    if (!canManageAdminLogins(admin)) {
      return json({ error: 'Only an admin signed in with Google can manage project API keys.', code: 'admin_forbidden' }, 403);
    }
    const noStore = { 'cache-control': 'no-store' };
    try {
      const created = action === 'createProjectKey' ? await createProjectKey(env, admin, { projectId: body.projectId, name: body.name }) : {};
      if (action === 'revokeProjectKey') await revokeProjectKey(env, body.id);
      return json({ ok: true, ...created, keys: await listProjectKeys(env) }, 200, noStore);
    } catch (error) {
      if (!error?.status) console.error('project key action failed', error);
      return json({ error: error?.status ? error.message : 'Could not update project API keys.', code: error?.code }, error?.status || 500, noStore);
    }
  }

  // Emergency email + password logins. Never cached; Google admins only.
  if (ADMIN_LOGIN_ACTIONS.has(action)) {
    if (!canManageAdminLogins(admin)) {
      return json({ error: 'Only an admin signed in with Google can manage emergency logins.', code: 'admin_forbidden' }, 403);
    }
    try {
      if (action === 'listAdminLogins') return json({ ok: true, logins: await listAdminLogins(env) }, 200, { 'cache-control': 'no-store' });
      if (action === 'createAdminLogin') {
        const created = await createAdminLogin(env, admin, {
          email: body.email,
          label: body.label,
          expiresInDays: body.expiresInDays ?? 7,
          // Empty or missing: a strong password is generated and returned once.
          password: body.password ?? ''
        });
        return json({ ok: true, ...created, logins: await listAdminLogins(env) }, 200, { 'cache-control': 'no-store' });
      }
      if (action === 'changeAdminPassword') {
        const changed = await changeAdminLoginPassword(env, body.id, { password: body.password ?? '' });
        return json({ ok: true, ...changed, logins: await listAdminLogins(env) }, 200, { 'cache-control': 'no-store' });
      }
      const revoked = await revokeAdminLogin(env, body.id);
      return json({ ok: true, ...revoked, logins: await listAdminLogins(env) }, 200, { 'cache-control': 'no-store' });
    } catch (error) {
      // Our own validation errors carry a status; never show raw database errors.
      if (error?.status) return json({ error: error.message }, Number(error.status));
      return json({ error: 'Could not update emergency logins. Try again.' }, 500);
    }
  }

  if (ADMIN_READ_ACTIONS.has(action)) {
    try {
      return await cachedOrThrottled(
        request,
        env,
        {
          // Emergency logins never share cached answers with a Google admin of the same email.
          cacheKey: adminReadCacheKey(action, body, `${admin.delegated ? 'pw:' : ''}${admin.email}`),
          identity: limiterIdentity(request, admin.email),
          family: 'admin',
          action,
          ttlMs: adminReadTtl(action),
          minIntervalMs: action === 'listSharedAccounts' ? 0 : ADMIN_READ_MIN_INTERVAL_MS,
          maxPerMinute: ADMIN_D1_READS_PER_MINUTE
        },
        async () => {
          const result = await computeAdminRead(env, admin, action, body);
          if (!result) {
            const error = new Error('Unknown admin action.');
            error.status = 400;
            throw error;
          }
          return result;
        }
      );
    } catch (error) {
      return json(
        { error: error?.message || 'Admin request failed.' },
        Number(error?.status) || 500,
        { 'cache-control': 'private, no-store' }
      );
    }
  }

  if (action.startsWith('support')) {
    try {
      const result = await handleSupportAction(env, admin, action, body);
      bust('admin:support:', 'support:');
      return result ? json(result) : json({ error: 'Unknown admin action.' }, 400);
    } catch (error) {
      return json({ error: error?.message || 'Support request failed.' }, Number(error?.status) || 500);
    }
  }

  try {
    await ensureBillingTables(env);
    await ensureBurnerTables(env).catch(() => {});
    await ensureTempMailTables(env).catch(() => {});
    await ensureAdminOpsTables(env).catch(() => {});

    const ownerBypass = !admin.delegated && isOwnerIdentity(env, admin.email);

    if (action === 'archiveUsers') {
      const result = await setUserArchive(env, admin, body);
      bust('admin:users:', 'admin:stats');
      return json({ ok: true, ...result });
    }

    if (action === 'deleteUser') {
      // The admin session is a cookie, so another site must not be able to send this.
      if (!isSameSiteOrigin(request)) {
        return json({ error: 'Account deletion must be requested from LoginScout itself.' }, 403);
      }
      const deleted = await deleteUserAsAdmin(env, admin, body);
      bust('admin:users:', 'admin:stats', 'admin:support:', 'support:', 'admin:mailboxes', 'admin:numbers:');
      return json({ ok: true, deleted });
    }

    if (action === 'grant') {
      const granted = await grantComplimentary(env, body.userId || body.username, body.plan || 'premium');
      bust('admin:users:', 'admin:stats');
      return json({ ok: true, grant: granted });
    }

    if (action === 'revoke') {
      const revoked = await revokeComplimentary(env, body.userId || body.username);
      bust('admin:users:', 'admin:stats');
      return json({ ok: true, grant: revoked });
    }

    if (action === 'ensurePermanentMailboxes') {
      const seeded = await ensurePermanentMailboxes(env, admin.email);
      bust('admin:mailboxes');
      return json({ ok: true, ...seeded });
    }

    if (action === 'createPermanentMailbox') {
      const mailbox = await createPermanentMailbox(env, body);
      bust('admin:mailboxes', 'admin:inbox:');
      return json({ ok: true, mailbox, mailboxes: await listPermanentMailboxes(env) });
    }

    if (action === 'deletePermanentMailbox') {
      const deleted = await deletePermanentMailbox(env, body.address);
      bust('admin:mailboxes', 'admin:inbox:');
      return json({ ok: true, ...deleted, mailboxes: await listPermanentMailboxes(env) });
    }

    if (action === 'updateMailboxAppearance') {
      const updated = await updateMailboxAppearance(env, admin.email, body);
      bust('admin:mailboxes');
      return json({ ok: true, ...updated, mailboxes: await listPermanentMailboxes(env) });
    }

    if (action === 'markPermanentRead') {
      const marked = await markPermanentRead(env, { address: body.address, messageId: body.messageId || body.id });
      bust('admin:mailboxes', 'admin:inbox:');
      return json({ ok: true, ...marked });
    }

    if (action === 'deletePermanentMessage') {
      const deleted = await deletePermanentMessage(env, {
        messageId: body.messageId || body.id,
        address: body.address
      });
      bust('admin:mailboxes', 'admin:inbox:');
      return json({ ok: true, ...deleted });
    }

    if (action === 'sendPermanentMail') {
      const sent = await sendPermanentMailboxEmail(env, admin.email, body);
      return json({ ...sent, ok: true });
    }

    if (action === 'deletePermanentSent') {
      const deleted = await deletePermanentSent(env, {
        address: body.address,
        messageId: body.messageId || body.id
      });
      return json({ ok: true, ...deleted });
    }

    if (action === 'assignPermanentMailbox') {
      const assigned = await assignPermanentMailbox(env, {
        address: body.address,
        userId: body.userId || body.username || admin.email
      });
      bust('admin:mailboxes');
      return json({ ok: true, ...assigned });
    }

    if (action === 'saveSharedAccount') {
      const account = await saveSharedAccount(env, body.account || body);
      bust('admin:shared');
      return json({ ok: true, account });
    }

    if (action === 'deleteSharedAccount') {
      const deleted = await deleteSharedAccount(env, body.id);
      bust('admin:shared');
      return json({ ok: true, ...deleted });
    }

    if (action === 'saveProject') {
      const project = await saveProject(env, body.project);
      bust('admin:shared');
      return json({ ok: true, project });
    }

    if (action === 'deleteProject') {
      const deleted = await deleteProject(env, body.id, { discardDeleted: body.discardDeleted === true });
      bust('admin:shared');
      return json({ ok: true, ...deleted });
    }

    if (action === 'markHubEventsRead') {
      await markHubEventsRead(env, body.ids);
      return json({ ok: true });
    }

    if (action === 'undoHubEvent') {
      const account = await undoHubEvent(env, body.id);
      return json({ ok: true, title: account.title, projectId: account.projectId });
    }

    if (action === 'grantNumberCredits') {
      const grant = await grantNumberCredits(env, body.userId || body.username, body.credits);
      bust('admin:numbers:');
      return json({ ok: true, grant });
    }

    if (action === 'checkoutNumberCredits') {
      const checkout = await checkoutNumberCredits(env, request, {
        userId: admin.email,
        pack: body.pack
      });
      return json({ ok: true, ...checkout });
    }

    if (action === 'buyNumber') {
      bust('admin:numbers:');
      const bought = await buyAdminNumber(env, {
        userId: admin.email,
        country: body.country,
        operator: body.operator,
        product: body.product || body.service,
        ownerBypass
      });
      return json({ ok: true, ...bought });
    }

    if (action === 'checkNumber') {
      bust('admin:numbers:');
      const checked = await checkAdminNumber(env, {
        id: body.id || body.orderId,
        userId: admin.email
      });
      return json({ ok: true, ...checked });
    }

    if (action === 'cancelNumber') {
      bust('admin:numbers:');
      const cancelled = await cancelAdminNumber(env, {
        id: body.id || body.orderId,
        userId: admin.email
      });
      return json({ ok: true, ...cancelled });
    }

    if (action === 'finishNumber') {
      bust('admin:numbers:');
      const finished = await finishAdminNumber(env, {
        id: body.id || body.orderId,
        userId: admin.email
      });
      return json({ ok: true, ...finished });
    }

    if (action === 'removeNumber') {
      const removed = await removeAdminNumber(env, { id: body.id || body.orderId });
      bust('admin:numbers:');
      return json({ ok: true, ...removed });
    }

    return json({ error: 'Unknown admin action.' }, 400);
  } catch (error) {
    return json(
      { error: error?.message || 'Admin request failed.', ...(error?.code ? { code: error.code } : {}) },
      Number(error?.status) || 500,
      { 'cache-control': 'private, no-store' }
    );
  }
}
