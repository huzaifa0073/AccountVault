import { json } from '../../_shared/auth.js';
import { privateNumberNavEnabled } from '../../_shared/phone-provider.js';

/** Public feature flag: the sidebar hides "My number" until this says enabled. */
export function onRequestGet({ env }) {
  return json({ enabled: privateNumberNavEnabled(env) }, 200, { 'cache-control': 'no-store' });
}
