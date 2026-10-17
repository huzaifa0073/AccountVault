import { json } from '../../_shared/auth.js';
import { getEntitlement, isPaidPlan, resolveBillingUser } from '../../_shared/billing.js';
import {
  allocateTempAddress,
  ensureTempMailTables,
  isTempMailAddress,
  latestMessagesForAddresses,
  localPartFromUserId,
  mailboxPublicView,
  normalizeRecipientAddress,
  parseMailSince,
  purgeExpiredTempMail,
  summarizeMessagePreview,
  TEMP_MAIL_INBOX_LIMIT,
  TEMP_MAIL_KEEP_TTL_MS,
  TEMP_MAIL_PREVIEW_LIMIT,
  TEMP_MAIL_TTL_MS,
  TEMP_MAIL_UNREAD_CAP,
  tempMailDomain,
  uniqueConstraintFailed
} from '../../_shared/temp-mail.js';
import { MAIL_LIST_TTL_MS, memoryDelete, memoryGet, memorySet } from '../../_shared/short-cache.js';
import {
  MAIL_D1_READS_PER_MINUTE,
  MAIL_READ_ACTIONS,
  MAIL_READ_MIN_INTERVAL_MS,
  cachedOrThrottled,
  limiterIdentity
} from '../../_shared/read-limiter.js';
import {
  listSentMessages,
  outboundProviderStatus,
  sendOutboundEmail
} from '../../_shared/outbound-mail.js';

async function mailboxByAddress(env, address, userId) {
  return env.DB.prepare(
    `SELECT address, user_id, local_part, created_at, expires_at, is_active, kept, label
     FROM temp_mailboxes
     WHERE address = ? AND user_id = ? AND COALESCE(permanent, 0) = 0`
  )
    .bind(address, userId)
    .first();
}

async function mailboxOwnerByAddress(env, address) {
  return env.DB.prepare(
    `SELECT address, user_id, COALESCE(permanent, 0) AS permanent
     FROM temp_mailboxes
     WHERE address = ?`
  )
    .bind(address)
    .first();
}

async function activeMailboxForUser(env, userId) {
  const now = new Date().toISOString();
  const active = await env.DB.prepare(
    `SELECT address, user_id, local_part, created_at, expires_at, is_active, kept, label
     FROM temp_mailboxes
     WHERE user_id = ? AND COALESCE(permanent, 0) = 0 AND COALESCE(is_active, 0) = 1 AND expires_at > ?
     ORDER BY created_at DESC
     LIMIT 1`
  )
    .bind(userId, now)
    .first();
  if (active) return active;

  return env.DB.prepare(
    `SELECT address, user_id, local_part, created_at, expires_at, is_active, kept, label
     FROM temp_mailboxes
     WHERE user_id = ? AND COALESCE(permanent, 0) = 0 AND expires_at > ?
     ORDER BY created_at DESC
     LIMIT 1`
  )
    .bind(userId, now)
    .first();
}

async function listMailboxesForUser(env, userId) {
  const now = new Date().toISOString();
  const { results } = await env.DB.prepare(
    `SELECT address, user_id, local_part, created_at, expires_at, is_active, kept, label
     FROM temp_mailboxes
     WHERE user_id = ? AND COALESCE(permanent, 0) = 0 AND (expires_at > ? OR COALESCE(kept, 0) = 1)
     ORDER BY COALESCE(is_active, 0) DESC, created_at DESC
     LIMIT 40`
  )
    .bind(userId, now)
    .all();
  const boxes = results || [];
  const previews = await latestMessagesForAddresses(
    env,
    boxes.map((row) => row.address),
    { limit: TEMP_MAIL_PREVIEW_LIMIT, userId }
  );
  return boxes.map((row) => {
    const summary = summarizeMessagePreview(previews.get(row.address) || []);
    return {
      ...row,
      message_count: summary.messageCount,
      unread_count: summary.unreadCount,
      latest_subject: summary.latestSubject,
      latest_code: summary.latestCode
    };
  });
}

