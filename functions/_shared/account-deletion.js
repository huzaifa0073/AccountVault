/**
 * Permanent account deletion.
 *
 * Order matters so nobody is left deleted-but-still-billed:
 *   1. cancel every live Stripe subscription (stop on failure),
 *   2. release any private phone number (stop on failure),
 *   3. erase every row tied to the user in one D1 batch (all or nothing).
 * After step 3 the encrypted vault, its PIN check hash, its PIN lock counters and
 * any Google vault key are gone from D1. Business records that live in Stripe (invoices, customer)
 * are kept by Stripe, not here. 2FA codes and quick notes never reach the
 * server; they live only in each device's local storage.
 *
 * Used by /api/account/delete (the user) and the admin deleteUser action.
 */
import { stripeApi } from './billing.js';
import { getPhoneProvider } from './phone-provider.js';

export const DELETE_CONFIRMATION_WORD = 'DELETE';

const FINISHED_STRIPE_STATUSES = new Set(['canceled', 'incomplete_expired']);

const TICKETS = 'SELECT id FROM support_tickets WHERE user_id = ?1';
const MAILBOXES = 'SELECT address FROM temp_mailboxes WHERE user_id = ?1';
const LINES = 'SELECT id FROM phone_lines WHERE user_id = ?1';

function byUser(table, column = 'user_id') {
  return { needs: [table], sql: `DELETE FROM ${table} WHERE ${column} = ?1` };
}

/**
 * Every table that holds a user's data, children before parents. Steps whose
 * tables were never created on this database are skipped.
 */
export const PURGE_STEPS = Object.freeze([
  {
    needs: ['support_attachment_chunks', 'support_attachments', 'support_tickets'],
    sql: `DELETE FROM support_attachment_chunks WHERE attachment_id IN (
      SELECT id FROM support_attachments WHERE owner_id = ?1 OR ticket_id IN (${TICKETS}))`
  },
  {
    needs: ['support_attachments', 'support_tickets'],
    sql: `DELETE FROM support_attachments WHERE owner_id = ?1 OR ticket_id IN (${TICKETS})`
  },
  { needs: ['support_messages', 'support_tickets'], sql: `DELETE FROM support_messages WHERE ticket_id IN (${TICKETS})` },
  {
    needs: ['support_notifications', 'support_tickets'],
    sql: `DELETE FROM support_notifications WHERE ticket_id IN (${TICKETS})`
  },
  byUser('support_tickets'),

  {
    needs: ['free_temp_mail_claims', 'temp_mailboxes'],
    sql: `DELETE FROM free_temp_mail_claims WHERE address IN (${MAILBOXES})`
  },
  {
    needs: ['temp_mail_messages', 'temp_mailboxes'],
    sql: `DELETE FROM temp_mail_messages WHERE user_id = ?1 OR address IN (${MAILBOXES})`
  },
  byUser('temp_mail_sent'),
  byUser('temp_mailboxes'),

  { needs: ['phone_opt_outs', 'phone_lines'], sql: `DELETE FROM phone_opt_outs WHERE line_id IN (${LINES})` },
  byUser('phone_messages'),
  byUser('phone_calls'),
  byUser('phone_lines'),
  byUser('phone_number_subscriptions'),
  byUser('phone_usage'),
  byUser('phone_rate_limits'),
  byUser('phone_sms_recipients'),
  {
    needs: ['assistant_rate_limits'],
    sql: `DELETE FROM assistant_rate_limits WHERE bucket = 'user:' || ?1`
  },
  {
    // PIN lock counters (pin-guard.js) keyed by the normalised username: 'user:<name>' and
    // 'pair:<name>|<ip>'. Counters keyed only by IP address ('ip:<ip>') are not tied to a user and stay.
    needs: ['pin_attempts'],
    sql: `DELETE FROM pin_attempts
      WHERE key = 'user:' || ?1 OR substr(key, 1, length('pair:' || ?1 || '|')) = 'pair:' || ?1 || '|'`
  },

  byUser('burner_orders'),
  byUser('burner_usage'),
  byUser('burner_purchase_locks'),
  byUser('number_credits'),
  byUser('admin_number_orders'),
  byUser('admin_user_archive'),
  byUser('signup_sources', 'username'),

  byUser('premium_grants'),
  byUser('referral_codes'),
  { needs: ['referrals'], sql: 'DELETE FROM referrals WHERE referred_id = ?1 OR referrer_id = ?1' },

  byUser('welcome_emails'),
  byUser('email_opt_outs'),

  // Email + password sign-in (password-auth.js): the password, any pending code, and its lock counters.
  byUser('password_users', 'email'),
  byUser('email_codes', 'email'),
  {
    needs: ['pin_attempts'],
    sql: `DELETE FROM pin_attempts
      WHERE key = 'pw:user:' || ?1 OR substr(key, 1, length('pw:pair:' || ?1 || '|')) = 'pw:pair:' || ?1 || '|'`
  },

  // AI connector (connector-store.js): tokens and codes first, then the activity log and the grants.
  byUser('oauth_tokens'),
  byUser('oauth_codes'),
  byUser('connector_activity'),
  byUser('connector_app_limits'),
  byUser('connector_grants'),

  byUser('vault_usage'),
  byUser('vault_subscriptions'),
  byUser('vault_google_keys'),
  byUser('vault_users', 'username')
]);

