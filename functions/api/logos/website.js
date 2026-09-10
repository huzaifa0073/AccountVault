import { json } from '../../_shared/auth.js';
import { resolveBillingUser } from '../../_shared/billing.js';
import { discoverWebsiteLogo, websiteOriginFromUrl } from '../../_shared/website-logo.js';

const originCache = new Map();
const CACHE_TTL_MS = 10 * 60 * 1000;

function cached(origin) {
  const hit = originCache.get(origin);
  if (!hit) return null;
  if (Date.now() - hit.at > CACHE_TTL_MS) {
    originCache.delete(origin);
    return null;
  }
  return hit.value;
}

export async function onRequestPost({ request, env }) {
  let body = {};
  try {
    body = await request.json();
  } catch {
    body = {};
  }

  const user = await resolveBillingUser(request, env, body);
  if (!user?.userId) {
    return json({ error: 'Sign in to look up a website logo.' }, 401);
  }

  const parsed = websiteOriginFromUrl(body.url || body.websiteUrl || '');
  if (!parsed.ok && parsed.code === 'blocked_host') {
    return json({ error: parsed.error, code: parsed.code }, 403);
  }
  if (!parsed.ok) {
    return json({ error: parsed.error, code: parsed.code || 'invalid_url' }, 400);
  }

  const hit = cached(parsed.origin);
  if (hit) {
    return json({
      ok: true,
      origin: hit.origin,
      host: hit.host,
      logoUrl: hit.logoUrl || '',
      source: hit.source || '',
      cached: true
    });
  }

  const result = await discoverWebsiteLogo(parsed.href);
  if (!result.ok && result.code === 'blocked_host') {
    return json({ error: result.error, code: result.code }, 403);
  }
  if (!result.ok && result.code === 'invalid_url') {
    return json({ error: result.error, code: result.code }, 400);
  }
  if (!result.ok) {
    return json(
      { error: result.error || 'Could not find a website logo.', code: result.code || 'fetch_failed' },
      422
    );
  }

  originCache.set(result.origin, { at: Date.now(), value: result });
  return json({
    ok: true,
    origin: result.origin,
    host: result.host,
    logoUrl: result.logoUrl || '',
    source: result.source || ''
  });
}
