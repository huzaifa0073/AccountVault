/**
 * Sitemap XML builder used at build time and by the Pages Function.
 * Keep this module Workers-safe: no Node APIs, no seo-catalog / IndexNow imports.
 * Canonical host helpers come from seo.js (also Workers-safe).
 * Catalog lastmod enrichment stays in seo-catalog.js; this file must still
 * produce a valid urlset if that enrichment throws or returns junk.
 */

import { SITE_URL, canonicalUrl } from './seo.js';
import { contentPostSources } from '../content/blog/index.js';

export { SITE_URL };
export const SITEMAP_PATH = '/sitemap.xml';
export const ROBOTS_PATH = '/robots.txt';
export const INDEXNOW_KEY = 'b19ceec9e553ed0b257ac6e5a0289c1a';
export const INDEXNOW_KEY_PATH = `/${INDEXNOW_KEY}.txt`;
export const SITEMAP_CONTENT_TYPE = 'application/xml; charset=utf-8';
/** Crawler-friendly: public, short browser TTL, longer CDN TTL, stale on origin errors. */
export const SITEMAP_CACHE_CONTROL =
  'public, max-age=3600, s-maxage=3600, stale-while-revalidate=86400, stale-if-error=86400';
export const CRAWLER_TEXT_CACHE_CONTROL = 'public, max-age=3600, s-maxage=14400, stale-if-error=86400';
export const FALLBACK_LASTMOD = '2026-09-21';

/**
 * Last-resort public path list when the catalog cannot be loaded or a runtime
 * fetch of static/sitemap.xml fails. Keep in sync with uniquePublicCatalog
 * (enforced by tests/sitemap-route.test.mjs).
 */
