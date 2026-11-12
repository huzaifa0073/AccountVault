import { editorialGuideLinks, guidePages } from './redesign/guide-pages.js';
import { FREE_TOOLS_HUB, toolPages } from './free-tools/tool-pages.js';
import { blogPosts } from './redesign/blog-content.js';
import { gameAccountHowTos, keywordPages } from './redesign/seo-pages.js';
import { hubPages } from './redesign/hubs/index.js';

/** Fallback lastmod for evergreen marketing URLs. Bump when those pages change. */
const TODAY = '2026-10-05';

/**
 * Indexable public URLs. Vault, app, admin, redesign, and auth are excluded.
 * Used by sitemap generation and SEO regression checks.
 *
 * @typedef {{ path: string, lastmod: string, changefreq: string, priority: number }} CatalogEntry
 */

/** @param {...(string | undefined | null)} dates */
export function latestDate(...dates) {
  const values = dates.map((value) => String(value || '').trim()).filter((value) => /^\d{4}-\d{2}-\d{2}/.test(value));
  return values.sort().at(-1) || TODAY;
}

/** @param {{ date?: string, updated?: string }} post */
export function contentLastmod(post) {
  return latestDate(post.updated, post.date);
}

const blogLastmods = blogPosts.map((post) => contentLastmod(post));
const latestBlog = latestDate(...blogLastmods);
const guideLastmods = Object.values(guidePages).map((page) => contentLastmod(page));
const latestGuide = latestDate(TODAY, ...guideLastmods);
const hubLastmods = hubPages.map((page) => latestDate(page.reviewed, page.published));
const latestHub = latestDate(...hubLastmods);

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
  { path: '/guides', lastmod: latestDate(latestGuide, latestBlog, latestHub), changefreq: 'weekly', priority: 0.8 },
  { path: '/games', lastmod: latestHub, changefreq: 'weekly', priority: 0.8 },
  { path: '/glossary', lastmod: TODAY, changefreq: 'monthly', priority: 0.6 },
  { path: '/compare', lastmod: TODAY, changefreq: 'monthly', priority: 0.7 },
  { path: '/compare/loginscout-vs-1password', lastmod: TODAY, changefreq: 'monthly', priority: 0.6 },
  { path: '/compare/loginscout-vs-bitwarden', lastmod: TODAY, changefreq: 'monthly', priority: 0.6 },
  { path: '/compare/loginscout-vs-proton-pass', lastmod: TODAY, changefreq: 'monthly', priority: 0.6 },
  { path: '/compare/loginscout-vs-temp-mail', lastmod: TODAY, changefreq: 'monthly', priority: 0.6 },
  { path: '/compare/loginscout-vs-receive-sms', lastmod: TODAY, changefreq: 'monthly', priority: 0.6 },
  { path: '/compare/loginscout-vs-spreadsheet', lastmod: '2026-11-01', changefreq: 'monthly', priority: 0.6 },
  { path: '/editorial-policy', lastmod: TODAY, changefreq: 'yearly', priority: 0.3 },
  { path: '/privacy', lastmod: TODAY, changefreq: 'yearly', priority: 0.3 },
  { path: '/terms', lastmod: TODAY, changefreq: 'yearly', priority: 0.3 },
  { path: '/delete-account', lastmod: '2026-10-26', changefreq: 'yearly', priority: 0.3 },
  { path: '/blog', lastmod: latestBlog, changefreq: 'weekly', priority: 0.8 },
  { path: '/free-temp-mail', lastmod: '2026-09-25', changefreq: 'weekly', priority: 0.9 },
  { path: FREE_TOOLS_HUB.path, lastmod: FREE_TOOLS_HUB.lastmod, changefreq: 'weekly', priority: 0.8 },
  ...toolPages.map((tool) => ({ path: tool.path, lastmod: tool.lastmod, changefreq: 'monthly', priority: 0.8 })),
  ...Object.values(keywordPages).map((page) => ({
    path: page.path,
    lastmod: TODAY,
    changefreq: page.changefreq || (page.howTo ? 'monthly' : 'weekly'),
    priority: page.priority ?? (page.howTo ? 0.8 : 0.9)
  })),
  ...blogPosts.map((post) => ({
    path: `/blog/${post.slug}`,
    lastmod: contentLastmod(post),
    changefreq: 'monthly',
    priority: 0.7
  })),
  ...Object.values(guidePages).map((page) => ({
    path: page.path,
    lastmod: contentLastmod(page),
    changefreq: 'monthly',
    priority: 0.8
  })),
  // Game hubs, platform 2FA guides, and upcoming launches (src/lib/redesign/hubs).
  ...hubPages.map((page) => ({
    path: page.path,
    lastmod: latestDate(page.reviewed, page.published),
    changefreq: page.kind === 'upcoming-game' ? 'daily' : 'monthly',
    priority: page.kind === 'upcoming-game' ? 0.9 : 0.8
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
  '/connect',
  '/api'
];

/** @param {string} path */
export function isPrivatePath(path) {
  const pathname = String(path || '').split('?')[0];
  return PRIVATE_PATH_PREFIXES.some((prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`));
}

export const guideLinks = [
  ...editorialGuideLinks,
  ...gameAccountHowTos,
  { href: '/temporary-email', label: 'Permanent temp mail' },
  { href: '/burner-numbers', label: 'Burner numbers for SMS' },
  { href: '/account-generator', label: 'Account generator (signup kit)' },
  { href: '/authenticator', label: 'Authenticator codes in LoginScout' },
  { href: '/gaming-password-manager', label: 'Gaming password manager' }
];

/** Paths that must appear in the sitemap as nested resource URLs. */
export const nestedResourcePrefixes = ['/blog/', '/compare/', '/guides/', '/games/', '/how-to-'];
export const nestedResourceHubs = ['/guides', '/games', '/glossary', '/blog', '/compare', '/resources'];

/** @param {string} path */
export function isNestedResourcePath(path) {
  const pathname = String(path || '').split('?')[0];
  if (nestedResourceHubs.includes(pathname)) return true;
  return nestedResourcePrefixes.some((prefix) => pathname.startsWith(prefix));
}
