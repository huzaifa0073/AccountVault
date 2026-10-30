import {
  deviceAccountsCookieHeader,
  MAX_DEVICE_ACCOUNTS,
  parseCookies,
  publicDeviceAccount,
  readDeviceSessions,
  readSession
} from '../../_shared/auth.js';
import { jsonWithEtag, MAIL_LIST_TTL_MS, memoryGet, memorySet } from '../../_shared/short-cache.js';

export async function onRequestGet({ request, env }) {
  const session = await readSession(request, env);
  let hasVault = null;

  if (session?.email && env.DB) {
    const cacheKey = `session:hasVault:${session.email}`;
    const cached = memoryGet(cacheKey, env);
    if (cached !== undefined) {
      hasVault = cached;
    } else {
      try {
        const existingVault = await env.DB.prepare('SELECT 1 AS present FROM vault_users WHERE username = ?')
          .bind(session.email)
          .first();
        hasVault = Boolean(existingVault);
        memorySet(cacheKey, hasVault, MAIL_LIST_TTL_MS, env);
      } catch {
        // Identity remains valid if D1 is briefly unavailable. Vault open/setup can retry.
      }
    }
  }

  // Keep the current sign-in on this device's account list, so the switcher can
  // come back to it after another account is added. Apple's callback is a
  // cross-site POST that cannot see this list, so it is kept up to date here.
  let device = await readDeviceSessions(request, env);
  const headers = { 'cache-control': 'private, no-store' };
  if (session?.email) {
    const token = parseCookies(request).av_session;
    const listed = device.find((item) => item.email === session.email);
    if (!listed || listed.token !== token) {
      device = [{ ...session, token }, ...device.filter((item) => item.email !== session.email)].slice(
        0,
        MAX_DEVICE_ACCOUNTS
      );
      headers['set-cookie'] = deviceAccountsCookieHeader(device.map((item) => item.token));
    }
  }

  const body = {
    authenticated: Boolean(session?.email),
    email: session?.email ?? null,
    name: session?.name ?? null,
    picture: session?.picture ?? null,
    provider: session?.provider ?? null,
    hasVault,
    accounts: device.map((item) => publicDeviceAccount(item, session?.email))
  };
  // Keep no-store for shared caches; ETag still lets the same tab skip a body.
  return jsonWithEtag(request, body, 200, headers);
}
