import {
  MICROSOFT_AUTHORITY,
  callbackUrl,
  failFlow,
  finishFlow,
  isProviderConfigured,
  readFlowCookies,
  sameToken
} from '../../../_shared/oauth.js';

export async function onRequestGet({ request, env }) {
  if (!isProviderConfigured(env, 'microsoft')) return failFlow(request, 'microsoft_config');

  const url = new URL(request.url);
  const error = url.searchParams.get('error');
  if (error) return failFlow(request, error === 'access_denied' ? 'microsoft_cancelled' : 'microsoft_request');

  const code = url.searchParams.get('code');
  const cookies = readFlowCookies(request);
  if (!code || !sameToken(url.searchParams.get('state'), cookies.state)) return failFlow(request, 'microsoft_request');

  const tokenResponse = await fetch(`${MICROSOFT_AUTHORITY}/token`, {
    method: 'POST',
    headers: { 'content-type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      client_id: env.MICROSOFT_CLIENT_ID,
      client_secret: env.MICROSOFT_CLIENT_SECRET,
      code,
      grant_type: 'authorization_code',
      redirect_uri: callbackUrl(request, 'microsoft'),
      scope: 'openid email profile'
    })
  });
  const tokenData = await tokenResponse.json().catch(() => ({}));
  if (!tokenResponse.ok || !tokenData.access_token) return failFlow(request, 'microsoft_exchange');

  const userResponse = await fetch('https://graph.microsoft.com/oidc/userinfo', {
    headers: { authorization: `Bearer ${tokenData.access_token}` }
  });
  const user = await userResponse.json().catch(() => ({}));
  if (!userResponse.ok || !user.email) return failFlow(request, 'microsoft_identity');

  return finishFlow(
    request,
    env,
    { email: user.email, name: user.name || [user.given_name, user.family_name].filter(Boolean).join(' '), provider: 'microsoft' },
    { next: cookies.next }
  );
}
