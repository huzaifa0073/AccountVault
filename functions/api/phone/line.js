import { json } from '../../_shared/auth.js';
import { androidAppPurchaseRefused, isAndroidAppRequest } from '../../_shared/app-mode.js';
import { ensureBillingTables, resolveBillingUser, stripeRequest } from '../../_shared/billing.js';
import { classifyDestination, sanitizeSmsBody } from '../../_shared/phone-guards.js';
import { signCallInstructionToken } from '../../_shared/phone-voice-auth.js';
import {
  countRecentClaims,
  countUnread,
  ensureLineVoiceCredential,
  getActiveLine,
  getPrivateNumberAccess,
  insertPhoneCall,
  listLineCalls,
  listLineMessages,
  listLineThreads,
  listThreadMessages,
  markLineFailed,
  markLineReleased,
  markMessagesRead,
  markThreadRead,
  MAX_LINES_PER_30_DAYS,
  PRIVATE_NUMBER_GRACE_DAYS,
  publicCallView,
  publicLineView,
  reconcileLineEntitlement,
  reserveLine,
  setLineProviderState,
  storeOutboundMessage
} from '../../_shared/phone-line.js';
import {
  getPhoneProvider,
  normalizeUsNumber,
  phoneProviderConfigured,
  phoneWebhookBase,
  sanitizeAreaCode,
  voiceConfigured
} from '../../_shared/phone-provider.js';
import {
  assertCallMinutesAvailable,
  consumeCallRateLimit,
  consumeOutboundSms,
  consumeSmsRateLimit,
  getPhoneUsage,
  isOptedOut,
  phoneUsageCaps,
  refundOutboundSms,
  refundSmsRateLimit
} from '../../_shared/phone-usage.js';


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

function publicUsageEmpty(caps) {
  return {
    period: '',
    smsSent: 0,
    smsCap: caps.smsCap,
    smsRemaining: caps.smsCap,
    callSeconds: 0,
    callMinutes: 0,
    callMinutesCap: caps.callMinutesCap,
    callSecondsRemaining: caps.callSecondsCap
  };
}

