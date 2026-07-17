import { billingError, ensureBillingTables, resolveBillingUser, stripeRequest } from '../../_shared/billing.js';
import { json } from '../../_shared/auth.js';

export async function onRequestPost({ request, env }) {
  try {
    const body = await request.json().catch(() => ({}));
    const user = await resolveBillingUser(request, env, body);
    if (!user) return json({ error: 'Sign in again to manage billing.' }, 401);

    await ensureBillingTables(env);
    const subscription = await env.DB.prepare('SELECT stripe_customer_id FROM vault_subscriptions WHERE user_id = ?')
      .bind(user.userId)
      .first();
    if (!subscription?.stripe_customer_id) return json({ error: 'No billing account exists yet.' }, 404);

    const origin = new URL(request.url).origin;
    const portal = await stripeRequest(env, 'billing_portal/sessions', {
      customer: subscription.stripe_customer_id,
      return_url: `${origin}/#settings`
    });
    return json({ url: portal.url });
  } catch (error) {
    return billingError(error);
  }
}
