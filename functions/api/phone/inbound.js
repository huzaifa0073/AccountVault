import { json } from '../../_shared/auth.js';
import { isStartKeyword, isStopKeyword, toE164Nanp } from '../../_shared/phone-guards.js';
import { findLineByNumber, storeInboundMessage, updateMessageStatus } from '../../_shared/phone-line.js';
import { notifyNewText } from '../../_shared/phone-notify.js';
import { formatUsNumber, getPhoneProvider, phoneProviderConfigured } from '../../_shared/phone-provider.js';
import { clearOptOut, recordOptOut } from '../../_shared/phone-usage.js';

/**
 * Messaging webhook. Point the Telnyx messaging profile's webhook URL at
 * https://loginscout.com/api/phone/inbound. Handles inbound texts and
 * delivery receipts. Requests without a valid provider signature are
 * rejected; texts to numbers we don't hold are acknowledged and dropped so
 * the provider stops retrying.
 */
export async function onRequestPost({ request, env, waitUntil }) {
  if (!phoneProviderConfigured(env)) return json({ error: 'Not configured.' }, 503);

  const rawBody = await request.text();
  const provider = getPhoneProvider(env);
  if (!(await provider.verifyInbound(request, rawBody))) {
    return json({ error: 'Invalid signature.' }, 401);
  }

  let stored = 0;
  let updated = 0;
  for (const message of provider.parseInbound(rawBody)) {
    for (const to of message.to) {
      const line = await findLineByNumber(env, to);
      if (!line) continue;
      const from = toE164Nanp(message.from) || String(message.from || '').slice(0, 32);
      if (!(await storeInboundMessage(env, line, { ...message, from }))) continue;
      stored += 1;
      if (from && isStopKeyword(message.text)) await recordOptOut(env, line.id, from, 'stop');
      else if (from && isStartKeyword(message.text)) await clearOptOut(env, line.id, from);
      const alert = notifyNewText(env, line, message, formatUsNumber(line.phone_number)).catch(() => null);
      if (typeof waitUntil === 'function') waitUntil(alert);
      else await alert;
    }
  }

  if (typeof provider.parseStatus === 'function') {
    for (const status of provider.parseStatus(rawBody)) {
      if (await updateMessageStatus(env, status.id, status.status)) updated += 1;
    }
  }

  return json({ received: true, stored, updated });
}