function inboxReadQuery(action, body = {}) {
  const defaultLimit = action === 'inbox' || action === 'list' ? TEMP_MAIL_INBOX_LIMIT : 12;
  const requested = Number(body.limit);
  const limit =
    Number.isFinite(requested) && requested > 0
      ? Math.min(Math.floor(requested), defaultLimit)
      : defaultLimit;
  const offset = body.offset;
  const since = parseMailSince(body.since || body.cursor);
  return { limit, offset, since };
}

async function messagesForAddress(env, address, userId, limit = TEMP_MAIL_INBOX_LIMIT, offset = 0, since = '') {
  const take = Math.min(Math.max(Number(limit) || TEMP_MAIL_INBOX_LIMIT, 1), 80);
  const skip = Math.max(Number(offset) || 0, 0);
  const sinceAt = parseMailSince(since);
  if (sinceAt) {
    const { results } = await env.DB.prepare(
      `SELECT id, address, user_id, from_addr, subject, body_text, body_html, code, received_at, read_at, attachments_json
       FROM temp_mail_messages
       WHERE address = ? AND user_id = ? AND received_at > ?
       ORDER BY received_at DESC
       LIMIT ? OFFSET ?`
    )
      .bind(address, userId, sinceAt, take, skip)
      .all();
    return results || [];
  }
  const { results } = await env.DB.prepare(
    `SELECT id, address, user_id, from_addr, subject, body_text, body_html, code, received_at, read_at, attachments_json
     FROM temp_mail_messages
     WHERE address = ? AND user_id = ?
     ORDER BY received_at DESC
     LIMIT ? OFFSET ?`
  )
    .bind(address, userId, take, skip)
    .all();
  return results || [];
}

async function unreadTotal(env, userId) {
  const cacheKey = `mail:unread:${userId}`;
  const cached = memoryGet(cacheKey, env);
  if (cached !== undefined) return cached;
  const row = await env.DB.prepare(
    `SELECT COUNT(*) AS count FROM (
       SELECT 1 FROM temp_mail_messages tm
       JOIN temp_mailboxes m ON m.address = tm.address
       WHERE tm.user_id = ? AND COALESCE(m.permanent, 0) = 0 AND (tm.read_at IS NULL OR tm.read_at = '')
       LIMIT ?
     )`
  )
    .bind(userId, TEMP_MAIL_UNREAD_CAP)
    .first();
  const count = Math.max(0, Number(row?.count || 0));
  memorySet(cacheKey, count, MAIL_LIST_TTL_MS, env);
  return count;
}

function bustMailCache(userId, env) {
  memoryDelete(`mail:${userId}:`, env);
  memoryDelete(`mail:unread:${userId}`, env);
  memoryDelete(`mail:list:${userId}`, env);
}

function fail(message, status) {
  const error = new Error(message);
  error.status = status;
  throw error;
}

async function computeMailRead(env, user, body, action, requestedAddress) {
  await ensureTempMailTables(env);
  const entitlement = await getEntitlement(env, user.userId);

  if (action === 'outbound-status') {
    return withPlan(entitlement, { ready: true, outbound: outboundProviderStatus(env) });
  }

  if (action === 'sent') {
    if (!requestedAddress) fail('Mailbox address is required.', 400);
    const owned = await mailboxByAddress(env, requestedAddress, user.userId);
    if (!owned) fail('Inbox not found.', 404);
    const sent = await listSentMessages(env, user.userId, requestedAddress, body.limit, body.offset);
    return withPlan(entitlement, { ready: true, sent });
  }

  if (action === 'unread') {
    return withPlan(entitlement, { ready: true, unreadCount: await unreadTotal(env, user.userId) });
  }

  const mailboxes = await listMailboxesForUser(env, user.userId);
  let mailbox = null;
  if (requestedAddress) {
    mailbox = await mailboxByAddress(env, requestedAddress, user.userId);
    if (!mailbox) {
      return withPlan(entitlement, {
        ready: true,
        domain: tempMailDomain(env),
        unreadCount: await unreadTotal(env, user.userId),
        mailbox: null,
        mailboxes: mailboxes.map((row) => mailboxPublicView(row, []))
      });
    }
  } else {
    mailbox = await activeMailboxForUser(env, user.userId);
  }

  if (!mailbox) {
    return withPlan(entitlement, {
      ready: true,
      domain: tempMailDomain(env),
      unreadCount: await unreadTotal(env, user.userId),
      mailbox: null,
      mailboxes: mailboxes.map((row) => mailboxPublicView(row, []))
    });
  }

  const { limit, offset, since } = inboxReadQuery(action, body);
  const messages = await messagesForAddress(env, mailbox.address, user.userId, limit, offset, since);
  return withPlan(entitlement, {
    ready: true,
    domain: tempMailDomain(env),
    unreadCount: await unreadTotal(env, user.userId),
    mailbox: mailboxPublicView(mailbox, messages),
    mailboxes: mailboxes.map((row) => mailboxPublicView(row, []))
  });
}

