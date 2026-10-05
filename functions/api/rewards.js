import { json } from '../_shared/auth.js';
import { resolveBillingUser } from '../_shared/billing.js';
import {
  FOUNDING_REWARD_DAYS,
  cleanFoundingFeedback,
  foundingFeedbackTicket,
  foundingSpotsLeft,
  grantPremium,
  hasFoundingReward,
  rewardsStatus
} from '../_shared/rewards.js';
import { SupportError, createTicket } from '../_shared/support.js';

export async function onRequestPost({ request, env }) {
  const body = await request.json().catch(() => ({}));
  const user = await resolveBillingUser(request, env, body);
  if (!user) return json({ error: 'Sign in again to see your rewards.' }, 401);
  const origin = new URL(request.url).origin;
  const action = String(body.action || 'status');

  try {
    if (action === 'status') {
      return json(await rewardsStatus(env, user.userId, origin), 200, { 'cache-control': 'no-store' });
    }

    if (action === 'founding') {
      const feedback = cleanFoundingFeedback(body.feedback);
      if (!feedback.ok) return json({ error: feedback.error, code: 'invalid_feedback' }, 400);
      if (await hasFoundingReward(env, user.userId)) {
        return json({ error: 'You already claimed your founding-member months. Thank you!', code: 'already_claimed' }, 409);
      }
      if ((await foundingSpotsLeft(env)) <= 0) {
        return json({ error: 'All founding-member spots are taken. Thanks for the feedback anyway!', code: 'no_spots' }, 410);
      }
      // The feedback lands in the admin support inbox, where it can be answered.
      await createTicket(env, user, foundingFeedbackTicket(feedback.answers));
      const grant = await grantPremium(env, user.userId, 'founding', FOUNDING_REWARD_DAYS);
      return json({ ok: true, grant, status: await rewardsStatus(env, user.userId, origin) });
    }

    return json({ error: 'Unknown rewards action.' }, 400);
  } catch (error) {
    if (error instanceof SupportError) return json({ error: error.message, code: error.code }, error.status || 400);
    throw error;
  }
}
