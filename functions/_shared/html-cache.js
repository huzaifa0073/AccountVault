/**
 * HTML Cache-Control for Cloudflare Pages.
 * Vault/app documents stay uncacheable so hashed chunks cannot stick after a
 * deploy. Public marketing HTML may be cached briefly for crawlers and CDN.
 */

const VAULT_PREFIXES = ['/login', '/signup', '/onboarding', '/admin', '/app', '/redesign'];

export const VAULT_HTML_CACHE = 'no-store, no-cache, must-revalidate';
export const MARKETING_HTML_CACHE =
  'public, max-age=120, s-maxage=300, stale-while-revalidate=86400';

/** @param {string} pathname */
export function isVaultPath(pathname) {
  const path = String(pathname || '').split('?')[0];
  return VAULT_PREFIXES.some((prefix) => path === prefix || path.startsWith(`${prefix}/`));
}

/** @param {string} pathname */
export function htmlCacheControl(pathname) {
  return isVaultPath(pathname) ? VAULT_HTML_CACHE : MARKETING_HTML_CACHE;
}