async function setActiveMailbox(env, userId, address) {
  await env.DB.prepare('UPDATE temp_mailboxes SET is_active = 0 WHERE user_id = ? AND COALESCE(permanent, 0) = 0')
    .bind(userId)
    .run();
  await env.DB.prepare(
    'UPDATE temp_mailboxes SET is_active = 1 WHERE user_id = ? AND address = ? AND COALESCE(permanent, 0) = 0'
  )
    .bind(userId, address)
    .run();
}

async function createMailbox(env, userId, { kept = false, label = '', name = '', email = '' } = {}) {
  const now = Date.now();
  const createdAt = new Date(now).toISOString();
  const ttl = kept ? TEMP_MAIL_KEEP_TTL_MS : TEMP_MAIL_TTL_MS;
  const expiresAt = new Date(now + ttl).toISOString();

  await env.DB.prepare('UPDATE temp_mailboxes SET is_active = 0 WHERE user_id = ? AND COALESCE(permanent, 0) = 0')
    .bind(userId)
    .run();

  let lastError = null;
  for (let attempt = 0; attempt < 8; attempt += 1) {
    const { address, localPart } = await allocateTempAddress(env, {
      userId,
      email: email || userId,
      name
    });
    try {
      await env.DB.prepare(
        `INSERT INTO temp_mailboxes
          (address, user_id, local_part, created_at, expires_at, is_active, kept, label)
         VALUES (?, ?, ?, ?, ?, 1, ?, ?)`
      )
        .bind(address, userId, localPart, createdAt, expiresAt, kept ? 1 : 0, label || '')
        .run();
      return {
        address,
        user_id: userId,
        local_part: localPart,
        created_at: createdAt,
        expires_at: expiresAt,
        is_active: 1,
        kept: kept ? 1 : 0,
        label: label || ''
      };
    } catch (err) {
      lastError = err;
      if (!uniqueConstraintFailed(err)) throw err;
    }
  }

  throw lastError || new Error('Could not create a unique temp-mail address.');
}

async function keepMailbox(env, userId, address, label = '') {
  const expiresAt = new Date(Date.now() + TEMP_MAIL_KEEP_TTL_MS).toISOString();
  await env.DB.prepare(
    `UPDATE temp_mailboxes
     SET kept = 1, expires_at = ?, label = CASE WHEN ? != '' THEN ? ELSE label END
     WHERE user_id = ? AND address = ? AND COALESCE(permanent, 0) = 0`
  )
    .bind(expiresAt, label, label, userId, address)
    .run();
  return mailboxByAddress(env, address, userId);
}

function premiumRequiredPayload(entitlement, extra = {}) {
  return {
    error: 'Premium is required to create a LoginScout disposable inbox.',
    code: 'premium_required',
    premiumRequired: true,
    plan: entitlement?.plan || 'free',
    ...extra
  };
}

function premiumRequiredResponse(entitlement) {
  return json(premiumRequiredPayload(entitlement), 403);
}

