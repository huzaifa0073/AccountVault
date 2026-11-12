import { base64UrlEncode } from '../../../_shared/auth.js';
import { googleCallbackUrl, redirectToAuthScreen } from '../../../_shared/google.js';

function safeNextPath(value) {
  const next = String(value || '').trim();
  if (!next.startsWith('/') || next.startsWith('//') || next.includes('\\')) return '';
  // Browsers drop tabs and newlines in URLs, so '/<tab>/evil.example' would become '//evil.example'.
  if (/[\u0000-\x20\u007f]/.test(next)) return '';
  return next.slice(0, 200);
}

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
  headers.append(
    'set-cookie',
    `av_oauth_state=${encodeURIComponent(state)}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=600`
  );
  if (next) {
    headers.append(
      'set-cookie',
      `av_oauth_next=${encodeURIComponent(next)}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=600`
    );
  }

  return new Response(null, {
    status: 302,
    headers
  });
}
