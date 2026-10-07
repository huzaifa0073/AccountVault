import { clearCookieHeader, createSessionCookie, parseCookies, sessionCookieHeader } from '../../../_shared/auth.js';
import { googleCallbackUrl, postSignInPath, redirectToAuthScreen } from '../../../_shared/google.js';
import { clearAdminCookieHeader } from '../../../_shared/admin-password.js';

export async function onRequestGet({ request, env }) {
  if (!env.GOOGLE_CLIENT_ID || !env.GOOGLE_CLIENT_SECRET || !env.SESSION_SECRET) {
    return redirectToAuthScreen(request, 'google_config', clearCookieHeader('av_oauth_state'));
  }

  const url = new URL(request.url);
  const oauthError = url.searchParams.get('error');
  if (oauthError) {
    return redirectToAuthScreen(
      request,
      oauthError === 'access_denied' ? 'google_cancelled' : 'google_request',
      clearCookieHeader('av_oauth_state')
    );
  }

  const code = url.searchParams.get('code');
  const state = url.searchParams.get('state');
  const storedState = parseCookies(request).av_oauth_state;

  if (!code || !state || !storedState || state !== storedState) {
    return redirectToAuthScreen(request, 'google_request', clearCookieHeader('av_oauth_state'));
  }

  const redirectUri = googleCallbackUrl(request);
  const tokenResponse = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'content-type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      client_id: env.GOOGLE_CLIENT_ID,
      client_secret: env.GOOGLE_CLIENT_SECRET,
      code,
      grant_type: 'authorization_code',
      redirect_uri: redirectUri
    })
  });

  const tokenData = await tokenResponse.json().catch(() => ({}));
  if (!tokenResponse.ok || !tokenData.access_token) {
    return redirectToAuthScreen(request, 'google_exchange', clearCookieHeader('av_oauth_state'));
  }

  const userResponse = await fetch('https://openidconnect.googleapis.com/v1/userinfo', {
    headers: { authorization: `Bearer ${tokenData.access_token}` }
  });
  const user = await userResponse.json().catch(() => ({}));

  if (!userResponse.ok || !user.email || user.email_verified === false) {
    return redirectToAuthScreen(request, 'google_identity', clearCookieHeader('av_oauth_state'));
  }

  const session = await createSessionCookie(user.email, env.SESSION_SECRET, {
    name: user.name,
    picture: user.picture
  });

  const next = postSignInPath(parseCookies(request).av_oauth_next);

  const headers = new Headers({ location: next });
  headers.append('set-cookie', sessionCookieHeader(session));
  // A new sign-in ends any emergency admin login left in this browser.
  headers.append('set-cookie', clearAdminCookieHeader());
  headers.append('set-cookie', clearCookieHeader('av_oauth_state'));
  headers.append('set-cookie', clearCookieHeader('av_oauth_next'));

  return new Response(null, {
    status: 302,
    headers
  });
}