function withPlan(entitlement, payload = {}) {
  const paid = isPaidPlan(entitlement?.plan);
  return {
    ...payload,
    premiumRequired: !paid,
    plan: entitlement?.plan || 'free'
  };
}

async function claimMailbox(env, userId, address, { paid = false } = {}) {
  const normalized = normalizeRecipientAddress(address);
  const owner = await mailboxOwnerByAddress(env, normalized);
  if (owner && owner.user_id !== userId) {
    return { error: 'That inbox belongs to another account.', status: 403, code: 'inbox_owned' };
  }
  if (owner && Number(owner.permanent)) {
    return { error: 'That address is a permanent inbox.', status: 400 };
  }
  if (owner) {
    await setActiveMailbox(env, userId, normalized);
    return { mailbox: await mailboxByAddress(env, normalized, userId) };
  }

  if (!isTempMailAddress(normalized, env)) {
    return { error: 'That address is not on the temp-mail domain.', status: 400 };
  }

  const conflictingMessageOwner = await env.DB.prepare(
    `SELECT user_id FROM temp_mail_messages
     WHERE address = ? AND user_id != ?
     LIMIT 1`
  )
    .bind(normalized, userId)
    .first();
  if (conflictingMessageOwner) {
    return { error: 'That inbox belongs to another account.', status: 403, code: 'inbox_owned' };
  }

  const localPart = normalized.split('@')[0] || '';
  const hasOwnedMessage = await env.DB.prepare(
    'SELECT 1 AS owned FROM temp_mail_messages WHERE address = ? AND user_id = ? LIMIT 1'
  )
    .bind(normalized, userId)
    .first();
  if (!hasOwnedMessage && !localPart.startsWith(localPartFromUserId(userId))) {
    return { error: 'You can only reopen temp addresses created for your vault user.', status: 403 };
  }

  if (!paid) {
    return { ...premiumRequiredPayload(), status: 403 };
  }

  const now = new Date().toISOString();
  const expiresAt = new Date(Date.now() + TEMP_MAIL_KEEP_TTL_MS).toISOString();
  try {
    await env.DB.prepare(
      `INSERT INTO temp_mailboxes
        (address, user_id, local_part, created_at, expires_at, is_active, kept, label)
       VALUES (?, ?, ?, ?, ?, 1, 1, ?)`
    )
      .bind(normalized, userId, localPart, now, expiresAt, 'Recovered inbox')
      .run();
  } catch (err) {
    if (!uniqueConstraintFailed(err)) throw err;
    const raced = await mailboxOwnerByAddress(env, normalized);
    if (!raced || raced.user_id !== userId || Number(raced.permanent)) {
      return { error: 'That inbox belongs to another account.', status: 403, code: 'inbox_owned' };
    }
  }

  await setActiveMailbox(env, userId, normalized);
  return { mailbox: await mailboxByAddress(env, normalized, userId) };
}

