import { clearCookieHeader, createSessionCookie, parseCookies, sessionCookieHeader } from '../../../_shared/auth.js';

export async function onRequestGet({ request, env }) {
  if (!env.GOOGLE_CLIENT_ID || !env.GOOGLE_CLIENT_SECRET || !env.SESSION_SECRET) {
    return new Response('Google sign-in environment variables are not configured.', { status: 500 });
  }

  const url = new URL(request.url);
  const code = url.searchParams.get('code');
  const state = url.searchParams.get('state');
  const storedState = parseCookies(request).av_oauth_state;

  if (!code || !state || !storedState || state !== storedState) {
    return new Response('Invalid Google sign-in request. Please try again.', {
      status: 400,
      headers: { 'set-cookie': clearCookieHeader('av_oauth_state') }
    });
  }

  const redirectUri = `${url.origin}/api/auth/google/callback`;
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
    return new Response('Google sign-in failed while exchanging the code.', { status: 401 });
  }

  const userResponse = await fetch('https://openidconnect.googleapis.com/v1/userinfo', {
    headers: { authorization: `Bearer ${tokenData.access_token}` }
  });
  const user = await userResponse.json().catch(() => ({}));

  if (!userResponse.ok || !user.email || user.email_verified === false) {
    return new Response('Google did not return a verified email address.', { status: 401 });
  }

  const session = await createSessionCookie(user.email, env.SESSION_SECRET);

  const headers = new Headers({ location: '/' });
  headers.append('set-cookie', sessionCookieHeader(session));
  headers.append('set-cookie', clearCookieHeader('av_oauth_state'));

  return new Response(null, {
    status: 302,
    headers
  });
}
