import { json } from '../../_shared/auth.js';
import { resolveBillingUser } from '../../_shared/billing.js';
import { MAIL_LIST_TTL_MS, memoryDelete } from '../../_shared/short-cache.js';
import {
  SUPPORT_D1_READS_PER_MINUTE,
  SUPPORT_READ_MIN_INTERVAL_MS,
  cachedOrThrottled,
  limiterIdentity
} from '../../_shared/read-limiter.js';
import {
  createTicket,
  deletePendingAttachment,
  getUserTicket,
  listUserTickets,
  replyAsUser,
  userUnreadSummary
} from '../../_shared/support.js';
import { notifySupportTeam } from '../../_shared/support-notify.js';

/**
 * Customer support tickets. Works for Google sessions (cookie) and
 * username vaults (username + authHash in the body), like temp mail.
 */
export async function onRequestPost({ request, env, waitUntil }) {
  if (!env.DB) return json({ error: 'D1 database binding DB is not configured.' }, 500);

  let body = {};
  try {
    body = await request.json();
  } catch {
    body = {};
  }

  try {
    const user = await resolveBillingUser(request, env, body);
    if (!user?.userId) {
      return json({ error: 'Sign in to contact support.', code: 'auth_required' }, 401);
    }

    const action = String(body.action || 'list');
    // Email the support inbox without delaying the customer's response.
    const notify = (ticket, kind, message) => {
      const task = notifySupportTeam(env, { ticket, kind, message, customer: user.email || user.userId }).catch(() => {});
      if (typeof waitUntil === 'function') waitUntil(task);
    };

    if (action === 'unread' || action === 'list' || action === 'get') {
      return await cachedOrThrottled(
        request,
        env,
        {
          cacheKey: `support:${user.userId}:${action}:${body.ticketId || ''}`,
          identity: limiterIdentity(request, user.userId),
          family: 'support',
          action,
          ttlMs: MAIL_LIST_TTL_MS,
          minIntervalMs: SUPPORT_READ_MIN_INTERVAL_MS,
          maxPerMinute: SUPPORT_D1_READS_PER_MINUTE,
          etag: false
        },
        async () => {
          if (action === 'unread') return { ok: true, ...(await userUnreadSummary(env, user.userId)) };
          if (action === 'get') {
            const ticket = await getUserTicket(env, user.userId, body.ticketId);
            memoryDelete(`support:${user.userId}:unread`, env);
            return { ok: true, ticket };
          }
          const [tickets, unread] = await Promise.all([
            listUserTickets(env, user.userId),
            userUnreadSummary(env, user.userId)
          ]);
          return { ok: true, tickets, ...unread };
        }
      );
    }
    if (action === 'create') {
      memoryDelete(`support:${user.userId}:`, env);
      memoryDelete('admin:support:', env);
      const ticket = await createTicket(env, user, {
        category: body.category,
        subject: body.subject,
        description: body.description,
        attachmentIds: body.attachmentIds
      });
      notify(ticket, 'new', ticket.messages[0]);
      return json({ ok: true, ticket });
    }
    if (action === 'reply') {
      memoryDelete(`support:${user.userId}:`, env);
      memoryDelete('admin:support:', env);
      const ticket = await replyAsUser(env, user, {
        ticketId: body.ticketId,
        body: body.body,
        attachmentIds: body.attachmentIds
      });
      notify(ticket, 'reply', ticket.messages.filter((m) => m.role === 'user').at(-1));
      return json({ ok: true, ticket });
    }
    if (action === 'removeAttachment') {
      return json({ ok: true, ...(await deletePendingAttachment(env, user.userId, body.attachmentId)) });
    }

    return json({ error: 'Unknown support action.' }, 400);
  } catch (error) {
    const status = Number(error?.status) || 500;
    return json(
      { error: status >= 500 ? 'Support request failed. Try again.' : error.message, code: error?.code },
      status
    );
  }
}