export async function existingTables(env) {
  const result = await env.DB.prepare(`SELECT name FROM sqlite_master WHERE type = 'table'`).all();
  return new Set((result?.results || []).map((row) => row.name));
}

/** Stripe customers that may hold subscriptions for this user. */
export async function stripeCustomerIds(env, userId, tables) {
  const ids = new Set();
  for (const table of ['vault_subscriptions', 'phone_number_subscriptions']) {
    if (!tables.has(table)) continue;
    const row = await env.DB.prepare(`SELECT stripe_customer_id FROM ${table} WHERE user_id = ?`).bind(userId).first();
    const id = String(row?.stripe_customer_id || '').trim();
    if (id) ids.add(id);
  }
  return [...ids];
}

/**
 * Cancels, immediately and without proration refunds, every subscription
 * those customers still have. Returns the cancelled subscription ids.
 * @param {(method: string, path: string, params?: Record<string, string>) => Promise<any>} stripe
 */
export async function cancelStripeSubscriptions(customerIds, stripe) {
  const cancelled = [];
  for (const customer of customerIds) {
    const list = await stripe('GET', 'subscriptions', { customer, status: 'all', limit: '100' });
    for (const subscription of list?.data || []) {
      if (!subscription?.id || FINISHED_STRIPE_STATUSES.has(subscription.status)) continue;
      await stripe('DELETE', `subscriptions/${encodeURIComponent(subscription.id)}`);
      cancelled.push(subscription.id);
    }
  }
  return cancelled;
}

/** Gives any active private number back to the carrier. Returns how many were released. */
export async function releasePhoneLines(env, userId, tables, providerFactory = getPhoneProvider) {
  if (!tables.has('phone_lines')) return 0;
  const result = await env.DB.prepare(`SELECT * FROM phone_lines WHERE user_id = ? AND status = 'active'`)
    .bind(userId)
    .all();
  const lines = result?.results || [];
  if (!lines.length) return 0;

  const provider = providerFactory(env);
  for (const line of lines) {
    const credentialId = String(line.voice_credential_id || '').trim();
    if (credentialId && typeof provider.deleteVoiceCredential === 'function') {
      await provider.deleteVoiceCredential(credentialId).catch(() => null);
    }
    if (line.phone_number && line.provider_status !== 'failure') await provider.releaseNumber(line.phone_number);
  }
  return lines.length;
}

/** Erases every row tied to the user in one transaction. Returns rows removed. */
export async function purgeUserData(env, userId, tables) {
  const statements = PURGE_STEPS.filter((step) => step.needs.every((table) => tables.has(table))).map((step) =>
    env.DB.prepare(step.sql).bind(userId)
  );
  if (!statements.length) return 0;
  const results = await env.DB.batch(statements);
  return results.reduce((sum, result) => sum + (Number(result?.meta?.changes) || 0), 0);
}

function stageError(stage, message, cause) {
  const error = new Error(message);
  error.stage = stage;
  error.status = Number(cause?.status) >= 400 && Number(cause?.status) < 500 ? 409 : 502;
  error.cause = cause;
  return error;
}

/**
 * @param {any} env
 * @param {string} userId normalised username or Google email
 * @param {{ stripe?: Function, phoneProvider?: Function }} [deps] injectable for tests
 */
export async function deleteAccount(env, userId, deps = {}) {
  const id = String(userId || '').trim().toLowerCase();
  if (!id) throw stageError('input', 'No account was given.', { status: 400 });
  const stripe = deps.stripe || ((method, path, params) => stripeApi(env, method, path, params));

  const tables = await existingTables(env);

  let cancelledSubscriptions = [];
  try {
    cancelledSubscriptions = await cancelStripeSubscriptions(await stripeCustomerIds(env, id, tables), stripe);
  } catch (error) {
    throw stageError(
      'billing',
      "We couldn't cancel your subscription with Stripe, so nothing was deleted. Please try again in a minute, or contact support.",
      error
    );
  }

  let releasedNumbers = 0;
  try {
    releasedNumbers = await releasePhoneLines(env, id, tables, deps.phoneProvider);
  } catch (error) {
    throw stageError(
      'phone',
      "We couldn't release your phone number, so your account wasn't deleted. Your subscription is already cancelled. Please try again, or contact support.",
      error
    );
  }

  let rowsDeleted = 0;
  try {
    rowsDeleted = await purgeUserData(env, id, tables);
  } catch (error) {
    throw stageError(
      'data',
      cancelledSubscriptions.length || releasedNumbers
        ? "Your billing was cancelled, but erasing your data didn't finish. Please try again, or contact support."
        : "We couldn't erase your data just now, so nothing was deleted. Please try again.",
      error
    );
  }
  return { cancelledSubscriptions, releasedNumbers, rowsDeleted };
}
