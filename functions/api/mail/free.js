import { json } from '../../_shared/auth.js';
import { getEntitlement, isPaidPlan, resolveBillingUser } from '../../_shared/billing.js';
import {
  createFreeToken,
  ensureFreeTempMailTables,
  freeMailboxView,
  freeOwnerForToken,
  freeTempMailDailyCap,
  FREE_TEMP_MAIL_TTL_MS,
  isValidFreeToken,
  randomFreeLocalPart,
  sha256Hex,
  utcDay
} from '../../_shared/free-temp-mail.js';
import {
  ensureTempMailTables,
  purgeExpiredTempMail,
  TEMP_MAIL_KEEP_TTL_MS,
  tempMailDomain,
  uniqueConstraintFailed
} from '../../_shared/temp-mail.js';
import { MAIL_LIST_TTL_MS } from '../../_shared/short-cache.js';
import {
  FREE_MAIL_D1_READS_PER_MINUTE,
  FREE_MAIL_READ_MIN_INTERVAL_MS,
  cachedOrThrottled,
  limiterIdentity
} from '../../_shared/read-limiter.js';

const NO_STORE = { 'cache-control': 'no-store' };

function reply(body, status = 200) {
  return json(body, status, NO_STORE);
}

function limitReply(message, code) {
  return reply({ error: message, code, upgrade: true }, 429);
}

async function ipHash(request, env) {
  const ip = request.headers.get('cf-connecting-ip') || request.headers.get('x-forwarded-for') || 'unknown';
  return sha256Hex(`${env.SESSION_SECRET || 'loginscout'}:free-temp-mail:${ip.split(',')[0].trim()}`);
}

async function mailboxForOwner(env, owner) {
  return env.DB.prepare(
    `SELECT address, user_id, expires_at FROM temp_mailboxes
     WHERE user_id = ? ORDER BY created_at DESC LIMIT 1`
  )
    .bind(owner)
    .first();
}

async function messagesFor(env, mailbox) {
  const { results } = await env.DB.prepare(
    `SELECT id, from_addr, subject, body_text, code, received_at FROM temp_mail_messages
     WHERE address = ? AND user_id = ? ORDER BY received_at ASC LIMIT 20`
  )
    .bind(mailbox.address, mailbox.user_id)
    .all();
  return results || [];
}

async function mailboxReply(env, mailbox, extra = {}) {
  return reply({ ...extra, domain: tempMailDomain(env), mailbox: freeMailboxView(mailbox, await messagesFor(env, mailbox)) });
}

async function createFreeMailbox(request, env) {
  const cap = freeTempMailDailyCap(env);
  if (cap === 0) return limitReply('Free temp mail is paused right now. Premium inboxes still work.', 'free_paused');

  const day = utcDay();
  const ip = await ipHash(request, env);
  const claimed = await env.DB.prepare('SELECT address FROM free_temp_mail_claims WHERE ip_hash = ? AND day = ?')
    .bind(ip, day)
    .first();
  if (claimed) {
    return limitReply(
      'You have used your free inbox for today. Premium gives you unlimited private inboxes that never expire.',
      'free_daily_limit'
    );
  }
  const total = await env.DB.prepare('SELECT COUNT(*) AS n FROM free_temp_mail_claims WHERE day = ?')
    .bind(day)
    .first();
  if (Number(total?.n || 0) >= cap) {
    return limitReply('Free inboxes are all taken for today. Premium inboxes are always available.', 'free_sold_out');
  }

  const token = createFreeToken();
  const owner = await freeOwnerForToken(token);
  const now = Date.now();
  const createdAt = new Date(now).toISOString();
  const expiresAt = new Date(now + FREE_TEMP_MAIL_TTL_MS).toISOString();
  const domain = tempMailDomain(env);

  for (let attempt = 0; attempt < 6; attempt += 1) {
    const localPart = randomFreeLocalPart();
    const address = `${localPart}@${domain}`;
    try {
      await env.DB.prepare(
        `INSERT INTO temp_mailboxes (address, user_id, local_part, created_at, expires_at, is_active, kept, label)
         VALUES (?, ?, ?, ?, ?, 1, 0, 'Free inbox')`
      )
        .bind(address, owner, localPart, createdAt, expiresAt)
        .run();
    } catch (err) {
      if (uniqueConstraintFailed(err)) continue;
      throw err;
    }
    try {
      await env.DB.prepare(
        'INSERT INTO free_temp_mail_claims (ip_hash, day, address, created_at) VALUES (?, ?, ?, ?)'
      )
        .bind(ip, day, address, createdAt)
        .run();
    } catch (err) {
      // Lost a race with another tab on the same IP: undo and enforce the limit.
      await env.DB.prepare('DELETE FROM temp_mailboxes WHERE address = ?').bind(address).run();
      if (uniqueConstraintFailed(err)) {
        return limitReply('You have used your free inbox for today.', 'free_daily_limit');
      }
      throw err;
    }
    return mailboxReply(env, { address, user_id: owner, expires_at: expiresAt }, { token });
  }
  return reply({ error: 'Could not create a free inbox. Try again.' }, 500);
}

