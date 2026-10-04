import { readSession } from '../../_shared/auth.js';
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

  const body = {
    authenticated: Boolean(session?.email),
    email: session?.email ?? null,
    name: session?.name ?? null,
    picture: session?.picture ?? null,
    provider: session?.provider ?? null,
    hasVault
  };
  // Keep no-store for shared caches; ETag still lets the same tab skip a body.
  return jsonWithEtag(request, body, 200, { 'cache-control': 'private, no-store' });
}
