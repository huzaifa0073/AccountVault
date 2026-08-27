import { blogPosts } from './redesign/landing-content.js';
import { gameAccountHowTos, keywordPages } from './redesign/seo-pages.js';

const TODAY = '2026-08-27';

/**
 * Indexable public URLs. Vault, app, admin, redesign, and auth are excluded.
 * Used by sitemap generation and SEO regression checks.
 *
 * @typedef {{ path: string, lastmod: string, changefreq: string, priority: number }} CatalogEntry
 */

/** @type {CatalogEntry[]} */
export const publicCatalog = [
  { path: '/', lastmod: TODAY, changefreq: 'weekly', priority: 1.0 },
  { path: '/features', lastmod: TODAY, changefreq: 'monthly', priority: 0.9 },
  { path: '/how-it-works', lastmod: TODAY, changefreq: 'monthly', priority: 0.9 },
  { path: '/pricing', lastmod: TODAY, changefreq: 'monthly', priority: 0.9 },
  { path: '/security', lastmod: TODAY, changefreq: 'monthly', priority: 0.8 },
  { path: '/faq', lastmod: TODAY, changefreq: 'monthly', priority: 0.8 },
  { path: '/use-cases', lastmod: TODAY, changefreq: 'monthly', priority: 0.8 },
  { path: '/authenticator', lastmod: TODAY, changefreq: 'monthly', priority: 0.8 },
  { path: '/integrations', lastmod: TODAY, changefreq: 'yearly', priority: 0.5 },
  { path: '/about', lastmod: TODAY, changefreq: 'yearly', priority: 0.5 },
  { path: '/contact', lastmod: TODAY, changefreq: 'yearly', priority: 0.4 },
  { path: '/help', lastmod: TODAY, changefreq: 'monthly', priority: 0.6 },
  { path: '/resources', lastmod: TODAY, changefreq: 'weekly', priority: 0.8 },
  { path: '/guides', lastmod: TODAY, changefreq: 'weekly', priority: 0.8 },
  { path: '/glossary', lastmod: TODAY, changefreq: 'monthly', priority: 0.6 },
  { path: '/compare', lastmod: TODAY, changefreq: 'monthly', priority: 0.7 },
  { path: '/compare/loginscout-vs-1password', lastmod: TODAY, changefreq: 'monthly', priority: 0.6 },
  { path: '/compare/loginscout-vs-bitwarden', lastmod: TODAY, changefreq: 'monthly', priority: 0.6 },
  { path: '/editorial-policy', lastmod: TODAY, changefreq: 'yearly', priority: 0.3 },
  { path: '/privacy', lastmod: TODAY, changefreq: 'yearly', priority: 0.3 },
  { path: '/terms', lastmod: TODAY, changefreq: 'yearly', priority: 0.3 },
  { path: '/blog', lastmod: TODAY, changefreq: 'weekly', priority: 0.8 },
  ...Object.values(keywordPages).map((page) => ({
    path: page.path,
    lastmod: TODAY,
    changefreq: page.howTo ? 'monthly' : 'weekly',
    priority: page.howTo ? 0.8 : 0.9
  })),
  ...blogPosts.map((post) => ({
    path: `/blog/${post.slug}`,
    lastmod: post.updated || post.date,
    changefreq: 'monthly',
    priority: 0.7
  }))
];

const seen = new Set();
/** @type {CatalogEntry[]} */
export const uniquePublicCatalog = [];
for (const entry of publicCatalog) {
  if (seen.has(entry.path)) continue;
  seen.add(entry.path);
  uniquePublicCatalog.push(entry);
}

export const PRIVATE_PATH_PREFIXES = [
  '/login',
  '/signup',
  '/onboarding',
  '/admin',
  '/app',
  '/redesign',
  '/api'
];

/** @param {string} path */
export function isPrivatePath(path) {
  const pathname = String(path || '').split('?')[0];
  return PRIVATE_PATH_PREFIXES.some((prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`));
}

export const guideLinks = [
  ...gameAccountHowTos,
  { href: '/temporary-email', label: 'Temporary email for signups' },
  { href: '/burner-numbers', label: 'Burner numbers for SMS' },
  { href: '/account-generator', label: 'Account generator (signup kit)' },
  { href: '/authenticator', label: 'Authenticator codes in the vault' },
  { href: '/gaming-password-manager', label: 'Gaming password manager' }
];