export const FALLBACK_PUBLIC_PATHS = [
  '/',
  '/features',
  '/how-it-works',
  '/pricing',
  '/security',
  '/faq',
  '/use-cases',
  '/authenticator',
  '/integrations',
  '/about',
  '/contact',
  '/help',
  '/resources',
  '/guides',
  '/glossary',
  '/compare',
  '/compare/loginscout-vs-1password',
  '/compare/loginscout-vs-bitwarden',
  '/compare/loginscout-vs-proton-pass',
  '/compare/loginscout-vs-temp-mail',
  '/compare/loginscout-vs-receive-sms',
  '/editorial-policy',
  '/privacy',
  '/terms',
  '/delete-account',
  '/blog',
  '/temporary-email',
  '/free-temp-mail',
  '/free-tools',
  '/password-generator',
  '/password-strength-checker',
  '/2fa-code-generator',
  '/username-generator',
  '/roblox-username-generator',
  '/fortnite-name-generator',
  '/gamertag-generator',
  '/discord-username-generator',
  '/minecraft-username-generator',
  '/burner-numbers',
  '/account-generator',
  '/what-is-loginscout',
  '/account-storage',
  '/gaming-password-manager',
  '/how-to-make-a-fortnite-account',
  '/how-to-make-a-gta-5-account',
  '/how-to-make-an-ark-survival-evolved-account',
  '/how-to-make-a-gta-6-account',
  '/how-to-make-a-minecraft-account',
  '/how-to-make-a-roblox-account',
  '/how-to-make-a-valorant-account',
  '/how-to-make-a-battlefield-6-account',
  '/how-to-make-a-call-of-duty-account',
  '/how-to-make-an-apex-legends-account',
  '/how-to-make-a-league-of-legends-account',
  '/how-to-make-a-counter-strike-2-account',
  '/how-to-make-a-marvel-rivals-account',
  '/how-to-make-a-rocket-league-account',
  '/how-to-recover-a-hacked-steam-account',
  '/how-to-recover-a-hacked-epic-games-account',
  '/how-to-recover-a-hacked-roblox-account',
  '/how-to-recover-a-hacked-riot-account',
  '/how-to-recover-a-hacked-xbox-account',
  '/how-to-recover-a-hacked-playstation-account',
  '/how-to-recover-a-hacked-activision-account',
  '/how-to-recover-a-hacked-ea-account',
  '/how-to-recover-a-hacked-battle-net-account',
  '/how-to-recover-a-hacked-nintendo-account',
  '/lost-steam-guard-authenticator',
  '/can-you-get-gta-6-for-free',
  '/fortnite-new-season-account-checklist',
  '/how-to-make-a-genshin-impact-account',
  '/how-to-make-an-ea-sports-fc-account',
  '/how-to-make-an-overwatch-2-account',
  '/how-to-recover-a-hacked-minecraft-account',
  '/how-to-recover-a-hacked-discord-account',
  '/gaming-gift-card-scams',
  '/ai-scams-targeting-gamers',
  '/blog/organize-gaming-logins',
  '/blog/temp-mail-for-signups',
  '/blog/local-encryption-basics',
  '/blog/mfa-import-checklist',
  // Data-driven posts (src/content/blog) join automatically, so the daily blog never misses the fallback.
  ...contentPostSources.map((post) => `/blog/${post.slug}`),
  '/guides/organize-gaming-alt-accounts',
  '/guides/temp-email-for-game-signups',
  '/guides/burner-sms-for-game-signups',
  '/guides/connect-ai-apps',
  '/compare/loginscout-vs-spreadsheet',
  // Game hubs, platform 2FA guides and launch pages (src/lib/redesign/hubs). Paths only:
  // importing the hub registry here would pull every page's copy into the Worker bundle.
  '/games',
  '/games/upcoming/gta-6',
  '/games/fortnite',
  '/games/roblox',
  '/games/minecraft',
  '/games/gta-5',
  '/games/valorant',
  '/games/league-of-legends',
  '/games/counter-strike-2',
  '/games/call-of-duty',
  '/games/apex-legends',
  '/games/ea-sports-fc',
  '/games/overwatch-2',
  '/games/genshin-impact',
  '/guides/enable-fortnite-2fa',
  '/guides/enable-steam-guard',
  '/guides/steam-guard-backup-codes',
  '/guides/enable-xbox-2fa',
  '/guides/enable-psn-2fa',
  '/guides/enable-riot-2fa',
  '/guides/set-up-battle-net-authenticator',
  '/guides/enable-discord-2fa',
  '/guides/back-up-2fa-codes'
];

const PRIVATE_PREFIXES = ['/login', '/signup', '/onboarding', '/admin', '/app', '/redesign', '/connect', '/api'];

export const MINIMAL_SITEMAP_XML = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <url>
    <loc>${SITE_URL}/</loc>
    <changefreq>weekly</changefreq>
    <priority>1.0</priority>
    <lastmod>${FALLBACK_LASTMOD}</lastmod>
  </url>
</urlset>
`;

export const FALLBACK_ROBOTS_TXT = `User-agent: *
Allow: /
Disallow: /app
Disallow: /app/
Disallow: /admin
Disallow: /admin/
Disallow: /onboarding
Disallow: /onboarding/
Disallow: /redesign
Disallow: /redesign/
Disallow: /api/

