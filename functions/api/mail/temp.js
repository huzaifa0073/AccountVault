import { json } from '../../_shared/auth.js';
import { resolveBillingUser } from '../../_shared/billing.js';
import {
  buildTempAddress,
  ensureTempMailTables,
  mailboxPublicView,
  purgeExpiredTempMail,
  TEMP_MAIL_TTL_MS,
  tempMailDomain
} from '../../_shared/temp-mail.js';

async function activeMailboxForUser(env, userId) {
  const now = new Date().toISOString();
  return env.DB.prepare(
    `SELECT address, user_id, local_part, created_at, expires_at
     FROM temp_mailboxes
     WHERE user_id = ? AND expires_at > ?
     ORDER BY created_at DESC
     LIMIT 1`
  )
    .bind(userId, now)
    .first();
}

async function messagesForAddress(env, address, userId, limit = 8) {
  const { results } = await env.DB.prepare(
    `SELECT id, address, user_id, from_addr, subject, body_text, code, received_at
     FROM temp_mail_messages
     WHERE address = ? AND user_id = ?
     ORDER BY received_at DESC
     LIMIT ?`
  )
    .bind(address, userId, limit)
    .all();
  return results || [];
}

async function createMailbox(env, userId) {
  const now = Date.now();
  const createdAt = new Date(now).toISOString();
  const expiresAt = new Date(now + TEMP_MAIL_TTL_MS).toISOString();
  const { address, localPart } = buildTempAddress(userId, env);

  await env.DB.prepare(
    `INSERT INTO temp_mailboxes (address, user_id, local_part, created_at, expires_at)
     VALUES (?, ?, ?, ?, ?)`
  )
    .bind(address, userId, localPart, createdAt, expiresAt)
    .run();

  return {
    address,
    user_id: userId,
    local_part: localPart,
    created_at: createdAt,
    expires_at: expiresAt
  };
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

  const action = String(body.action || 'status').toLowerCase();

  if (action === 'create') {
    // Replace any previous active mailbox for this user.
    const existing = await activeMailboxForUser(env, user.userId);
    if (existing?.address) {
      await env.DB.prepare('DELETE FROM temp_mail_messages WHERE address = ?')
        .bind(existing.address)
        .run();
      await env.DB.prepare('DELETE FROM temp_mailboxes WHERE address = ?')
        .bind(existing.address)
        .run();
    }

    const mailbox = await createMailbox(env, user.userId);
    return json({
      ready: true,
      domain: tempMailDomain(env),
      mailbox: mailboxPublicView(mailbox, [])
    });
  }

  if (action === 'discard') {
    const existing = await activeMailboxForUser(env, user.userId);
    if (existing?.address) {
      await env.DB.prepare('DELETE FROM temp_mail_messages WHERE address = ?')
        .bind(existing.address)
        .run();
      await env.DB.prepare('DELETE FROM temp_mailboxes WHERE address = ?')
        .bind(existing.address)
        .run();
    }
    return json({ ready: true, mailbox: null });
  }

  // status / inbox
  const mailbox = await activeMailboxForUser(env, user.userId);
  if (!mailbox) {
    return json({
      ready: true,
      domain: tempMailDomain(env),
      mailbox: null
    });
  }

  const messages = await messagesForAddress(env, mailbox.address, user.userId);
  return json({
    ready: true,
    domain: tempMailDomain(env),
    mailbox: mailboxPublicView(mailbox, messages)
  });
}

export async function onRequestGet({ request, env }) {
  return onRequestPost({
    request: new Request(request.url, {
      method: 'POST',
      headers: request.headers,
      body: JSON.stringify({ action: 'status' })
    }),
    env
  });
}
