import { json } from '../../_shared/auth.js';
import { adminCookieHeader, createAdminCookie, verifyAdminPassword } from '../../_shared/admin-password.js';

const DEV_ORIGINS = ['127.0.0.1:5173', 'localhost:5173', '127.0.0.1:4173', 'localhost:4173'];

/** Only accept sign-ins posted by LoginScout's own pages (browsers always send Origin on POST). */
function sameOrigin(request) {
  const origin = request.headers.get('origin');
  if (!origin) return false;
  try {
    const own = new URL(request.url);
    const from = new URL(origin);
    if (from.protocol === own.protocol && from.host.replace(/^www\./, '') === own.host.replace(/^www\./, '')) return true;
    // Vite proxies /api to wrangler during local development only.
    return ['localhost', '127.0.0.1'].includes(own.hostname) && DEV_ORIGINS.includes(from.host);
  } catch {
    return false;
  }
}

/** Emergency admin sign-in with an email + password. */
export async function onRequestPost({ request, env }) {
  if (!env.DB || !env.SESSION_SECRET) {
    return json({ error: 'Admin sign-in is not configured.', code: 'not_configured' }, 503);
  }
  if (!sameOrigin(request)) return json({ error: 'Invalid sign-in request.' }, 403);

  let body;
  try {
    body = await request.json();
  } catch {
    body = null;
  }
  if (!body || typeof body !== 'object') return json({ error: 'Enter your email and password.' }, 400);
  const email = typeof body.email === 'string' ? body.email.slice(0, 200) : '';
  const password = typeof body.password === 'string' ? body.password.slice(0, 200) : '';
  if (!email.trim() || !password.trim()) return json({ error: 'Enter your email and password.' }, 400);

  let result;
  try {
    result = await verifyAdminPassword(env, request, { email, password });
  } catch {
    return json({ error: 'Admin sign-in is temporarily unavailable. Try again in a minute.', code: 'unavailable' }, 503);
  }
  if (!result.ok) {
    if (result.locked) {
      const minutes = Math.max(1, Math.ceil(result.retryAfterSeconds / 60));
      return json(
        {
          error: `Too many wrong attempts. Try again in ${minutes} minute${minutes === 1 ? '' : 's'}.`,
          code: 'locked',
          retryAfter: result.retryAfterSeconds
        },
        429,
        { 'retry-after': String(result.retryAfterSeconds) }
      );
    }
    return json({ error: 'Wrong email or password, or the login has expired.', code: 'invalid' }, 401);
  }

  const cookie = await createAdminCookie(env, result.row);
  return json(
    { ok: true, email: result.row.email, name: result.row.label || null },
    200,
    { 'set-cookie': adminCookieHeader(cookie.value), 'cache-control': 'no-store' }
  );
}
