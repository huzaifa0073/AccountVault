import {
  appleClientSecret,
  callbackUrl,
  failFlow,
  finishFlow,
  isProviderConfigured,
  readFlowCookies,
  sameToken,
  verifyAppleIdToken
} from '../../../_shared/oauth.js';

const flow = { crossSitePost: true };

/** Apple sends the name only on the first authorization, as JSON in the `user` field. */
function nameFromAppleUser(raw) {
  try {
    const { name = {} } = JSON.parse(String(raw || '{}'));
    return [name.firstName, name.lastName].filter(Boolean).join(' ').trim();
  } catch {
    return '';
  }
}

export async function onRequestPost({ request, env }) {
  if (!isProviderConfigured(env, 'apple')) return failFlow(request, 'apple_config', flow);

  const form = await request.formData().catch(() => null);
  if (!form) return failFlow(request, 'apple_request', flow);

  const error = form.get('error');
  if (error) return failFlow(request, error === 'user_cancelled_authorize' ? 'apple_cancelled' : 'apple_request', flow);

  const code = String(form.get('code') || '');
  const cookies = readFlowCookies(request);
  if (!code || !sameToken(form.get('state'), cookies.state)) return failFlow(request, 'apple_request', flow);

  const tokenResponse = await fetch('https://appleid.apple.com/auth/token', {
    method: 'POST',
    headers: { 'content-type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      client_id: env.APPLE_CLIENT_ID,
      client_secret: await appleClientSecret(env),
      code,
      grant_type: 'authorization_code',
      redirect_uri: callbackUrl(request, 'apple')
    })
  });
  const tokenData = await tokenResponse.json().catch(() => ({}));
  if (!tokenResponse.ok || !tokenData.id_token) return failFlow(request, 'apple_exchange', flow);

  let identity;
  try {
    identity = await verifyAppleIdToken(tokenData.id_token, { clientId: env.APPLE_CLIENT_ID, nonce: cookies.nonce });
  } catch {
    return failFlow(request, 'apple_identity', flow);
  }
  if (!identity.email || !identity.emailVerified) return failFlow(request, 'apple_identity', flow);

  return finishFlow(
    request,
    env,
    { email: identity.email, name: nameFromAppleUser(form.get('user')), provider: 'apple' },
    { next: cookies.next, ...flow }
  );
}

/** A GET here means the flow was opened without Apple's form_post (e.g. a bookmarked URL). */
export async function onRequestGet({ request }) {
  return failFlow(request, 'apple_request', flow);
}
