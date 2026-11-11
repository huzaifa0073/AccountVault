/**
 * Consent step for the AI connector, used by the /connect page.
 *   GET  ?request=<id>  → which app is asking, and whether the visitor is signed in.
 *   POST {request, decision: 'allow' | 'deny'} → where to send the visitor next.
 */
import { json, readSession } from '../_shared/auth.js';
import {
  approveAuthRequest,
  deleteAuthRequest,
  getAuthRequest,
  isKnownRedirect,
  redirectHost
} from '../_shared/connector-store.js';
import { isSameOriginRequest } from './vault.js';

const NO_STORE = { 'cache-control': 'no-store' };

async function vaultState(env, userId) {
  const row = await env.DB.prepare('SELECT vault_json FROM vault_users WHERE username = ?').bind(userId).first();
  if (!row?.vault_json) return 'none';
  try {
    return JSON.parse(row.vault_json).keyMode === 'google' ? 'ready' : 'pin';
  } catch {
    return 'none';
  }
}

function backToApp(redirectUri, params) {
  const url = new URL(redirectUri);
  for (const [key, value] of Object.entries(params)) {
    if (value) url.searchParams.set(key, value);
  }
  return url.toString();
}

export async function onRequestGet({ request, env }) {
  if (!env.DB) return json({ error: 'Not configured.' }, 500, NO_STORE);
  const id = new URL(request.url).searchParams.get('request');
  const authRequest = await getAuthRequest(env, id);
  if (!authRequest) {
    return json({ error: 'This sign-in link expired. Start connecting again from your AI app.', code: 'expired' }, 404, NO_STORE);
  }
  const session = await readSession(request, env);
  return json(
    {
      ok: true,
      app: {
        name: authRequest.client_name,
        host: redirectHost(authRequest.redirect_uri),
        known: isKnownRedirect(authRequest.redirect_uri)
      },
      signedIn: Boolean(session?.email),
      email: session?.email || '',
      vault: session?.email ? await vaultState(env, session.email) : 'none'
    },
    200,
    NO_STORE
  );
}

export async function onRequestPost({ request, env }) {
  if (!env.DB) return json({ error: 'Not configured.' }, 500, NO_STORE);
  if (!isSameOriginRequest(request)) return json({ error: 'Invalid request.' }, 403, NO_STORE);
  const session = await readSession(request, env);
  if (!session?.email) return json({ error: 'Sign in first.', code: 'signed_out' }, 401, NO_STORE);

  let body;
  try {
    body = await request.json();
  } catch {
    return json({ error: 'Invalid JSON body.' }, 400, NO_STORE);
  }
  const authRequest = await getAuthRequest(env, body?.request);
  if (!authRequest) {
    return json({ error: 'This sign-in link expired. Start connecting again from your AI app.', code: 'expired' }, 404, NO_STORE);
  }
  const iss = new URL(request.url).origin;

  if (body.decision !== 'allow') {
    await deleteAuthRequest(env, authRequest.id);
    return json(
      { ok: true, redirect: backToApp(authRequest.redirect_uri, { error: 'access_denied', state: authRequest.state, iss }) },
      200,
      NO_STORE
    );
  }

  const vault = await vaultState(env, session.email);
  if (vault !== 'ready') {
    return json(
      {
        error:
          vault === 'pin'
            ? 'Open loginscout.com/app and finish moving your vault to your sign-in first.'
            : 'Open loginscout.com/app once to create your vault first.',
        code: `vault_${vault}`
      },
      409,
      NO_STORE
    );
  }

  const code = await approveAuthRequest(env, authRequest, session.email);
  return json(
    { ok: true, redirect: backToApp(authRequest.redirect_uri, { code, state: authRequest.state, iss }) },
    200,
    NO_STORE
  );
}
