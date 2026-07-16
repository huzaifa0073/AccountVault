import { json, readSession } from '../../_shared/auth.js';

export async function onRequestGet({ request, env }) {
  const session = await readSession(request, env);
  let hasVault = null;

  if (session?.email && env.DB) {
    try {
      const existingVault = await env.DB.prepare('SELECT 1 AS present FROM vault_users WHERE username = ?')
        .bind(session.email)
        .first();
      hasVault = Boolean(existingVault);
    } catch {
      // Identity remains valid if D1 is briefly unavailable. The PIN flow can retry the vault lookup.
    }
  }

  return json(
    {
      authenticated: Boolean(session?.email),
      email: session?.email ?? null,
      name: session?.name ?? null,
      picture: session?.picture ?? null,
      hasVault
    },
    200,
    { 'cache-control': 'no-store' }
  );
}
