import { billingError, ensureBillingTables, resolveBillingUser, stripeRequest } from '../../_shared/billing.js';
import { json } from '../../_shared/auth.js';
import { androidAppPurchaseRefused, isAndroidAppRequest } from '../../_shared/app-mode.js';
import { getPrivateNumberAccess } from '../../_shared/phone-line.js';

export async function onRequestPost({ request, env }) {
  // Google Play: billing is not managed from the Android app.
  if (isAndroidAppRequest(request)) return androidAppPurchaseRefused();
  try {
    const body = await request.json().catch(() => ({}));
    const user = await resolveBillingUser(request, env, body);
    if (!user) return json({ error: 'Sign in again to manage billing.' }, 401);

    await ensureBillingTables(env);
    const subscription = await env.DB.prepare('SELECT stripe_customer_id FROM vault_subscriptions WHERE user_id = ?')
      .bind(user.userId)
      .first();
    // Someone with only the private-number add-on has a customer id there instead.
    const customerId =
      subscription?.stripe_customer_id || (await getPrivateNumberAccess(env, user.userId)).customerId;
    if (!customerId) return json({ error: 'No billing account exists yet.' }, 404);

    const origin = new URL(request.url).origin;
    const portal = await stripeRequest(env, 'billing_portal/sessions', {
      customer: customerId,
      return_url: body.returnTo === 'number' ? `${origin}/app/number` : `${origin}/app/settings`
    });
    return json({ url: portal.url });
  } catch (error) {
    return billingError(error);
  }
}