function requireActiveLine(line, access, { sending = false } = {}) {
  if (!line) return fail('You don’t have a private number yet.', 404, 'no_line');
  if (sending && line.provider_status !== 'success') {
    return fail('Your number is still being set up. Try again in a moment.', 409, 'activating');
  }
  if (sending && !access.entitled) {
    return fail('Renew your private number add-on to send texts and make calls.', 403, 'subscription_required');
  }
  return null;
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
  const voiceOn = voiceConfigured(env);

  try {
    if (action === 'checkout') {
      // Google Play: the Android app never sells the add-on.
      if (isAndroidAppRequest(request)) return androidAppPurchaseRefused();
      if (!configured) return fail('Private numbers are not available yet.', 503, 'not_configured');
      return await checkoutUrl(request, env, user);
    }

    const access = await getPrivateNumberAccess(env, user.userId);
    const claimsUsed = await countRecentClaims(env, user.userId);
    const line = configured ? await currentLine(env, user.userId, access) : null;
    const caps = phoneUsageCaps(env);
    const usage = configured ? await getPhoneUsage(env, user.userId) : publicUsageEmpty(caps);

    if (action === 'profile') {
      return json(
        {
          configured,
          voiceEnabled: voiceOn,
          access: publicAccess(access, claimsUsed),
          line: publicLineView(line),
          unread: line ? await countUnread(env, line.id) : 0,
          usage,
          limits: {
            smsCap: caps.smsCap,
            callMinutesCap: caps.callMinutesCap,
            destinations: 'US and Canada only (no toll-free)',
            emergency: false,
            tollFree: false
          }
        },
        200,
        NO_STORE
      );
    }

    if (!configured) return fail('Private numbers are not available yet.', 503, 'not_configured');

    if (action === 'messages') {
      const blocked = requireActiveLine(line, access);
      if (blocked) return blocked;
      const messages = await listLineMessages(env, line.id, { limit: body.limit });
      if (body.markRead) await markMessagesRead(env, line.id);
      return json({ line: publicLineView(line), messages, usage }, 200, NO_STORE);
    }

    if (action === 'threads') {
      const blocked = requireActiveLine(line, access);
      if (blocked) return blocked;
      const threads = await listLineThreads(env, line.id, { limit: body.limit });
      return json({ line: publicLineView(line), threads, usage }, 200, NO_STORE);
    }

    if (action === 'thread') {
      const blocked = requireActiveLine(line, access);
      if (blocked) return blocked;
      const peer = normalizeUsNumber(body.peer || body.to);
      if (!peer) return fail('Choose a conversation.', 400, 'invalid_number');
      const messages = await listThreadMessages(env, line.id, peer, { limit: body.limit });
      if (body.markRead !== false) await markThreadRead(env, line.id, peer);
      const optedOut = await isOptedOut(env, line.id, peer);
      return json({ line: publicLineView(line), peer, messages, optedOut, usage }, 200, NO_STORE);
    }

    if (action === 'send') {
      const blocked = requireActiveLine(line, access, { sending: true });
      if (blocked) return blocked;
      const dest = classifyDestination(body.to || body.peer, { kind: 'sms' });
      if (!dest.ok) return fail(dest.message, 400, dest.code);
      if (dest.e164 === line.phone_number) {
        return fail('You can’t text this number from itself.', 400, 'invalid_number');
      }
      const text = sanitizeSmsBody(body.text);
      if (!text) return fail('Type a message first.', 400, 'empty_message');
      if (await isOptedOut(env, line.id, dest.e164)) {
        return fail(
          'This number asked not to receive texts (STOP). They can text START if they want texts again.',
          403,
          'opted_out'
        );
      }
      const rate = await consumeSmsRateLimit(env, user.userId, dest.e164);
      if (!rate.ok) return fail(rate.message, 429, rate.code);
      const cap = await consumeOutboundSms(env, user.userId);
      if (!cap.ok) {
        await refundSmsRateLimit(env, user.userId, rate);
        return fail(cap.message, 429, cap.code);
      }

      try {
        const provider = getPhoneProvider(env);
        const origin = phoneWebhookBase(request, env);
        const sent = await provider.sendSms({
          from: line.phone_number,
          to: dest.e164,
          text,
          webhookUrl: `${origin}/api/phone/inbound`
        });
        if (!sent?.id) throw Object.assign(new Error('The text could not be sent. Try again.'), { status: 502 });
        await storeOutboundMessage(env, line, {
          id: sent.id,
          to: dest.e164,
          text,
          status: sent.status === 'failed' ? 'failed' : 'queued'
        });
        const stored = (await listThreadMessages(env, line.id, dest.e164)).find((row) => row.id === sent.id);
        return json({ message: stored, usage: cap.usage }, 200, NO_STORE);
      } catch (error) {
        await refundOutboundSms(env, user.userId);
        await refundSmsRateLimit(env, user.userId, rate);
        throw error;
      }
    }

    if (action === 'calls') {
      const blocked = requireActiveLine(line, access);
      if (blocked) return blocked;
      const calls = await listLineCalls(env, line.id, { limit: body.limit });
      return json({ line: publicLineView(line), calls, usage, voiceEnabled: voiceOn }, 200, NO_STORE);
    }

    if (action === 'voicetoken') {
      if (!line) return fail('You don’t have a private number yet.', 404, 'no_line');
      if (line.provider_status !== 'success') {
        return fail('Your number is still being set up. Try again in a moment.', 409, 'activating');
      }
      if (!voiceOn) return fail('Voice calling is not turned on yet.', 503, 'voice_unavailable');
      const provider = getPhoneProvider(env);
      const cred = await ensureLineVoiceCredential(env, line, provider);
      const token = await provider.voiceToken(cred.credentialId);
      return json(
        {
          token: token.token,
          sipUsername: cred.sipUsername,
          callerNumber: line.phone_number,
          voiceEnabled: true,
          usage
        },
        200,
        NO_STORE
      );
    }

    if (action === 'dial') {
      const blocked = requireActiveLine(line, access, { sending: true });
      if (blocked) return blocked;
      if (!voiceOn) return fail('Voice calling is not turned on yet.', 503, 'voice_unavailable');
      const dest = classifyDestination(body.to, { kind: 'call' });
      if (!dest.ok) return fail(dest.message, 400, dest.code);
      if (dest.e164 === line.phone_number) {
        return fail('You can’t call this number from itself.', 400, 'invalid_number');
      }
      assertCallMinutesAvailable(usage, caps);
      const rate = await consumeCallRateLimit(env, user.userId);
      if (!rate.ok) return fail(rate.message, 429, rate.code);

      const provider = getPhoneProvider(env);
      const cred = await ensureLineVoiceCredential(env, line, provider);
      const origin = phoneWebhookBase(request, env);
      const callRow = await insertPhoneCall(env, line, {
        direction: 'outbound',
        peerNumber: dest.e164,
        status: 'ringing'
      });
      const connectToken = await signCallInstructionToken(env, callRow.id);
      const connectUrl = `${origin}/api/phone/voice?phase=connect&call=${encodeURIComponent(callRow.id)}&vtok=${encodeURIComponent(connectToken)}`;
      const statusUrl = `${origin}/api/phone/voice?phase=status&line=${encodeURIComponent(line.id)}&call=${encodeURIComponent(callRow.id)}&dir=out`;
      const created = await provider.createOutboundCall({
        from: line.phone_number,
        to: provider.sipUri(cred.sipUsername),
        url: connectUrl,
        statusCallback: statusUrl,
        timeLimit: usage.callSecondsRemaining
      });
      if (created.callId) {
        await env.DB.prepare(`UPDATE phone_calls SET provider_call_id = ? WHERE id = ?`)
          .bind(created.callId, callRow.id)
          .run();
      }
      return json({ call: publicCallView({ ...callRow, provider_call_id: created.callId || '' }), usage }, 200, NO_STORE);
    }

    if (action === 'release') {
      if (!line) return fail('You don’t have a private number to release.', 404, 'no_line');
      if (normalizeUsNumber(body.confirm) !== line.phone_number) {
        return fail('Type your number to confirm the release.', 400, 'confirm_required');
      }
      const provider = getPhoneProvider(env);
      if (line.voice_credential_id) {
        await provider.deleteVoiceCredential(line.voice_credential_id).catch(() => null);
      }
      if (line.provider_status === 'success' || line.provider_status === 'pending') {
        await provider.releaseNumber(line.phone_number);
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
      if (order.status === 'success' && typeof provider.configureNumber === 'function') {
        await provider.configureNumber({ phoneNumber }).catch(() => null);
      }
      if (order.status === 'success' && voiceOn) {
        const claimedLine = await getActiveLine(env, user.userId);
        if (claimedLine) await ensureLineVoiceCredential(env, claimedLine, provider).catch(() => null);
      }
      const claimed = await getActiveLine(env, user.userId);
      return json({ line: publicLineView(claimed) }, 200, NO_STORE);
    }

    if (action === 'optin') {
      return fail(
        'Only the other person can turn texts back on by sending START to this number.',
        403,
        'opt_in_forbidden'
      );
    }

    return fail(`Unknown action: ${action}`, 400, 'unknown_action');
  } catch (error) {
    const status = Number(error?.status) || 500;
    return fail(
      status >= 500 ? 'Private numbers are temporarily unavailable. Try again.' : error.message,
      status,
      error?.code || `${action}_failed`
    );
  }
}
