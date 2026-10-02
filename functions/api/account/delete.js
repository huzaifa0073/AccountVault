import { clearCookieHeader, json, readSession } from '../../_shared/auth.js';
import { resolveBillingUser } from '../../_shared/billing.js';
import { DELETE_CONFIRMATION_WORD, deleteAccount } from '../../_shared/account-deletion.js';

/** Cookie-authenticated deletes must come from this site's own pages. */
export function isSameSiteOrigin(request) {
  const origin = request.headers.get('origin');
  if (!origin) return false;
  try {
    const strip = (host) => host.replace(/^www\./, '');
    return strip(new URL(origin).host) === strip(new URL(request.url).host);
  } catch {
    return false;
  }
}

export async function onRequestPost({ request, env }) {
  const body = await request.json().catch(() => ({}));

  if (String(body.confirm ?? '').trim() !== DELETE_CONFIRMATION_WORD) {
    return json({ error: `Type ${DELETE_CONFIRMATION_WORD} to confirm.`, code: 'confirmation_required' }, 400);
  }

  const origin = request.headers.get('origin');
  const session = await readSession(request, env);
  if ((session?.email || origin) && !isSameSiteOrigin(request)) {
    return json({ error: 'Account deletion must be requested from LoginScout itself.' }, 403);
  }

  // Google session, or username + PIN hash with the same lockout as sign-in.
  const user = await resolveBillingUser(request, env, body);
  if (!user) {
    return json(
      { error: "That PIN didn't match, so nothing was deleted. Check it and try again.", code: 'reauth_required' },
      401
    );
  }

  try {
    const result = await deleteAccount(env, user.userId);
    return json(
      { ok: true, ...result },
      200,
      user.method === 'google' ? { 'set-cookie': clearCookieHeader('av_session') } : {}
    );
  } catch (error) {
    console.error('account deletion failed', error?.stage, error?.cause?.message || error?.message);
    return json(
      { error: error?.stage ? error.message : 'Account deletion failed. Nothing was deleted.', code: `delete_${error?.stage || 'failed'}` },
      error?.status || 500
    );
  }
}
