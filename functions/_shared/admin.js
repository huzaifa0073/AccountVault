import { json, normalizeUsername, readSession } from './auth.js';

/** Parse comma-separated allowlists (emails or usernames). */
export function parseAllowlist(value) {
  return new Set(
    String(value || '')
      .split(',')
      .map((entry) => normalizeUsername(entry))
      .filter(Boolean)
  );
}

export function adminAllowlist(env) {
  return parseAllowlist(env?.ADMIN_EMAILS || env?.ADMIN_USERNAMES || '');
}

export function freePremiumAllowlist(env) {
  return parseAllowlist(env?.FREE_PREMIUM_ALLOWLIST || env?.COMPED_USERS || '');
}

export function identityMatchesAllowlist(allowlist, userId) {
  const id = normalizeUsername(userId);
  if (!id || !allowlist?.size) return false;
  if (allowlist.has(id)) return true;
  const local = id.includes('@') ? id.split('@')[0] : '';
  return Boolean(local && allowlist.has(local));
}

export function isAdminIdentity(env, userId) {
  return identityMatchesAllowlist(adminAllowlist(env), userId);
}

export function isFreePremiumIdentity(env, userId) {
  return identityMatchesAllowlist(freePremiumAllowlist(env), userId);
}

/**
 * Admin access requires a Google session whose email is on ADMIN_EMAILS.
 * @returns {Promise<null | { email: string, name?: string, picture?: string }>}
 */
export async function requireAdmin(request, env) {
  const session = await readSession(request, env);
  if (!session?.email) return null;
  // Other providers can mint sessions for any address they verify; admin stays Google-only.
  if (session.provider !== 'google') return null;
  if (!isAdminIdentity(env, session.email)) return null;
  return session;
}

export function adminUnauthorized(authenticated = false) {
  return json(
    {
      error: authenticated
        ? 'This Google account is not on the admin allowlist.'
        : 'Sign in with Google to open the admin dashboard.',
      code: authenticated ? 'admin_forbidden' : 'admin_auth_required'
    },
    authenticated ? 403 : 401
  );
}

export function complimentarySubscriptionId(userId) {
  const id = normalizeUsername(userId).replace(/[^a-z0-9._@+-]/g, '').slice(0, 80);
  return `comp:${id || 'user'}`;
}

export function isComplimentarySubscriptionId(value) {
  return String(value || '').startsWith('comp:');
}
