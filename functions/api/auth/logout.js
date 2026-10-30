import {
  clearCookieHeader,
  DEVICE_ACCOUNTS_COOKIE,
  deviceAccountsCookieHeader,
  normalizeUsername,
  publicDeviceAccount,
  readDeviceSessions,
  readSession
} from '../../_shared/auth.js';
import { clearAdminCookieHeader } from '../../_shared/admin-password.js';

/**
 * Sign out. Body (optional JSON):
 * - {}                 sign out of the current account; other accounts stay on this device.
 * - { scope: 'all' }   sign out of every account on this device.
 * - { email }          forget another account on this device; the current one stays signed in.
 */
export async function onRequestPost({ request, env = {} } = {}) {
  const body = request ? await request.json().catch(() => ({})) : {};
  const session = request ? await readSession(request, env) : null;
  const device = request ? await readDeviceSessions(request, env) : [];
  const forget = normalizeUsername(body?.email ?? '');
  const headers = new Headers({ 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' });

  let remaining;
  let current = '';
  if (body?.scope === 'all') {
    remaining = [];
    headers.append('set-cookie', clearCookieHeader('av_session'));
    headers.append('set-cookie', clearAdminCookieHeader());
  } else if (forget && forget !== session?.email) {
    remaining = device.filter((item) => item.email !== forget);
    current = session?.email || '';
  } else {
    remaining = device.filter((item) => item.email !== session?.email);
    headers.append('set-cookie', clearCookieHeader('av_session'));
    // Emergency admin logins use their own cookie.
    headers.append('set-cookie', clearAdminCookieHeader());
  }
  headers.append(
    'set-cookie',
    remaining.length
      ? deviceAccountsCookieHeader(remaining.map((item) => item.token))
      : clearCookieHeader(DEVICE_ACCOUNTS_COOKIE)
  );
  return new Response(
    JSON.stringify({ ok: true, accounts: remaining.map((item) => publicDeviceAccount(item, current)) }),
    { headers }
  );
}
