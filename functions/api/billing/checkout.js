import {
  billingError,
  ensureBillingTables,
  hasRealStripeSubscription,
  priceIdFor,
  resolveBillingUser,
  stripeRequest
} from '../../_shared/billing.js';
import { json } from '../../_shared/auth.js';
import { androidAppPurchaseRefused, isAndroidAppRequest } from '../../_shared/app-mode.js';

/**
 * Stripe Checkout Session fields for a plan upgrade.
 * Trial days are only for first-time yearly Premium (not a repeat `sub_…`).
 */
export function checkoutSessionParams({
  plan,
  interval,
  priceId,
  origin,
  user,
  current,
  returnToOnboarding
}) {
  const params = {
    mode: 'subscription',
    'line_items[0][price]': priceId,
    'line_items[0][quantity]': '1',
    // Back into the vault (not the marketing homepage), where ?billing= shows the result.
    success_url: returnToOnboarding
      ? `${origin}/onboarding?step=6&billing=success`
      : `${origin}/app/settings?billing=success`,
    cancel_url: returnToOnboarding
      ? `${origin}/onboarding?step=6&billing=cancelled`
      : `${origin}/app/settings?billing=cancelled`,
    client_reference_id: user.userId,
    allow_promotion_codes: 'true',
    'metadata[user_id]': user.userId,
    'metadata[plan]': plan,
    'subscription_data[metadata][user_id]': user.userId,
    'subscription_data[metadata][plan]': plan
  };
  if (plan === 'premium' && interval === 'yearly' && !hasRealStripeSubscription(current)) {
    params['subscription_data[trial_period_days]'] = '3';
    params['metadata[trial_days]'] = '3';
  }
  if (current?.stripe_customer_id) params.customer = current.stripe_customer_id;
  else if (user.email) params.customer_email = user.email;
  return params;
}

export async function onRequestPost({ request, env }) {
  // Google Play: the Android app never sells plans.
  if (isAndroidAppRequest(request)) return androidAppPurchaseRefused();
  try {
    const body = await request.json().catch(() => ({}));
    const user = await resolveBillingUser(request, env, body);
    if (!user) return json({ error: 'Sign in again before upgrading.' }, 401);

    const plan = body.plan === 'pro' ? 'pro' : body.plan === 'premium' ? 'premium' : '';
    const interval = body.interval === 'yearly' ? 'yearly' : 'monthly';
    if (!plan) return json({ error: 'Choose a valid LoginScout plan.' }, 400);

    const priceId = priceIdFor(plan, interval, env);
    if (!priceId) return json({ error: `The ${plan} ${interval} Stripe price is not configured.` }, 503);

    await ensureBillingTables(env);
    const current = await env.DB.prepare(
      'SELECT stripe_customer_id, stripe_subscription_id FROM vault_subscriptions WHERE user_id = ?'
    )
      .bind(user.userId)
      .first();

    const origin = new URL(request.url).origin;
    const params = checkoutSessionParams({
      plan,
      interval,
      priceId,
      origin,
      user,
      current,
      returnToOnboarding: body.returnTo === 'onboarding'
    });

    const session = await stripeRequest(env, 'checkout/sessions', params);
    return json({ url: session.url });
  } catch (error) {
    return billingError(error);
  }
}
