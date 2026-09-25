import { json } from '../../_shared/auth.js';
import { runPhoneMaintenance } from '../../_shared/phone-line.js';
import { getPhoneProvider, phoneProviderConfigured } from '../../_shared/phone-provider.js';

function safeEqual(left, right) {
  if (left.length !== right.length) return false;
  let result = 0;
  for (let index = 0; index < left.length; index += 1) result |= left.charCodeAt(index) ^ right.charCodeAt(index);
  return result === 0;
}

/**
 * Daily private-number upkeep, called by the loginscout-phone-maintenance
 * cron Worker with `authorization: Bearer <PHONE_MAINTENANCE_SECRET>`.
 */
export async function onRequestPost({ request, env }) {
  const secret = String(env.PHONE_MAINTENANCE_SECRET || '').trim();
  const header = String(request.headers.get('authorization') || '');
  const supplied = header.startsWith('Bearer ') ? header.slice(7).trim() : '';
  if (!secret || !supplied || !safeEqual(secret, supplied)) return json({ error: 'Unauthorized.' }, 401);
  if (!phoneProviderConfigured(env)) return json({ skipped: true, reason: 'not_configured' });

  const stats = await runPhoneMaintenance(env, getPhoneProvider(env));
  return json({ ok: true, stats });
}