export async function onRequestPost({ request, env }) {
  if (!env.DB) {
    return json({ error: 'D1 database binding DB is not configured.' }, 500);
  }

  let body = {};
  try {
    body = await request.json();
  } catch {
    body = {};
  }

  const user = await resolveBillingUser(request, env, body);
  if (!user?.userId) {
    return json({ error: 'Sign in to use temporary mail.' }, 401);
  }

  const action = String(body.action || 'status').toLowerCase();
  const requestedAddress = normalizeRecipientAddress(body.address || '');

  if (MAIL_READ_ACTIONS.has(action)) {
    try {
      return await cachedOrThrottled(
        request,
        env,
        {
          cacheKey: `mail:${user.userId}:${action}:${requestedAddress}:${body.limit || ''}:${body.offset || 0}:${parseMailSince(body.since || body.cursor) || ''}`,
          identity: limiterIdentity(request, user.userId),
          family: 'mail',
          action,
          ttlMs: MAIL_LIST_TTL_MS,
          minIntervalMs: MAIL_READ_MIN_INTERVAL_MS,
          maxPerMinute: MAIL_D1_READS_PER_MINUTE,
          etag: true
        },
        () => computeMailRead(env, user, body, action, requestedAddress)
      );
    } catch (error) {
      return json({ error: error?.message || 'Temporary mail is unavailable.' }, Number(error?.status) || 500);
    }
  }

  await ensureTempMailTables(env);
  await purgeExpiredTempMail(env);

  const entitlement = await getEntitlement(env, user.userId);
  const paid = isPaidPlan(entitlement.plan);

  if (action === 'outbound-status') {
    return json(
      withPlan(entitlement, {
        ready: true,
        outbound: outboundProviderStatus(env)
      })
    );
  }

  if (action === 'sent') {
    if (!requestedAddress) return json({ error: 'Mailbox address is required.' }, 400);
    const owned = await mailboxByAddress(env, requestedAddress, user.userId);
    if (!owned) return json({ error: 'Inbox not found.' }, 404);
    const sent = await listSentMessages(env, user.userId, requestedAddress, body.limit, body.offset);
    return json(
      withPlan(entitlement, {
        ready: true,
        sent
      })
    );
  }

  if (action === 'delete-sent') {
    const messageId = String(body.messageId || body.id || '').trim();
    if (!requestedAddress || !messageId) {
      return json({ error: 'Mailbox address and sent message ID are required.' }, 400);
    }
    const owned = await mailboxByAddress(env, requestedAddress, user.userId);
    if (!owned) return json({ error: 'Inbox not found.' }, 404);
    const result = await env.DB.prepare(
      'DELETE FROM temp_mail_sent WHERE id = ? AND user_id = ? AND from_addr = ?'
    )
      .bind(messageId, user.userId, requestedAddress)
      .run();
    if (!result.meta?.changes) return json({ error: 'Sent message not found.' }, 404);
    bustMailCache(user.userId, env);
    return json(withPlan(entitlement, { ready: true, deleted: true, id: messageId }));
  }

  if (action === 'send') {
    if (!paid) return premiumRequiredResponse(entitlement);
    // Earned Premium can receive mail but not send it: throwaway accounts
    // sending from @loginscout.com would put the domain on spam blocklists.
    if (entitlement.rewardOnly) {
      return json(
        {
          ...premiumRequiredPayload(entitlement),
          error: 'Sending email is included with a paid Premium plan. Your free Premium month can still receive mail.',
          code: 'paid_plan_required'
        },
        403
      );
    }
    try {
      const result = await sendOutboundEmail(env, user.userId, body);
      bustMailCache(user.userId, env);
      return json(
        withPlan(entitlement, {
          ready: true,
          ...result
        })
      );
    } catch (err) {
      return json(
        withPlan(entitlement, {
          error: err.message || 'Could not send email.',
          code: err.code || 'send_failed'
        }),
        err.status || 500
      );
    }
  }

  if (action === 'create') {
    if (!paid) return premiumRequiredResponse(entitlement);
    bustMailCache(user.userId, env);
    // Keep old inboxes; just create a new active one.
    const mailbox = await createMailbox(env, user.userId, {
      name: String(body.displayName || body.name || user.name || ''),
      email: user.email || user.userId
    });
    const messages = await messagesForAddress(env, mailbox.address, user.userId);
    const mailboxes = await listMailboxesForUser(env, user.userId);
    return json(
      withPlan(entitlement, {
        ready: true,
        domain: tempMailDomain(env),
        mailbox: mailboxPublicView(mailbox, messages),
        mailboxes: mailboxes.map((row) => mailboxPublicView(row, []))
      })
    );
  }

  if (action === 'select') {
    if (!requestedAddress) return json({ error: 'Address is required.' }, 400);
    const existing = await mailboxByAddress(env, requestedAddress, user.userId);
    if (!existing) return json({ error: 'Inbox not found.' }, 404);
    await setActiveMailbox(env, user.userId, requestedAddress);
    const mailbox = await mailboxByAddress(env, requestedAddress, user.userId);
    const messages = await messagesForAddress(env, requestedAddress, user.userId);
    return json(
      withPlan(entitlement, {
        ready: true,
        domain: tempMailDomain(env),
        mailbox: mailboxPublicView(mailbox, messages)
      })
    );
  }

  if (action === 'keep') {
    if (!requestedAddress) return json({ error: 'Address is required.' }, 400);
    const mailbox = await keepMailbox(env, user.userId, requestedAddress, String(body.label || ''));
    if (!mailbox) return json({ error: 'Inbox not found.' }, 404);
    const messages = await messagesForAddress(env, requestedAddress, user.userId);
    return json(
      withPlan(entitlement, {
        ready: true,
        mailbox: mailboxPublicView(mailbox, messages)
      })
    );
  }

  if (action === 'claim') {
    if (!requestedAddress) return json({ error: 'Address is required.' }, 400);
    const claimed = await claimMailbox(env, user.userId, requestedAddress, { paid });
    if (claimed.error) {
      return json(
        claimed.code === 'premium_required'
          ? premiumRequiredPayload(entitlement)
          : { error: claimed.error, code: claimed.code },
        claimed.status || 400
      );
    }
    const messages = await messagesForAddress(env, claimed.mailbox.address, user.userId);
    const mailboxes = await listMailboxesForUser(env, user.userId);
    return json(
      withPlan(entitlement, {
        ready: true,
        domain: tempMailDomain(env),
        mailbox: mailboxPublicView(claimed.mailbox, messages),
        mailboxes: mailboxes.map((row) => mailboxPublicView(row, []))
      })
    );
  }

  if (action === 'discard') {
    // Soft close only: clear active flag, keep inbox + messages.
    if (requestedAddress) {
      await env.DB.prepare(
        'UPDATE temp_mailboxes SET is_active = 0 WHERE user_id = ? AND address = ? AND COALESCE(permanent, 0) = 0'
      )
        .bind(user.userId, requestedAddress)
        .run();
    } else {
      await env.DB.prepare('UPDATE temp_mailboxes SET is_active = 0 WHERE user_id = ? AND COALESCE(permanent, 0) = 0')
        .bind(user.userId)
        .run();
    }
    return json(withPlan(entitlement, { ready: true, mailbox: null }));
  }

  if (action === 'unread') {
    return json(withPlan(entitlement, { ready: true, unreadCount: await unreadTotal(env, user.userId) }));
  }

  if (action === 'mark-read' || action === 'mark-all-read') {
    bustMailCache(user.userId, env);
    const now = new Date().toISOString();
    if (action === 'mark-read') {
      const messageId = String(body.messageId || body.id || '').trim();
      if (!messageId) return json({ error: 'Message id is required.' }, 400);
      await env.DB.prepare(
        `UPDATE temp_mail_messages
         SET read_at = ?
         WHERE id = ? AND user_id = ? AND (read_at IS NULL OR read_at = '')
           AND address IN (SELECT address FROM temp_mailboxes WHERE COALESCE(permanent, 0) = 0)`
      )
        .bind(now, messageId, user.userId)
        .run();
    } else if (requestedAddress) {
      const owned = await mailboxByAddress(env, requestedAddress, user.userId);
      if (!owned) return json({ error: 'Inbox not found.' }, 404);
      await env.DB.prepare(
        `UPDATE temp_mail_messages
         SET read_at = ?
         WHERE address = ? AND user_id = ? AND (read_at IS NULL OR read_at = '')`
      )
        .bind(now, requestedAddress, user.userId)
        .run();
    } else {
      await env.DB.prepare(
        `UPDATE temp_mail_messages
         SET read_at = ?
         WHERE user_id = ? AND (read_at IS NULL OR read_at = '')
           AND address IN (SELECT address FROM temp_mailboxes WHERE COALESCE(permanent, 0) = 0)`
      )
        .bind(now, user.userId)
        .run();
    }
  }

  if (action === 'delete-message') {
    const messageId = String(body.messageId || body.id || '').trim();
    if (!messageId) return json({ error: 'Message id is required.' }, 400);

    const existing = await env.DB.prepare(
      `SELECT tm.id, tm.address FROM temp_mail_messages tm
       JOIN temp_mailboxes m ON m.address = tm.address
       WHERE tm.id = ? AND tm.user_id = ? AND COALESCE(m.permanent, 0) = 0`
    )
      .bind(messageId, user.userId)
      .first();
    if (!existing) return json({ error: 'Message not found.' }, 404);

    await env.DB.prepare('DELETE FROM temp_mail_messages WHERE id = ? AND user_id = ?')
      .bind(messageId, user.userId)
      .run();
    bustMailCache(user.userId, env);

    const address = existing.address;
    const mailbox = await mailboxByAddress(env, address, user.userId);
    const messages = mailbox ? await messagesForAddress(env, address, user.userId) : [];
    const mailboxes = await listMailboxesForUser(env, user.userId);
    return json(
      withPlan(entitlement, {
        ready: true,
        domain: tempMailDomain(env),
        mailbox: mailbox ? mailboxPublicView(mailbox, messages) : null,
        mailboxes: mailboxes.map((row) => mailboxPublicView(row, []))
      })
    );
  }

  if (action === 'delete') {
    if (!requestedAddress) return json({ error: 'Address is required.' }, 400);
    const target = await mailboxByAddress(env, requestedAddress, user.userId);
    if (!target) return json({ error: 'Inbox not found.' }, 404);
    await env.DB.batch([
      env.DB.prepare('DELETE FROM temp_mail_messages WHERE address = ? AND user_id = ?')
        .bind(target.address, user.userId),
      env.DB.prepare('DELETE FROM temp_mailboxes WHERE address = ? AND user_id = ? AND COALESCE(permanent, 0) = 0')
        .bind(target.address, user.userId)
    ]);
    bustMailCache(user.userId, env);
    const mailboxes = await listMailboxesForUser(env, user.userId);
    return json(
      withPlan(entitlement, {
        ready: true,
        mailbox: null,
        unreadCount: await unreadTotal(env, user.userId),
        mailboxes: mailboxes.map((row) => mailboxPublicView(row, []))
      })
    );
  }

  if (
    action === 'list' ||
    action === 'inbox' ||
    action === 'status' ||
    action === 'mark-read' ||
    action === 'mark-all-read'
  ) {
    const mailboxes = await listMailboxesForUser(env, user.userId);
    let mailbox = null;
    if (requestedAddress) {
      mailbox = await mailboxByAddress(env, requestedAddress, user.userId);
      if (!mailbox) {
        return json(
          withPlan(entitlement, {
            ready: true,
            domain: tempMailDomain(env),
            unreadCount: await unreadTotal(env, user.userId),
            mailbox: null,
            mailboxes: mailboxes.map((row) => mailboxPublicView(row, []))
          })
        );
      }
    } else {
      mailbox = await activeMailboxForUser(env, user.userId);
    }

    if (!mailbox) {
      return json(
        withPlan(entitlement, {
          ready: true,
          domain: tempMailDomain(env),
          unreadCount: await unreadTotal(env, user.userId),
          mailbox: null,
          mailboxes: mailboxes.map((row) => mailboxPublicView(row, []))
        })
      );
    }

    const { limit, offset, since } = inboxReadQuery(action, body);
    const messages = await messagesForAddress(env, mailbox.address, user.userId, limit, offset, since);
    return json(
      withPlan(entitlement, {
        ready: true,
        domain: tempMailDomain(env),
        unreadCount: await unreadTotal(env, user.userId),
        mailbox: mailboxPublicView(mailbox, messages),
        mailboxes: mailboxes.map((row) => mailboxPublicView(row, []))
      })
    );
  }

  return json({ error: 'Unknown temp-mail action.' }, 400);
}

export async function onRequestGet({ request, env }) {
  return onRequestPost({
    request: new Request(request.url, {
      method: 'POST',
      headers: request.headers,
      body: JSON.stringify({ action: 'list' })
    }),
    env
  });
}
