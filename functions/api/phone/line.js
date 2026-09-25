import { json } from '../../_shared/auth.js';
import { ensureBillingTables, resolveBillingUser, stripeRequest } from '../../_shared/billing.js';
import {
  countRecentClaims,
  countUnread,
  getActiveLine,
  getPrivateNumberAccess,
  listLineMessages,
  markLineFailed,
  markLineReleased,
  markMessagesRead,
  MAX_LINES_PER_30_DAYS,
  PRIVATE_NUMBER_GRACE_DAYS,
  publicLineView,
  reconcileLineEntitlement,
  reserveLine,
  setLineProviderState
} from '../../_shared/phone-line.js';
import {
  getPhoneProvider,
  normalizeUsNumber,
  phoneProviderConfigured,
  sanitizeAreaCode
} from '../../_shared/phone-provider.js';

const NO_STORE = { 'cache-control': 'no-store' };

function fail(message, status, code) {
  return json({ error: message, code }, status, NO_STORE);
}

function publicAccess(access, claimsUsed) {
  return {
    entitled: access.entitled,
    subscribed: access.subscribed,
    status: access.status,
    currentPeriodEnd: access.currentPeriodEnd,
    cancelAtPeriodEnd: access.cancelAtPeriodEnd,
    claimsLeft: Math.max(0, MAX_LINES_PER_30_DAYS - claimsUsed),
    graceDays: PRIVATE_NUMBER_GRACE_DAYS
  };
}

/** Loads the user's line, settling a pending order and the grace period. */
async function currentLine(env, userId, access) {
  let line = await getActiveLine(env, userId);
  if (!line) return null;
  if (line.provider_status === 'pending' && line.provider_order_id) {
    try {
      const status = await getPhoneProvider(env).orderStatus(line.provider_order_id);
      if (status !== 'pending') {
        await setLineProviderState(env, line.id, { orderId: null, providerStatus: status });
        if (status === 'failure') return null;
        line = { ...line, provider_status: status };
      }
    } catch {
      // Keep showing "activating"; the next load or the daily pass retries.
    }
  }
  return reconcileLineEntitlement(env, line, access.entitled);
}

async function checkoutUrl(request, env, user) {
  const priceId = String(env.STRIPE_PRICE_PRIVATE_NUMBER_MONTHLY || '').trim();
  if (!priceId) return fail('The private number price is not configured yet.', 503, 'price_missing');

  await ensureBillingTables(env);
  const [main, access] = await Promise.all([
    env.DB.prepare('SELECT stripe_customer_id FROM vault_subscriptions WHERE user_id = ?').bind(user.userId).first(),
    getPrivateNumberAccess(env, user.userId)
  ]);
  const customerId = main?.stripe_customer_id || access.customerId;

  const origin = new URL(request.url).origin;
  const params = {
    mode: 'subscription',
    'line_items[0][price]': priceId,
    'line_items[0][quantity]': '1',
    success_url: `${origin}/app/number?billing=success`,
    cancel_url: `${origin}/app/number?billing=cancelled`,
    client_reference_id: user.userId,
    allow_promotion_codes: 'true',
    'metadata[user_id]': user.userId,
    'metadata[kind]': 'private_number',
    'subscription_data[metadata][user_id]': user.userId,
    'subscription_data[metadata][kind]': 'private_number'
  };
  if (customerId) params.customer = customerId;
  else if (user.email) params.customer_email = user.email;

  const session = await stripeRequest(env, 'checkout/sessions', params);
  return json({ url: session.url }, 200, NO_STORE);
}

export async function onRequestPost({ request, env }) {
  const body = await request.json().catch(() => ({}));
  const user = await resolveBillingUser(request, env, body);
  if (!user?.userId) return fail('Sign in to use private numbers.', 401, 'signed_out');

  const action = String(body.action || 'profile').toLowerCase();
  const configured = phoneProviderConfigured(env);

  try {
    if (action === 'checkout') {
      if (!configured) return fail('Private numbers are not available yet.', 503, 'not_configured');
      return await checkoutUrl(request, env, user);
    }

    const access = await getPrivateNumberAccess(env, user.userId);
    const claimsUsed = await countRecentClaims(env, user.userId);
    const line = configured ? await currentLine(env, user.userId, access) : null;

    if (action === 'profile') {
      return json(
        {
          configured,
          access: publicAccess(access, claimsUsed),
          line: publicLineView(line),
          unread: line ? await countUnread(env, line.id) : 0
        },
        200,
        NO_STORE
      );
    }

    if (!configured) return fail('Private numbers are not available yet.', 503, 'not_configured');

    if (action === 'messages') {
      if (!line) return fail('You don’t have a private number yet.', 404, 'no_line');
      const messages = await listLineMessages(env, line.id, { limit: body.limit });
      if (body.markRead) await markMessagesRead(env, line.id);
      return json({ line: publicLineView(line), messages }, 200, NO_STORE);
    }

    if (action === 'release') {
      if (!line) return fail('You don’t have a private number to release.', 404, 'no_line');
      if (normalizeUsNumber(body.confirm) !== line.phone_number) {
        return fail('Type your number to confirm the release.', 400, 'confirm_required');
      }
      if (line.provider_status === 'success' || line.provider_status === 'pending') {
        await getPhoneProvider(env).releaseNumber(line.phone_number);
      }
      await markLineReleased(env, line.id);
      return json({ released: true, access: publicAccess(access, claimsUsed) }, 200, NO_STORE);
    }

    if (action === 'search' || action === 'claim') {
      if (!access.entitled) return fail('Add a private number to your plan first.', 403, 'subscription_required');
      if (line) return fail('You already have a private number.', 409, 'line_exists');
      if (claimsUsed >= MAX_LINES_PER_30_DAYS) {
        return fail('You’ve picked the most numbers allowed this month. Try again later.', 429, 'claim_limit');
      }
    }

    if (action === 'search') {
      const numbers = await getPhoneProvider(env).searchNumbers({
        areaCode: sanitizeAreaCode(body.areaCode),
        limit: 12
      });
      return json({ numbers }, 200, NO_STORE);
    }

    if (action === 'claim') {
      const phoneNumber = normalizeUsNumber(body.phoneNumber);
      if (!phoneNumber) return fail('Choose a valid US number.', 400, 'invalid_number');

      const provider = getPhoneProvider(env);
      const reserved = await reserveLine(env, user.userId, { phoneNumber, provider: provider.name });
      if (!reserved) return fail('That number was just taken, or you already have one. Refresh and try again.', 409, 'reserve_failed');

      let order;
      try {
        order = await provider.orderNumber({ phoneNumber, reference: reserved.id });
      } catch (error) {
        await markLineFailed(env, reserved.id);
        throw error;
      }
      await setLineProviderState(env, reserved.id, { orderId: order.orderId, providerStatus: order.status });
      if (order.status === 'failure') {
        return fail('That number couldn’t be set up. Pick another one.', 409, 'order_failed');
      }
      const claimed = await getActiveLine(env, user.userId);
      return json({ line: publicLineView(claimed) }, 200, NO_STORE);
    }

    return fail(`Unknown action: ${action}`, 400, 'unknown_action');
  } catch (error) {
    const status = Number(error?.status) || 500;
    return fail(
      status >= 500 ? 'Private numbers are temporarily unavailable. Try again.' : error.message,
      status,
      `${action}_failed`
    );
  }
}
