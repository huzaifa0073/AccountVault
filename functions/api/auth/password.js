import { sessionCookieHeader } from '../../_shared/auth.js';
import { clearAdminCookieHeader } from '../../_shared/admin-password.js';
import { sendEmailCode, signInWithPassword, verifyEmailCode } from '../../_shared/password-auth.js';

function reply(body, status = 200, cookies = []) {
  const headers = new Headers({ 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' });
  for (const cookie of cookies) headers.append('set-cookie', cookie);
  return new Response(JSON.stringify(body), { status, headers });
}

/** Only LoginScout's own pages may use email sign-in. */
function fromSameSite(request) {
  const origin = request.headers.get('origin');
  if (!origin) return true;
  try {
    const strip = (host) => host.replace(/^www\./, '');
    return strip(new URL(origin).host) === strip(new URL(request.url).host);
  } catch {
    return false;
  }
}

/**
 * Email + password sign-in. Body: { action, email, code?, password? }
 * - action 'code':   email a 6-digit code (to create a password or reset one).
 * - action 'verify': check the code, set the password, and sign in.
 * - action 'login':  sign in with email and password.
 */
export async function onRequestPost({ request, env }) {
  if (!fromSameSite(request)) {
    return reply({ error: 'Sign in from LoginScout itself.', code: 'bad_origin' }, 403);
  }
  const body = await request.json().catch(() => ({}));
  const action = String(body?.action || '');
  try {
    if (action === 'code') {
      await sendEmailCode(env, request, { email: body.email });
      return reply({ ok: true });
    }
    if (action === 'verify' || action === 'login') {
      const result =
        action === 'verify'
          ? await verifyEmailCode(env, request, { email: body.email, code: body.code, password: body.password })
          : await signInWithPassword(env, request, { email: body.email, password: body.password });
      return reply({ ok: true, email: result.email }, 200, [
        sessionCookieHeader(result.session),
        // Like any fresh sign-in, this ends an emergency admin login in this browser.
        clearAdminCookieHeader()
      ]);
    }
    return reply({ error: 'Unknown action.', code: 'bad_action' }, 400);
  } catch (error) {
    const status = Number(error?.status) || 500;
    if (status >= 500 && status !== 502 && status !== 503) console.error('password auth failed', error?.message || String(error));
    return reply(
      { error: status >= 500 && !error?.code ? 'Email sign-in failed. Try again.' : error.message, code: error?.code || 'failed' },
      status
    );
  }
}
