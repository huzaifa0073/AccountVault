import { callbackUrl, failFlow, isProviderConfigured, randomToken, startFlow } from '../../../_shared/oauth.js';

export async function onRequestGet({ request, env }) {
  if (!isProviderConfigured(env, 'discord')) return failFlow(request, 'discord_config');

  const state = randomToken();
  const params = new URLSearchParams({
    client_id: env.DISCORD_CLIENT_ID,
    redirect_uri: callbackUrl(request, 'discord'),
    response_type: 'code',
    scope: 'identify email',
    state
  });

  return startFlow(request, `https://discord.com/oauth2/authorize?${params}`, { state });
}
