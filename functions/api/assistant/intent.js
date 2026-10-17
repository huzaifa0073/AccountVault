import { json } from '../../_shared/auth.js';
import { resolveBillingUser } from '../../_shared/billing.js';
import {
  clientIp,
  consumeAssistantRateLimit,
  enhanceIntentWithAi
} from '../../_shared/assistant.js';
import { applyAiIntentHint, intentRequestBody, parseAssistantIntent } from '../../../src/lib/redesign/account-assistant/intent.js';

const NO_STORE = { 'cache-control': 'no-store' };

function hasSecretFields(body) {
  if (!body || typeof body !== 'object') return false;
  return Object.prototype.hasOwnProperty.call(body, 'password') || Object.prototype.hasOwnProperty.call(body, 'vault');
}

export async function onRequestPost({ request, env }) {
  let body = {};
  try {
    body = await request.json();
  } catch {
    body = {};
  }

  if (hasSecretFields(body)) {
    return json({ error: 'Do not send passwords or vault contents to the assistant.', code: 'secret_rejected' }, 400, NO_STORE);
  }

  const user = await resolveBillingUser(request, env, body);
  if (!user?.userId) {
    return json({ error: 'Sign in to use Account Assistant.', code: 'auth_required' }, 401, NO_STORE);
  }

  const limited = await consumeAssistantRateLimit(env, {
    userId: user.userId,
    ip: clientIp(request)
  });
  if (!limited.ok) return limited.response;

  const payload = intentRequestBody(body.text, body.platform);
  const parsed = parseAssistantIntent(payload.text, { platform: payload.platform });
  if (parsed.refused || parsed.ok) {
    return json(
      {
        refused: parsed.refused,
        reason: parsed.reason,
        platform: parsed.platform,
        usedAi: false,
        fallback: parsed.ok ? 'deterministic' : parsed.refused ? 'refused' : ''
      },
      200,
      NO_STORE
    );
  }

  const ai = await enhanceIntentWithAi(env, payload);
  const next = applyAiIntentHint(parsed, ai.platform);
  return json(
    {
      refused: next.refused,
      reason: next.reason,
      platform: next.platform,
      usedAi: next.usedAi,
      fallback: ai.fallback || (next.ok ? '' : 'no_platform')
    },
    200,
    NO_STORE
  );
}
