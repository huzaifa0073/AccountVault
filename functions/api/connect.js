/**
 * Consent step for the AI connector, used by the /connect page.
 *   GET  ?request=<id>  → which app is asking, whether the visitor is signed in, and their vault state.
 *   POST {request, decision: 'allow' | 'deny', attribution?, referral?} → where to send the visitor next.
 */
import { json, readSession } from '../_shared/auth.js';
import { approveAuthRequest, denyAuthRequest, getAuthRequest } from '../_shared/connector-store.js';
import { createSignedInVault } from '../_shared/connector-vault.js';
import { isSameOriginRequest } from './vault.js';

const NO_STORE = { 'cache-control': 'no-store' };
const EXPIRED = { error: 'This sign-in link expired. Start connecting again from your AI app.', code: 'expired' };

function alreadyAnswered(answered) {
  return json(
    { error: 'This request was already answered. You can close this tab.', code: 'answered', answered },
    409,
    NO_STORE
  );
}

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
  if (!authRequest) return json(EXPIRED, 404, NO_STORE);
  const session = await readSession(request, env);
  return json(
    {
      ok: true,
      app: {
        name: authRequest.client_name,
        host: authRequest.app_host,
        known: Boolean(authRequest.trusted),
        // 'document': named by the website that publishes its metadata; 'redirect': by where Allow sends the code.
        via: authRequest.client_id.startsWith('https://') ? 'document' : 'redirect'
      },
      answered: authRequest.answered || '',
      signedIn: Boolean(session?.email),
      email: session?.email || '',
      // 'none' is fine: Allow creates the vault.
      vault: session?.email ? await vaultState(env, session.email) : 'none'
    },
    200,
    NO_STORE
  );
}

export async function onRequestPost({ request, env, waitUntil }) {
  if (!env.DB) return json({ error: 'Not configured.' }, 500, NO_STORE);
  if (!isSameOriginRequest(request)) return json({ error: 'Invalid request.' }, 403, NO_STORE);

  let body;
  try {
    body = await request.json();
  } catch {
    return json({ error: 'Invalid JSON body.' }, 400, NO_STORE);
  }
  const authRequest = await getAuthRequest(env, body?.request);
  if (!authRequest) return json(EXPIRED, 404, NO_STORE);
  if (authRequest.answered) return alreadyAnswered(authRequest.answered);
  const iss = new URL(request.url).origin;

  if (body.decision !== 'allow') {
    // Saying no never needs a sign-in. Only a recognized app is sent the answer;
    // an unrecognized one just stops here, so Cancel can't be used to bounce people elsewhere.
    if (!(await denyAuthRequest(env, authRequest))) return alreadyAnswered('deny');
    if (!authRequest.trusted) return json({ ok: true, closed: true }, 200, NO_STORE);
    return json(
      { ok: true, redirect: backToApp(authRequest.redirect_uri, { error: 'access_denied', state: authRequest.state, iss }) },
      200,
      NO_STORE
    );
  }

  const session = await readSession(request, env);
  if (!session?.email) return json({ error: 'Sign in first.', code: 'signed_out' }, 401, NO_STORE);

  let vault = await vaultState(env, session.email);
  if (vault === 'none') {
    await createSignedInVault(env, {
      userId: session.email,
      displayName: session.name || '',
      provider: session.provider || 'google',
      attribution: body.attribution,
      referral: body.referral,
      waitUntil
    });
    vault = await vaultState(env, session.email);
  }
  if (vault !== 'ready') {
    return json(
      {
        error:
          vault === 'pin'
            ? 'Your vault still uses a PIN. Open LoginScout and finish moving it to your sign-in first.'
            : 'Your vault could not be set up. Try again.',
        code: `vault_${vault}`
      },
      409,
      NO_STORE
    );
  }

  const code = await approveAuthRequest(env, authRequest, session.email);
  if (!code) return alreadyAnswered('allow');
  return json(
    { ok: true, redirect: backToApp(authRequest.redirect_uri, { code, state: authRequest.state, iss }) },
    200,
    NO_STORE
  );
}
