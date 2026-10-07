import {
  identityMatchesAllowlist,
  json,
  normalizeUsername,
  parseAllowlist,
  readSession
} from './auth.js';
import { readAdminPasswordSession } from './admin-password.js';

export { identityMatchesAllowlist, parseAllowlist };

export function adminAllowlist(env) {
  return parseAllowlist(env?.ADMIN_EMAILS || env?.ADMIN_USERNAMES || '');
}

export function freePremiumAllowlist(env) {
  return parseAllowlist(env?.FREE_PREMIUM_ALLOWLIST || env?.COMPED_USERS || '');
}

export function isAdminIdentity(env, userId) {
  return identityMatchesAllowlist(adminAllowlist(env), userId);
}

export function isFreePremiumIdentity(env, userId) {
  return identityMatchesAllowlist(freePremiumAllowlist(env), userId);
}

/**
 * Admin access: a Google session whose email is on ADMIN_EMAILS, or an emergency
 * email + password login created by such an admin (marked `delegated: true`).
 * @returns {Promise<null | { email: string, name?: string, picture?: string | null, delegated?: boolean }>}
 */
export async function requireAdmin(request, env) {
  const session = await readSession(request, env);
  // Other providers can mint sessions for any address they verify; admin stays Google-only.
  if (session?.email && session.provider === 'google' && isAdminIdentity(env, session.email)) return session;
  return readAdminPasswordSession(request, env);
}

/** Only Google admins manage emergency logins, so a handed-off login can't mint more. */
export function canManageAdminLogins(admin) {
  return Boolean(admin?.email) && !admin.delegated;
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
