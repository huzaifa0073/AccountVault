import { addNumberCredits, ensureAdminOpsTables } from '../../_shared/admin-ops.js';
import {
  ensureBillingTables,
  planFromPriceId,
  statusFromCheckoutPayment,
  upsertCheckoutSubscription,
  upsertSubscription
} from '../../_shared/billing.js';
import { json } from '../../_shared/auth.js';
import { upsertPrivateNumberSubscription } from '../../_shared/phone-line.js';

const encoder = new TextEncoder();

/** Private-number add-on subscriptions carry this metadata kind. */
const PRIVATE_NUMBER_KIND = 'private_number';

function configuredPrivateNumberPriceId(env) {
  return String(env?.STRIPE_PRICE_PRIVATE_NUMBER_MONTHLY || '').trim();
}

function objectPriceId(object) {
  return String(object?.items?.data?.[0]?.price?.id || '').trim();
}

/** Match the add-on by checkout metadata, or by the configured monthly price ID. */
function isPrivateNumberAddon(object, env) {
  if (object?.metadata?.kind === PRIVATE_NUMBER_KIND) return true;
  const configured = configuredPrivateNumberPriceId(env);
  return Boolean(configured && objectPriceId(object) === configured);
}

function parseSignature(header) {
  const parsed = { timestamp: '', signatures: [] };
  for (const part of String(header || '').split(',')) {
    const separator = part.indexOf('=');
    if (separator === -1) continue;
    const key = part.slice(0, separator).trim();
    const value = part.slice(separator + 1).trim();
    if (key === 't') parsed.timestamp = value;
    if (key === 'v1') parsed.signatures.push(value);
  }
  return parsed;
}

function hex(bytes) {
  return [...new Uint8Array(bytes)].map((value) => value.toString(16).padStart(2, '0')).join('');
}

function safeEqual(left, right) {
  if (left.length !== right.length) return false;
  let result = 0;
  for (let index = 0; index < left.length; index += 1) result |= left.charCodeAt(index) ^ right.charCodeAt(index);
  return result === 0;
}

async function verifyStripeSignature(payload, signatureHeader, secret) {
  const signature = parseSignature(signatureHeader);
  if (!signature.timestamp || !signature.signatures.length || !secret) return false;
  if (Math.abs(Date.now() / 1000 - Number(signature.timestamp)) > 300) return false;
  const key = await crypto.subtle.importKey('raw', encoder.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const digest = await crypto.subtle.sign('HMAC', key, encoder.encode(`${signature.timestamp}.${payload}`));
  const expected = hex(digest);
  return signature.signatures.some((candidate) => safeEqual(expected, candidate));
}

function subscriptionValues(object, env) {
  const priceId = object.items?.data?.[0]?.price?.id || '';
  return {
    userId: object.metadata?.user_id,
    customerId: typeof object.customer === 'string' ? object.customer : object.customer?.id,
    subscriptionId: object.id,
    plan: object.metadata?.plan || planFromPriceId(priceId, env),
    status: object.status,
    currentPeriodEnd: object.current_period_end || null,
    cancelAtPeriodEnd: Boolean(object.cancel_at_period_end)
  };
}

/** A finished subscription whose LoginScout account no longer exists. */
export async function isEndedForMissingAccount(env, event, values) {
  const ended = event.type === 'customer.subscription.deleted' || ['canceled', 'incomplete_expired'].includes(values.status);
  if (!ended) return false;
  const user = await env.DB.prepare('SELECT 1 AS found FROM vault_users WHERE username = ?')
    .bind(String(values.userId).trim().toLowerCase())
    .first()
    .catch(() => ({ found: 1 }));
  return !user;
}

export async function onRequestPost({ request, env }) {
  const payload = await request.text();
  const valid = await verifyStripeSignature(payload, request.headers.get('stripe-signature'), env.STRIPE_WEBHOOK_SECRET);
  if (!valid) return json({ error: 'Invalid Stripe signature.' }, 400);

  const event = JSON.parse(payload);
  await ensureBillingTables(env);
  const handled = await env.DB.prepare('SELECT event_id FROM stripe_events WHERE event_id = ?').bind(event.id).first();
  if (handled) return json({ received: true });

  const object = event.data?.object || {};
  if (event.type === 'checkout.session.completed') {
    const userId = object.metadata?.user_id || object.client_reference_id;
    if (object.metadata?.kind === 'number_credits' && userId) {
      await ensureAdminOpsTables(env);
      const credits = Number(object.metadata?.credits || 0);
      if (credits > 0) await addNumberCredits(env, userId, credits);
    } else if (isPrivateNumberAddon(object, env) && userId) {
      await upsertPrivateNumberSubscription(env, {
        userId,
        customerId: typeof object.customer === 'string' ? object.customer : object.customer?.id,
        subscriptionId: typeof object.subscription === 'string' ? object.subscription : object.subscription?.id,
        status: statusFromCheckoutPayment(object.payment_status)
      });
    } else if (userId) {
      await upsertCheckoutSubscription(env, {
        userId,
        customerId: typeof object.customer === 'string' ? object.customer : object.customer?.id,
        subscriptionId: typeof object.subscription === 'string' ? object.subscription : object.subscription?.id,
        plan: object.metadata?.plan || 'premium',
        status: statusFromCheckoutPayment(object.payment_status)
      });
    }
  }

  if (event.type === 'customer.subscription.created' || event.type === 'customer.subscription.updated' || event.type === 'customer.subscription.deleted') {
    const values = subscriptionValues(object, env);
    if (values.userId && (await isEndedForMissingAccount(env, event, values))) {
      // The account was deleted (deletion cancels the subscription): don't recreate its billing row.
      const table = isPrivateNumberAddon(object, env) ? 'phone_number_subscriptions' : 'vault_subscriptions';
      await env.DB.prepare(`DELETE FROM ${table} WHERE user_id = ?`).bind(values.userId).run().catch(() => null);
    } else if (isPrivateNumberAddon(object, env)) {
      if (values.userId) await upsertPrivateNumberSubscription(env, values);
    } else if (values.userId) await upsertSubscription(env, values);
  }

  await env.DB.prepare('INSERT INTO stripe_events (event_id, processed_at) VALUES (?, ?)')
    .bind(event.id, new Date().toISOString())
    .run();
  return json({ received: true });
}
