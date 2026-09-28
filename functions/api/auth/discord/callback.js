import {
  callbackUrl,
  failFlow,
  finishFlow,
  isProviderConfigured,
  readFlowCookies,
  sameToken
} from '../../../_shared/oauth.js';

export async function onRequestGet({ request, env }) {
  if (!isProviderConfigured(env, 'discord')) return failFlow(request, 'discord_config');

  const url = new URL(request.url);
  const error = url.searchParams.get('error');
  if (error) return failFlow(request, error === 'access_denied' ? 'discord_cancelled' : 'discord_request');

  const code = url.searchParams.get('code');
  const cookies = readFlowCookies(request);
  if (!code || !sameToken(url.searchParams.get('state'), cookies.state)) return failFlow(request, 'discord_request');

  const tokenResponse = await fetch('https://discord.com/api/oauth2/token', {
    method: 'POST',
    headers: { 'content-type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      client_id: env.DISCORD_CLIENT_ID,
      client_secret: env.DISCORD_CLIENT_SECRET,
      grant_type: 'authorization_code',
      code,
      redirect_uri: callbackUrl(request, 'discord')
    })
  });
  const tokenData = await tokenResponse.json().catch(() => ({}));
  if (!tokenResponse.ok || !tokenData.access_token) return failFlow(request, 'discord_exchange');

  const userResponse = await fetch('https://discord.com/api/users/@me', {
    headers: { authorization: `Bearer ${tokenData.access_token}` }
  });
  const user = await userResponse.json().catch(() => ({}));
  // Discord only vouches for an address once the user has verified it.
  if (!userResponse.ok || !user.email || user.verified !== true) return failFlow(request, 'discord_identity');

  const picture = user.avatar ? `https://cdn.discordapp.com/avatars/${user.id}/${user.avatar}.png?size=128` : '';
  return finishFlow(
    request,
    env,
    { email: user.email, name: user.global_name || user.username, picture, provider: 'discord' },
    { next: cookies.next }
  );
}
