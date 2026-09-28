import { json } from '../../_shared/auth.js';
import { configuredProviders } from '../../_shared/oauth.js';

/** Which sign-in buttons the auth screen should show. Google is always offered. */
export async function onRequestGet({ env }) {
  const providers = configuredProviders(env).filter((id) => id !== 'google');
  return json({ providers }, 200, { 'cache-control': 'public, max-age=300' });
}