/** Paid user moves a free inbox (and its mail) into their vault as a kept inbox. */
async function adoptFreeMailbox(request, env, body, owner) {
  const user = await resolveBillingUser(request, env, body);
  if (!user?.userId) return reply({ error: 'Sign in to keep this inbox.', code: 'signin_required' }, 401);
  const entitlement = await getEntitlement(env, user.userId);
  if (!isPaidPlan(entitlement.plan)) {
    return reply({ error: 'Premium is required to keep this inbox.', code: 'premium_required', upgrade: true }, 403);
  }
  const mailbox = await mailboxForOwner(env, owner);
  if (!mailbox) return reply({ error: 'That free inbox has expired.', code: 'expired' }, 410);

  const expiresAt = new Date(Date.now() + TEMP_MAIL_KEEP_TTL_MS).toISOString();
  await env.DB.batch([
    env.DB.prepare('UPDATE temp_mailboxes SET is_active = 0 WHERE user_id = ? AND COALESCE(permanent, 0) = 0').bind(
      user.userId
    ),
    env.DB.prepare(
      `UPDATE temp_mailboxes SET user_id = ?, kept = 1, is_active = 1, expires_at = ?, label = 'Kept from free inbox'
       WHERE address = ? AND user_id = ?`
    ).bind(user.userId, expiresAt, mailbox.address, owner),
    env.DB.prepare('UPDATE temp_mail_messages SET user_id = ? WHERE address = ? AND user_id = ?').bind(
      user.userId,
      mailbox.address,
      owner
    )
  ]);
  return reply({ adopted: true, address: mailbox.address });
}

export async function onRequestPost({ request, env }) {
  if (!env.DB) return reply({ error: 'Temporary mail is not configured.' }, 500);

  let body = {};
  try {
    body = await request.json();
  } catch {
    body = {};
  }

  const action = String(body.action || 'status').toLowerCase();
  const token = String(body.token || '');
  const owner = isValidFreeToken(token) ? await freeOwnerForToken(token) : '';

  // Bots and empty status polls used to run CREATE/ALTER/purge with no token.
  if (action !== 'create' && action !== 'adopt' && !owner) {
    return reply({ mailbox: null });
  }

  if (action === 'adopt') {
    if (!owner) return reply({ error: 'Missing free inbox token.' }, 400);
    await ensureTempMailTables(env);
    await ensureFreeTempMailTables(env);
    return adoptFreeMailbox(request, env, body, owner);
  }

  if (owner && action !== 'create') {
    return await cachedOrThrottled(
      request,
      env,
      {
        cacheKey: `free:${owner}`,
        identity: limiterIdentity(request, owner),
        family: 'free-mail',
        action: 'status',
        ttlMs: MAIL_LIST_TTL_MS,
        minIntervalMs: FREE_MAIL_READ_MIN_INTERVAL_MS,
        maxPerMinute: FREE_MAIL_D1_READS_PER_MINUTE,
        etag: false
      },
      async () => {
        await ensureTempMailTables(env);
        await ensureFreeTempMailTables(env);
        const mailbox = await mailboxForOwner(env, owner);
        if (!mailbox) return { mailbox: null, domain: tempMailDomain(env), token };
        return { token, domain: tempMailDomain(env), mailbox: freeMailboxView(mailbox, await messagesFor(env, mailbox)) };
      }
    );
  }

  await ensureTempMailTables(env);
  await ensureFreeTempMailTables(env);
  if (action === 'create') {
    if (owner) {
      const existing = await mailboxForOwner(env, owner);
      if (existing) return mailboxReply(env, existing, { token });
    }
    await purgeExpiredTempMail(env);
    return createFreeMailbox(request, env);
  }
  return reply({ mailbox: null });
}
