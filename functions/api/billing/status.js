import { billingError, getEntitlement, resolveBillingUser } from '../../_shared/billing.js';
import { json } from '../../_shared/auth.js';

export async function onRequestPost({ request, env }) {
  try {
    const body = await request.json().catch(() => ({}));
    const user = await resolveBillingUser(request, env, body);
    if (!user) return json({ error: 'Sign in again to view your plan.' }, 401);
    return json(await getEntitlement(env, user.userId), 200, { 'cache-control': 'no-store' });
  } catch (error) {
    return billingError(error);
  }
}
