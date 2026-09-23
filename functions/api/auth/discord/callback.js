import { clearCookieHeader, createSessionCookie, parseCookies, sessionCookieHeader } from '../../../_shared/auth.js';
import { discordAvatarUrl, discordCallbackUrl, discordDisplayName } from '../../../_shared/discord.js';
import { readOAuthNext, redirectToAuthScreen } from '../../../_shared/oauth.js';

export async function onRequestGet({ request, env }) {
  if (!env.DISCORD_CLIENT_ID || !env.DISCORD_CLIENT_SECRET || !env.SESSION_SECRET) {
    return redirectToAuthScreen(request, 'discord_config', clearCookieHeader('av_oauth_state'));
  }

  const url = new URL(request.url);
  const oauthError = url.searchParams.get('error');
  if (oauthError) {
    return redirectToAuthScreen(
      request,
      oauthError === 'access_denied' ? 'discord_cancelled' : 'discord_request',
      clearCookieHeader('av_oauth_state')
    );
  }

  const code = url.searchParams.get('code');
  const state = url.searchParams.get('state');
  const storedState = parseCookies(request).av_oauth_state;

  if (!code || !state || !storedState || state !== storedState) {
    return redirectToAuthScreen(request, 'discord_request', clearCookieHeader('av_oauth_state'));
  }

  const redirectUri = discordCallbackUrl(request);
  const tokenResponse = await fetch('https://discord.com/api/oauth2/token', {
    method: 'POST',
    headers: {
      'content-type': 'application/x-www-form-urlencoded',
      'user-agent': 'LoginScout (https://loginscout.com)'
    },
    body: new URLSearchParams({
      client_id: env.DISCORD_CLIENT_ID,
      client_secret: env.DISCORD_CLIENT_SECRET,
      code,
      grant_type: 'authorization_code',
      redirect_uri: redirectUri
    })
  });

  const tokenData = await tokenResponse.json().catch(() => ({}));
  if (!tokenResponse.ok || !tokenData.access_token) {
    return redirectToAuthScreen(request, 'discord_exchange', clearCookieHeader('av_oauth_state'));
  }

  const userResponse = await fetch('https://discord.com/api/users/@me', {
    headers: {
      authorization: `Bearer ${tokenData.access_token}`,
      'user-agent': 'LoginScout (https://loginscout.com)'
    }
  });
  const user = await userResponse.json().catch(() => ({}));
  const email = String(user.email || '').trim();

  if (!userResponse.ok || !email || !email.includes('@') || user.verified === false) {
    return redirectToAuthScreen(request, 'discord_identity', clearCookieHeader('av_oauth_state'));
  }

  // Verified email is the vault username, same as Google, so a match opens the existing vault.
  const session = await createSessionCookie(email, env.SESSION_SECRET, {
    name: discordDisplayName(user),
    picture: discordAvatarUrl(user),
    provider: 'discord'
  });

  const next = readOAuthNext(parseCookies(request));
  const headers = new Headers({ location: next });
  headers.append('set-cookie', sessionCookieHeader(session));
  headers.append('set-cookie', clearCookieHeader('av_oauth_state'));
  headers.append('set-cookie', clearCookieHeader('av_oauth_next'));

  return new Response(null, {
    status: 302,
    headers
  });
}
