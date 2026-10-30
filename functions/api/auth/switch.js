import {
  deviceAccountsCookieHeader,
  normalizeUsername,
  publicDeviceAccount,
  readDeviceSessions,
  sessionCookieHeader
} from '../../_shared/auth.js';
import { clearAdminCookieHeader } from '../../_shared/admin-password.js';

const NO_STORE = 'no-store';

function reply(body, status, cookies = []) {
  const headers = new Headers({ 'content-type': 'application/json; charset=utf-8', 'cache-control': NO_STORE });
  for (const cookie of cookies) headers.append('set-cookie', cookie);
  return new Response(JSON.stringify(body), { status, headers });
}

/**
 * Only LoginScout's own pages may switch accounts. A request with no Origin is
 * allowed because cross-site POSTs never carry the SameSite=Lax device cookie.
 */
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
 * Switch to another account that is still signed in on this device.
 * Body: { email }. The account must be in this device's sign-in list; nothing
 * else (no password, no new sign-in) is accepted here.
 */
export async function onRequestPost({ request, env }) {
  if (!fromSameSite(request)) {
    return reply({ error: 'Switch accounts from LoginScout itself.', code: 'bad_origin' }, 403);
  }
  const body = await request.json().catch(() => ({}));
  const email = normalizeUsername(body?.email ?? '');
  const device = await readDeviceSessions(request, env);
  const target = email ? device.find((item) => item.email === email) : null;
  if (!target) {
    return reply(
      { error: 'That account is no longer signed in on this device. Sign in to it again.', code: 'not_on_device' },
      404
    );
  }

  const order = [target, ...device.filter((item) => item.email !== target.email)];
  return reply({ ok: true, account: publicDeviceAccount(target, target.email) }, 200, [
    sessionCookieHeader(target.token),
    deviceAccountsCookieHeader(order.map((item) => item.token)),
    // Like a fresh sign-in, a switch ends any emergency admin login in this browser.
    clearAdminCookieHeader()
  ]);
}
