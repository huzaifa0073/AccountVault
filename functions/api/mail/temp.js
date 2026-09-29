import { json } from '../../_shared/auth.js';
import { getEntitlement, isPaidPlan, resolveBillingUser } from '../../_shared/billing.js';
import {
  addressConflict,
  allocateTempAddress,
  customAddressAvailability,
  customMailboxLimit,
  ensureTempMailTables,
  isReservedLocalPart,
  isTempMailAddress,
  localPartFromUserId,
  mailboxPublicView,
  normalizeRecipientAddress,
  purgeExpiredTempMail,
  releaseAddressStatement,
  releasedAddressOwner,
  TEMP_MAIL_KEEP_TTL_MS,
  TEMP_MAIL_TTL_MS,
  tempMailDomain,
  uniqueConstraintFailed,
  validateCustomLocalPart
} from '../../_shared/temp-mail.js';
import {
  listSentMessages,
  outboundProviderStatus,
  sendOutboundEmail
} from '../../_shared/outbound-mail.js';

const MAILBOX_COLUMNS = `address, user_id, local_part, created_at, expires_at, is_active, kept, label,
       COALESCE(pinned, 0) AS pinned, COALESCE(custom, 0) AS custom`;

function mailboxError(message, status, code) {
  const error = new Error(message);
  error.status = status;
  error.code = code;
  return error;
}

