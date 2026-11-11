/**
 * Settings → Connected AI apps.
 *   GET  → the connector URL, the apps this user allowed, and recent activity.
 *   POST {action: 'revoke', id} → cut that app off now.
 */
import { json, readSession } from '../_shared/auth.js';
import { listActivity, listGrants, revokeGrant } from '../_shared/connector-store.js';
import { isSameOriginRequest } from './vault.js';

const NO_STORE = { 'cache-control': 'no-store' };

export async function onRequestGet({ request, env }) {
  if (!env.DB) return json({ error: 'Not configured.' }, 500, NO_STORE);
  const session = await readSession(request, env);
  if (!session?.email) return json({ error: 'Sign in first.' }, 401, NO_STORE);
  const [apps, activity] = await Promise.all([listGrants(env, session.email), listActivity(env, session.email, 30)]);
  return json({ ok: true, url: `${new URL(request.url).origin}/mcp`, apps, activity }, 200, NO_STORE);
}

export async function onRequestPost({ request, env }) {
  if (!env.DB) return json({ error: 'Not configured.' }, 500, NO_STORE);
  if (!isSameOriginRequest(request)) return json({ error: 'Invalid request.' }, 403, NO_STORE);
  const session = await readSession(request, env);
  if (!session?.email) return json({ error: 'Sign in first.' }, 401, NO_STORE);
  const body = await request.json().catch(() => ({}));
  if (body?.action !== 'revoke') return json({ error: 'Unknown action.' }, 400, NO_STORE);
  const revoked = await revokeGrant(env, session.email, body.id);
  return json({ ok: true, revoked }, 200, NO_STORE);
}
