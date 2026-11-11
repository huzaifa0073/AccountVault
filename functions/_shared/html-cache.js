/**
 * HTML Cache-Control for Cloudflare Pages.
 * Vault/app documents stay uncacheable so hashed chunks cannot stick after a
 * deploy. Public marketing HTML may be cached briefly for crawlers and CDN.
 */

const VAULT_PREFIXES = ['/login', '/signup', '/onboarding', '/admin', '/app', '/redesign', '/connect'];

export const VAULT_HTML_CACHE = 'no-store, no-cache, must-revalidate';
// Browsers must re-check public HTML on every visit (max-age=0, must-revalidate).
// A stale page after a deploy points at hashed JS/CSS that no longer exists,
// which broke the site until people cleared their cache. CDNs/crawlers may
// still keep it briefly (s-maxage).
export const MARKETING_HTML_CACHE = 'public, max-age=0, must-revalidate, s-maxage=300';
export const VAULT_ROBOTS_TAG = 'noindex, nofollow';

/** @param {string} pathname */
export function isVaultPath(pathname) {
  const path = String(pathname || '').split('?')[0];
  return VAULT_PREFIXES.some((prefix) => path === prefix || path.startsWith(`${prefix}/`));
}

/**
 * www → apex still collapses these app shells to `/` so Google is not sent
 * onto a noindex vault URL. Signup, login, onboarding, and public marketing
 * pages keep their path and query (ads land on `/signup?plan=premium`).
 * @param {string} pathname
 */
export function isCollapsedWwwPath(pathname) {
  const path = String(pathname || '').split('?')[0];
  return (
    path === '/app' ||
    path.startsWith('/app/') ||
    path === '/admin' ||
    path.startsWith('/admin/')
  );
}

/**
 * X-Robots-Tag for HTML. Preview hosts stay noindex everywhere; production
 * vault/auth shells stay noindex even when `_headers` is stripped by the HTML
 * middleware rewrite.
 *
 * @param {string} pathname
 * @param {{ previewHost?: boolean }} [opts]
 */
export function htmlRobotsTag(pathname, opts = {}) {
  if (opts.previewHost || isVaultPath(pathname)) return VAULT_ROBOTS_TAG;
  return null;
}

/** @param {string} pathname */
export function htmlCacheControl(pathname) {
  return isVaultPath(pathname) ? VAULT_HTML_CACHE : MARKETING_HTML_CACHE;
}
