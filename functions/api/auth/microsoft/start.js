import {
  MICROSOFT_AUTHORITY,
  callbackUrl,
  failFlow,
  isProviderConfigured,
  randomToken,
  startFlow
} from '../../../_shared/oauth.js';

export async function onRequestGet({ request, env }) {
  if (!isProviderConfigured(env, 'microsoft')) return failFlow(request, 'microsoft_config');

  const state = randomToken();
  const params = new URLSearchParams({
    client_id: env.MICROSOFT_CLIENT_ID,
    redirect_uri: callbackUrl(request, 'microsoft'),
    response_type: 'code',
    response_mode: 'query',
    scope: 'openid email profile',
    state,
    prompt: 'select_account'
  });

  return startFlow(request, `${MICROSOFT_AUTHORITY}/authorize?${params}`, { state });
}
