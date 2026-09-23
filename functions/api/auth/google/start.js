import { base64UrlEncode } from '../../../_shared/auth.js';
import { googleCallbackUrl, redirectToAuthScreen } from '../../../_shared/google.js';
import { applyOAuthCookies, safeNextPath } from '../../../_shared/oauth.js';

export async function onRequestGet({ request, env }) {
  if (!env.GOOGLE_CLIENT_ID) {
    return redirectToAuthScreen(request, 'google_config');
  }

  const redirectUri = googleCallbackUrl(request);
  const state = base64UrlEncode(crypto.getRandomValues(new Uint8Array(24)));
  const next = safeNextPath(new URL(request.url).searchParams.get('next'));
  const params = new URLSearchParams({
    client_id: env.GOOGLE_CLIENT_ID,
    redirect_uri: redirectUri,
    response_type: 'code',
    scope: 'openid email profile',
    state,
    prompt: 'select_account'
  });

  const headers = new Headers({
    location: `https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}`
  });
  applyOAuthCookies(headers, { state, next });

  return new Response(null, {
    status: 302,
    headers
  });
}
