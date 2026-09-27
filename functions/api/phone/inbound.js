import { json } from '../../_shared/auth.js';
import { findLineByNumber, storeInboundMessage } from '../../_shared/phone-line.js';
import { notifyNewText } from '../../_shared/phone-notify.js';
import { formatUsNumber, getPhoneProvider, phoneProviderConfigured } from '../../_shared/phone-provider.js';

/**
 * Inbound text webhook. Point the Telnyx messaging profile's webhook URL at
 * https://loginscout.com/api/phone/inbound. Requests without a valid provider
 * signature are rejected; texts to numbers we don't hold are acknowledged and
 * dropped so the provider stops retrying.
 */
export async function onRequestPost({ request, env, waitUntil }) {
  if (!phoneProviderConfigured(env)) return json({ error: 'Not configured.' }, 503);

  const rawBody = await request.text();
  const provider = getPhoneProvider(env);
  if (!(await provider.verifyInbound(request, rawBody))) {
    return json({ error: 'Invalid signature.' }, 401);
  }

  let stored = 0;
  for (const message of provider.parseInbound(rawBody)) {
    for (const to of message.to) {
      const line = await findLineByNumber(env, to);
      if (!line) continue;
      if (!(await storeInboundMessage(env, line, message))) continue;
      stored += 1;
      const alert = notifyNewText(env, line, message, formatUsNumber(line.phone_number)).catch(() => null);
      if (typeof waitUntil === 'function') waitUntil(alert);
      else await alert;
    }
  }

  return json({ received: true, stored });
}
