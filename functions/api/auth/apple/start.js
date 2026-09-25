import { callbackUrl, failFlow, isProviderConfigured, randomToken, startFlow } from '../../../_shared/oauth.js';

export async function onRequestGet({ request, env }) {
  if (!isProviderConfigured(env, 'apple')) return failFlow(request, 'apple_config');

  const state = randomToken();
  const nonce = randomToken();
  const params = new URLSearchParams({
    client_id: env.APPLE_CLIENT_ID,
    redirect_uri: callbackUrl(request, 'apple'),
    response_type: 'code',
    // Asking for name/email requires form_post, so the callback arrives as a cross-site POST.
    response_mode: 'form_post',
    scope: 'name email',
    state,
    nonce
  });

  return startFlow(request, `https://appleid.apple.com/auth/authorize?${params}`, {
    state,
    nonce,
    crossSitePost: true
  });
}
