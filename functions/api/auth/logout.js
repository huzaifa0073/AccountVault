import { clearCookieHeader } from '../../_shared/auth.js';
import { clearAdminCookieHeader } from '../../_shared/admin-password.js';

export async function onRequestPost() {
  const headers = new Headers({ 'content-type': 'application/json; charset=utf-8' });
  headers.append('set-cookie', clearCookieHeader('av_session'));
  // Emergency admin logins use their own cookie.
  headers.append('set-cookie', clearAdminCookieHeader());
  return new Response(JSON.stringify({ ok: true }), { headers });
}
