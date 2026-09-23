import { base64UrlEncode } from '../../../_shared/auth.js';
import { discordCallbackUrl } from '../../../_shared/discord.js';
import { applyOAuthCookies, redirectToAuthScreen, safeNextPath } from '../../../_shared/oauth.js';

export async function onRequestGet({ request, env }) {
  if (!env.DISCORD_CLIENT_ID) {
    return redirectToAuthScreen(request, 'discord_config');
  }

  const redirectUri = discordCallbackUrl(request);
  const state = base64UrlEncode(crypto.getRandomValues(new Uint8Array(24)));
  const next = safeNextPath(new URL(request.url).searchParams.get('next'));
  const params = new URLSearchParams({
    client_id: env.DISCORD_CLIENT_ID,
    redirect_uri: redirectUri,
    response_type: 'code',
    scope: 'identify email',
    state
  });

  const headers = new Headers({
    location: `https://discord.com/api/oauth2/authorize?${params.toString()}`
  });
  applyOAuthCookies(headers, { state, next });

  return new Response(null, {
    status: 302,
    headers
  });
}