async function mailboxByAddress(env, address, userId) {
  return env.DB.prepare(
    `SELECT ${MAILBOX_COLUMNS}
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
    `SELECT ${MAILBOX_COLUMNS}
     FROM temp_mailboxes
     WHERE user_id = ? AND COALESCE(permanent, 0) = 0 AND COALESCE(is_active, 0) = 1
       AND (expires_at > ? OR COALESCE(kept, 0) = 1)
     ORDER BY created_at DESC
     LIMIT 1`
  )
    .bind(userId, now)
    .first();
  if (active) return active;

  return env.DB.prepare(
    `SELECT ${MAILBOX_COLUMNS}
     FROM temp_mailboxes
     WHERE user_id = ? AND COALESCE(permanent, 0) = 0 AND (expires_at > ? OR COALESCE(kept, 0) = 1)
     ORDER BY COALESCE(pinned, 0) DESC, created_at DESC
     LIMIT 1`
  )
    .bind(userId, now)
    .first();
}

async function listMailboxesForUser(env, userId) {
  const now = new Date().toISOString();
  const { results } = await env.DB.prepare(
    `SELECT
       m.address, m.user_id, m.local_part, m.created_at, m.expires_at, m.is_active, m.kept, m.label,
       COALESCE(m.pinned, 0) AS pinned, COALESCE(m.custom, 0) AS custom,
       (
         SELECT COUNT(*) FROM temp_mail_messages tm
         WHERE tm.address = m.address AND tm.user_id = m.user_id
       ) AS message_count,
       (
         SELECT code FROM temp_mail_messages tm
         WHERE tm.address = m.address AND tm.user_id = m.user_id AND tm.code IS NOT NULL
         ORDER BY tm.received_at DESC LIMIT 1
       ) AS latest_code,
       (
         SELECT subject FROM temp_mail_messages tm
         WHERE tm.address = m.address AND tm.user_id = m.user_id
         ORDER BY tm.received_at DESC LIMIT 1
       ) AS latest_subject,
       (
         SELECT COUNT(*) FROM temp_mail_messages tm
         WHERE tm.address = m.address AND tm.user_id = m.user_id
           AND (tm.read_at IS NULL OR tm.read_at = '')
       ) AS unread_count
     FROM temp_mailboxes m
     WHERE m.user_id = ? AND COALESCE(m.permanent, 0) = 0 AND (m.expires_at > ? OR COALESCE(m.kept, 0) = 1)
     ORDER BY COALESCE(m.pinned, 0) DESC, COALESCE(m.is_active, 0) DESC, m.created_at DESC
     LIMIT 40`
  )
    .bind(userId, now)
    .all();
  return results || [];
}

async function messagesForAddress(env, address, userId, limit = 40) {
  const { results } = await env.DB.prepare(
    `SELECT id, address, user_id, from_addr, subject, body_text, body_html, code, received_at, read_at, attachments_json
     FROM temp_mail_messages
     WHERE address = ? AND user_id = ?
     ORDER BY received_at DESC
     LIMIT ?`
  )
    .bind(address, userId, limit)
    .all();
  return results || [];
}

async function unreadTotal(env, userId) {
  const row = await env.DB.prepare(
    `SELECT COUNT(*) AS count FROM temp_mail_messages tm
     JOIN temp_mailboxes m ON m.address = tm.address
     WHERE tm.user_id = ? AND COALESCE(m.permanent, 0) = 0 AND (tm.read_at IS NULL OR tm.read_at = '')`
  )
    .bind(userId)
    .first();
  return Math.max(0, Number(row?.count || 0));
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

async function customMailboxCount(env, userId) {
  const row = await env.DB.prepare(
    `SELECT COUNT(*) AS count FROM temp_mailboxes
     WHERE user_id = ? AND COALESCE(custom, 0) = 1 AND COALESCE(permanent, 0) = 0`
  )
    .bind(userId)
    .first();
  return Number(row?.count || 0);
}

async function createMailbox(
  env,
  userId,
  { kept = false, pinned = false, label = '', name = '', email = '', localPart: customLocal = '' } = {}
) {
  const now = Date.now();
  const createdAt = new Date(now).toISOString();
  const ttl = kept ? TEMP_MAIL_KEEP_TTL_MS : TEMP_MAIL_TTL_MS;
  const expiresAt = new Date(now + ttl).toISOString();

  if (customLocal) {
    const status = await customAddressAvailability(env, userId, customLocal);
    if (!status.available) throw mailboxError(status.error, status.code === 'address_taken' ? 409 : 400, status.code);
    const limit = customMailboxLimit(env);
    if ((await customMailboxCount(env, userId)) >= limit) {
      throw mailboxError(
        `You can keep up to ${limit} custom addresses. Remove one to make another.`,
        409,
        'custom_limit'
      );
    }
    const row = {
      address: status.address,
      user_id: userId,
      local_part: status.localPart,
      created_at: createdAt,
      expires_at: expiresAt,
      is_active: 1,
      kept: kept ? 1 : 0,
      label: label || '',
      pinned: pinned ? 1 : 0,
      custom: 1
    };
    try {
      await env.DB.prepare(
        `INSERT INTO temp_mailboxes
          (address, user_id, local_part, created_at, expires_at, is_active, kept, label, pinned, custom)
         VALUES (?, ?, ?, ?, ?, 0, ?, ?, ?, 1)`
      )
        .bind(row.address, userId, row.local_part, createdAt, expiresAt, row.kept, row.label, row.pinned)
        .run();
    } catch (err) {
      if (uniqueConstraintFailed(err)) throw mailboxError('That address is taken.', 409, 'address_taken');
      throw err;
    }
    await setActiveMailbox(env, userId, row.address);
    return row;
  }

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
          (address, user_id, local_part, created_at, expires_at, is_active, kept, label, pinned)
         VALUES (?, ?, ?, ?, ?, 1, ?, ?, ?)`
      )
        .bind(address, userId, localPart, createdAt, expiresAt, kept ? 1 : 0, label || '', pinned ? 1 : 0)
        .run();
      return {
        address,
        user_id: userId,
        local_part: localPart,
        created_at: createdAt,
        expires_at: expiresAt,
        is_active: 1,
        kept: kept ? 1 : 0,
        label: label || '',
        pinned: pinned ? 1 : 0,
        custom: 0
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

async function pinMailbox(env, userId, address, pinned) {
  await env.DB.prepare(
    `UPDATE temp_mailboxes SET pinned = ?
     WHERE user_id = ? AND address = ? AND COALESCE(permanent, 0) = 0`
  )
    .bind(pinned ? 1 : 0, userId, address)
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

/**
 * Reopen trusts addresses that start with your user id. Without this, a user named "support"
 * could take support@, or someone could reopen a look-alike of another user's inbox. On the
 * current domain an unused address must pass the same rules as a custom name.
 */
async function unusedAddressProblem(env, userId, address) {
  const localPart = address.slice(0, address.lastIndexOf('@'));
  if (isReservedLocalPart(localPart, env)) {
    return { error: 'That address is reserved.', code: 'address_reserved' };
  }
  if (address.endsWith(`@${tempMailDomain(env)}`)) {
    const checked = validateCustomLocalPart(localPart, env);
    if (checked.error) return { error: checked.error, code: 'invalid_address' };
  }
  if (await addressConflict(env, userId, address)) {
    return { error: 'That inbox belongs to another account.', code: 'inbox_owned' };
  }
  return null;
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
  const releasedBy = await releasedAddressOwner(env, normalized);
  if (releasedBy && releasedBy !== userId) {
    return { error: 'That inbox belongs to another account.', status: 403, code: 'inbox_owned' };
  }

  const localPart = normalized.split('@')[0] || '';
  const hasOwnedMessage = await env.DB.prepare(
    'SELECT 1 AS owned FROM temp_mail_messages WHERE address = ? AND user_id = ? LIMIT 1'
  )
    .bind(normalized, userId)
    .first();
  const releasedByYou = releasedBy === userId;
  if (!hasOwnedMessage && !releasedByYou && !localPart.startsWith(localPartFromUserId(userId))) {
    return { error: 'You can only reopen temp addresses created for your vault user.', status: 403 };
  }
  if (!hasOwnedMessage && !releasedByYou) {
    const problem = await unusedAddressProblem(env, userId, normalized);
    if (problem) return { ...problem, status: 403 };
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

  await ensureTempMailTables(env);
  await purgeExpiredTempMail(env);

  const entitlement = await getEntitlement(env, user.userId);
  const paid = isPaidPlan(entitlement.plan);
  const action = String(body.action || 'status').toLowerCase();
  const requestedAddress = normalizeRecipientAddress(body.address || '');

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
    return json(withPlan(entitlement, { ready: true, deleted: true, id: messageId }));
  }

  if (action === 'send') {
    if (!paid) return premiumRequiredResponse(entitlement);
    try {
      const result = await sendOutboundEmail(env, user.userId, body);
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
    // Keep old inboxes; just create a new active one.
    let mailbox;
    try {
      mailbox = await createMailbox(env, user.userId, {
        name: String(body.displayName || body.name || user.name || ''),
        email: user.email || user.userId,
        localPart: String(body.localPart || '').trim(),
        kept: body.keep === true,
        pinned: body.pinned === true,
        label: String(body.label || '').trim().slice(0, 80)
      });
    } catch (err) {
      if (!err.status) throw err;
      return json(withPlan(entitlement, { error: err.message, code: err.code }), err.status);
    }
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

  if (action === 'check-address') {
    if (!paid) return premiumRequiredResponse(entitlement);
    const status = await customAddressAvailability(env, user.userId, body.localPart);
    return json(withPlan(entitlement, { ready: true, domain: tempMailDomain(env), ...status }));
  }

  if (action === 'pin') {
    if (!requestedAddress) return json({ error: 'Address is required.' }, 400);
    if (!paid) return premiumRequiredResponse(entitlement);
    const mailbox = await pinMailbox(env, user.userId, requestedAddress, body.pinned !== false);
    if (!mailbox) return json({ error: 'Inbox not found.' }, 404);
    const mailboxes = await listMailboxesForUser(env, user.userId);
    return json(
      withPlan(entitlement, {
        ready: true,
        address: mailbox.address,
        pinned: Boolean(mailbox.pinned),
        mailboxes: mailboxes.map((row) => mailboxPublicView(row, []))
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
      releaseAddressStatement(env, target.address, user.userId),
      env.DB.prepare('DELETE FROM temp_mail_messages WHERE address = ? AND user_id = ?')
        .bind(target.address, user.userId),
      env.DB.prepare('DELETE FROM temp_mailboxes WHERE address = ? AND user_id = ? AND COALESCE(permanent, 0) = 0')
        .bind(target.address, user.userId)
    ]);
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

    const limit = action === 'inbox' || action === 'list' ? 50 : 12;
    const messages = await messagesForAddress(env, mailbox.address, user.userId, limit);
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