Sitemap: ${SITE_URL}/sitemap.xml
`;

/** @param {string} pathname */
export function isPrivateSitemapPath(pathname) {
  const path = String(pathname || '').split('?')[0];
  return PRIVATE_PREFIXES.some((prefix) => path === prefix || path.startsWith(`${prefix}/`));
}

/** @param {string} pathname */
export function isCrawlerCriticalPath(pathname) {
  const path = String(pathname || '').split('?')[0];
  return path === SITEMAP_PATH || path === ROBOTS_PATH || path === INDEXNOW_KEY_PATH;
}

/** @param {string} path */
export function sitemapLoc(path) {
  return canonicalUrl(path).replace(/&/g, '&amp;');
}

/** @param {unknown} value */
export function sanitizeLastmod(value) {
  const text = String(value || '').trim();
  const match = text.match(/^(\d{4}-\d{2}-\d{2})/);
  return match ? match[1] : FALLBACK_LASTMOD;
}

/** @param {unknown} value */
export function sanitizePriority(value) {
  const num = typeof value === 'number' ? value : Number(value);
  if (!Number.isFinite(num)) return '0.5';
  return Math.min(1, Math.max(0, num)).toFixed(1);
}

/** @param {unknown} value */
export function sanitizeChangefreq(value) {
  const freq = String(value || '').trim().toLowerCase();
  if (['always', 'hourly', 'daily', 'weekly', 'monthly', 'yearly', 'never'].includes(freq)) return freq;
  return 'weekly';
}

/**
 * @param {unknown} entries
 * @returns {{ path: string, lastmod: string, changefreq: string, priority: string }[]}
 */
export function normalizeCatalogEntries(entries) {
  const list = Array.isArray(entries) ? entries : [];
  const seen = new Set();
  const out = [];
  for (const entry of list) {
    try {
      const path = String(entry?.path || '').split('?')[0].trim() || '';
      if (!path.startsWith('/')) continue;
      if (isPrivateSitemapPath(path)) continue;
      if (seen.has(path)) continue;
      seen.add(path);
      let lastmod = FALLBACK_LASTMOD;
      let changefreq = 'weekly';
      let priority = '0.5';
      try {
        lastmod = sanitizeLastmod(entry?.lastmod);
      } catch {
        /* keep fallback lastmod */
      }
      try {
        changefreq = sanitizeChangefreq(entry?.changefreq);
      } catch {
        /* keep weekly */
      }
      try {
        priority = sanitizePriority(entry?.priority);
      } catch {
        /* keep 0.5 */
      }
      out.push({ path, lastmod, changefreq, priority });
    } catch {
      // Skip poison catalog rows instead of failing the whole sitemap.
    }
  }
  return out;
}

function fallbackEntries() {
  return FALLBACK_PUBLIC_PATHS.filter((path) => !isPrivateSitemapPath(path)).map((path) => ({
    path,
    lastmod: FALLBACK_LASTMOD,
    changefreq: 'weekly',
    priority: path === '/' ? '1.0' : '0.5'
  }));
}

function urlBlock(entry) {
  return `  <url>
    <loc>${sitemapLoc(entry.path)}</loc>
    <changefreq>${entry.changefreq}</changefreq>
    <priority>${entry.priority}</priority>
    <lastmod>${entry.lastmod}</lastmod>
  </url>`;
}

/**
 * Always returns a parseable urlset. Empty / invalid catalogs fall back to the
 * static public path list; if that throws too, a single homepage URL remains.
 * @param {unknown} [entries]
 */
export function buildSitemapXml(entries) {
  try {
    const normalized = normalizeCatalogEntries(entries);
    const rows = (normalized.length ? normalized : fallbackEntries()).map(urlBlock);
    if (!rows.length) return MINIMAL_SITEMAP_XML;
    return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${rows.join('\n')}
</urlset>
`;
  } catch {
    return MINIMAL_SITEMAP_XML;
  }
}

/** @param {string} body */
export function isValidSitemapXml(body) {
  const text = String(body || '');
  if (!text.trim()) return false;
  if (/<html[\s>]/i.test(text)) return false;
  if (!/<urlset\b/i.test(text) || !/<url\b/i.test(text) || !/<loc\s*>/i.test(text)) return false;
  return true;
}

/**
 * @param {string} xml
 * @param {HeadersInit} [extraHeaders]
 */
export function sitemapResponse(xml, extraHeaders = {}) {
  const body = isValidSitemapXml(xml) ? xml : MINIMAL_SITEMAP_XML;
  return new Response(body, {
    status: 200,
    headers: {
      'content-type': SITEMAP_CONTENT_TYPE,
      'cache-control': SITEMAP_CACHE_CONTROL,
      'x-content-type-options': 'nosniff',
      ...extraHeaders
    }
  });
}

export function fallbackSitemapResponse() {
  return sitemapResponse(buildSitemapXml());
}
