import assert from 'node:assert/strict';
import test from 'node:test';
import { uniquePublicCatalog } from '../src/lib/seo-catalog.js';
import { DEFAULT_INDEXNOW_KEY, isIndexNowUrl } from '../src/lib/indexnow.js';
import {
  FALLBACK_PUBLIC_PATHS,
  INDEXNOW_KEY,
  INDEXNOW_KEY_PATH,
  MINIMAL_SITEMAP_XML,
  SITEMAP_CACHE_CONTROL,
  buildSitemapXml,
  fallbackSitemapResponse,
  isCrawlerCriticalPath,
  isPrivateSitemapPath,
  isValidSitemapXml,
  normalizeCatalogEntries,
  sanitizeLastmod,
  sanitizePriority,
  sitemapResponse
} from '../src/lib/sitemap-xml.js';
import { crawlerCriticalFallback, serveSitemap } from '../functions/_shared/sitemap.js';
import { onRequest as middlewareOnRequest, marketingApexRedirect } from '../functions/_middleware.js';
import { onRequest as sitemapOnRequest } from '../functions/sitemap.xml.js';

const catalogByPath = new Map(uniquePublicCatalog.map((entry) => [entry.path, entry]));

function mockContext({ pathname = '/sitemap.xml', host = 'loginscout.com', next } = {}) {
  return {
    request: new Request(`https://${host}${pathname}`),
    async next() {
      if (typeof next === 'function') return next();
      throw new Error('next should not be called');
    }
  };
}

async function readResponse(response) {
  const body = await response.text();
  return {
    status: response.status,
    type: response.headers.get('content-type') || '',
    cache: response.headers.get('cache-control') || '',
    body
  };
}

test('fallback path list stays in sync with the public catalog', () => {
  for (const entry of uniquePublicCatalog) {
    assert.equal(isPrivateSitemapPath(entry.path), false, entry.path);
    assert.ok(
      FALLBACK_PUBLIC_PATHS.includes(entry.path),
      `FALLBACK_PUBLIC_PATHS missing ${entry.path} — crawlers would lose it if catalog enrichment fails`
    );
  }
  for (const path of FALLBACK_PUBLIC_PATHS) {
    assert.ok(catalogByPath.has(path), `fallback path ${path} is not in uniquePublicCatalog`);
    assert.equal(isPrivateSitemapPath(path), false, path);
  }
});

test('IndexNow key file path stays public and eligible', () => {
  assert.equal(INDEXNOW_KEY, DEFAULT_INDEXNOW_KEY);
  assert.equal(INDEXNOW_KEY_PATH, `/${DEFAULT_INDEXNOW_KEY}.txt`);
  assert.equal(isIndexNowUrl(`https://loginscout.com${INDEXNOW_KEY_PATH}`), true);
  assert.equal(isCrawlerCriticalPath(INDEXNOW_KEY_PATH), true);
  assert.equal(isCrawlerCriticalPath('/sitemap.xml'), true);
  assert.equal(isCrawlerCriticalPath('/login'), false);
});

test('buildSitemapXml uses catalog lastmod when enrichment succeeds', () => {
  const xml = buildSitemapXml(uniquePublicCatalog);
  assert.equal(isValidSitemapXml(xml), true);
  assert.match(xml, /<urlset\b/);
  assert.doesNotMatch(xml, /<html/i);
  for (const entry of uniquePublicCatalog) {
    assert.match(xml, new RegExp(`<loc>https://loginscout\\.com${entry.path === '/' ? '/' : entry.path}</loc>`));
    assert.match(xml, new RegExp(`<lastmod>${entry.lastmod}</lastmod>`));
  }
  assert.doesNotMatch(xml, /<loc>https:\/\/loginscout\.com\/login<\/loc>/);
  assert.doesNotMatch(xml, /<loc>https:\/\/loginscout\.com\/app/);
});

test('buildSitemapXml never throws on poison catalog rows', () => {
  const xml = buildSitemapXml([
    null,
    undefined,
    { path: '/login', lastmod: '2026-09-16', priority: 0.1 },
    { path: '/app/settings', lastmod: 'not-a-date', priority: Number.NaN },
    { path: '/pricing', lastmod: '2026-09-16T12:00:00Z', priority: undefined },
    {
      path: '/features',
      lastmod: 'nope',
      get priority() {
        throw new Error('fingerprint boom');
      }
    },
    { path: '/help' }
  ]);
  assert.equal(isValidSitemapXml(xml), true);
  assert.match(xml, /<loc>https:\/\/loginscout\.com\/pricing<\/loc>/);
  assert.match(xml, /<lastmod>2026-09-16<\/lastmod>/);
  assert.match(xml, /<loc>https:\/\/loginscout\.com\/help<\/loc>/);
  assert.match(xml, /<loc>https:\/\/loginscout\.com\/features<\/loc>/);
  assert.match(xml, /<priority>0.5<\/priority>/);
  assert.doesNotMatch(xml, /<loc>https:\/\/loginscout\.com\/login<\/loc>/);
  assert.doesNotMatch(xml, /<loc>https:\/\/loginscout\.com\/app/);
});

test('empty or throwing catalogs fall back to the static public list', () => {
  assert.equal(isValidSitemapXml(buildSitemapXml([])), true);
  assert.equal(isValidSitemapXml(buildSitemapXml(null)), true);
  const fallbackXml = buildSitemapXml([]);
  assert.ok(fallbackXml.includes('https://loginscout.com/pricing'));
  assert.ok(fallbackXml.includes('https://loginscout.com/guides/burner-sms-for-game-signups'));
  assert.equal(normalizeCatalogEntries(undefined).length, 0);
  assert.equal(sanitizeLastmod('totally-invalid'), '2026-09-21');
  assert.equal(sanitizePriority({}), '0.5');
  assert.equal(isValidSitemapXml(MINIMAL_SITEMAP_XML), true);
  assert.equal(isValidSitemapXml('<html>not a sitemap</html>'), false);
  assert.equal(isValidSitemapXml(''), false);
});

test('serveSitemap returns 200 XML when static asset next() throws', async () => {
  const response = await serveSitemap(
    mockContext({
      next: async () => {
        throw new Error('asset pipeline 500');
      }
    })
  );
  const result = await readResponse(response);
  assert.equal(result.status, 200);
  assert.match(result.type, /application\/xml/);
  assert.match(result.cache, /public/);
  assert.doesNotMatch(result.cache, /no-store/);
  assert.equal(isValidSitemapXml(result.body), true);
  assert.match(result.body, /<loc>https:\/\/loginscout\.com\/<\/loc>/);
});

test('serveSitemap ignores HTML SPA fallback and 5xx upstream', async () => {
  const html = await serveSitemap(
    mockContext({
      next: async () =>
        new Response('<!doctype html><html><body>SPA</body></html>', {
          status: 200,
          headers: { 'content-type': 'text/html; charset=utf-8' }
        })
    })
  );
  const htmlResult = await readResponse(html);
  assert.equal(htmlResult.status, 200);
  assert.equal(isValidSitemapXml(htmlResult.body), true);
  assert.doesNotMatch(htmlResult.body, /<html/i);

  const fail = await serveSitemap(
    mockContext({
      next: async () =>
        new Response('nope', {
          status: 500,
          headers: { 'content-type': 'text/plain' }
        })
    })
  );
  const failResult = await readResponse(fail);
  assert.equal(failResult.status, 200);
  assert.equal(isValidSitemapXml(failResult.body), true);
});

test('serveSitemap passes through a valid static urlset as 200', async () => {
  const staticXml = buildSitemapXml([{ path: '/pricing', lastmod: '2026-09-16', changefreq: 'monthly', priority: 0.9 }]);
  const response = await serveSitemap(
    mockContext({
      next: async () =>
        new Response(staticXml, {
          status: 200,
          headers: { 'content-type': 'application/xml' }
        })
    })
  );
  const result = await readResponse(response);
  assert.equal(result.status, 200);
  assert.match(result.body, /https:\/\/loginscout\.com\/pricing/);
  assert.match(result.body, /<lastmod>2026-09-16<\/lastmod>/);
  assert.equal(result.cache, SITEMAP_CACHE_CONTROL);
});

test('Pages sitemap route and middleware catch never 500', async () => {
  const route = await readResponse(
    await sitemapOnRequest(
      mockContext({
        next: async () => {
          throw new Error('function next failed');
        }
      })
    )
  );
  assert.equal(route.status, 200);
  assert.equal(isValidSitemapXml(route.body), true);

  const middleware = await readResponse(
    await middlewareOnRequest(
      mockContext({
        pathname: '/sitemap.xml',
        next: async () => {
          throw new Error('middleware next failed');
        }
      })
    )
  );
  assert.equal(middleware.status, 200);
  assert.equal(isValidSitemapXml(middleware.body), true);
  assert.match(middleware.cache, /public/);

  const www = await middlewareOnRequest(
    mockContext({
      host: 'www.loginscout.com',
      pathname: '/sitemap.xml',
      next: async () => {
        throw new Error('should redirect before next');
      }
    })
  );
  assert.equal(www.status, 301);
  assert.equal(www.headers.get('location'), 'https://loginscout.com/sitemap.xml');
});

test('crawler-critical fallbacks for robots and IndexNow stay 200', async () => {
  const robots = await readResponse(crawlerCriticalFallback('/robots.txt'));
  assert.equal(robots.status, 200);
  assert.match(robots.body, /Sitemap:\s*https:\/\/loginscout\.com\/sitemap\.xml/);
  assert.match(robots.cache, /public/);

  const key = await readResponse(crawlerCriticalFallback(INDEXNOW_KEY_PATH));
  assert.equal(key.status, 200);
  assert.equal(key.body.trim(), DEFAULT_INDEXNOW_KEY);

  const fallback = await readResponse(fallbackSitemapResponse());
  assert.equal(fallback.status, 200);
  assert.equal(isValidSitemapXml(fallback.body), true);

  const wrapped = await readResponse(sitemapResponse('<html>nope</html>'));
  assert.equal(wrapped.status, 200);
  assert.equal(isValidSitemapXml(wrapped.body), true);
});

test('middleware 301s www app/admin URLs to the apex homepage, but keeps signup query', async () => {
  const app = await middlewareOnRequest(
    mockContext({
      host: 'www.loginscout.com',
      pathname: '/app',
      next: async () => new Response('nope', { status: 500 })
    })
  );
  assert.equal(app.status, 301);
  assert.equal(app.headers.get('location'), 'https://loginscout.com/');

  const signup = marketingApexRedirect(
    new URL('https://www.loginscout.com/signup?utm_source=tiktok&plan=premium')
  );
  assert.equal(signup?.href, 'https://loginscout.com/signup?utm_source=tiktok&plan=premium');
  assert.equal(
    marketingApexRedirect(new URL('https://www.loginscout.com/login'))?.href,
    'https://loginscout.com/login'
  );
  assert.equal(
    marketingApexRedirect(new URL('https://www.loginscout.com/password-generator?utm=x'))?.href,
    'https://loginscout.com/password-generator?utm=x'
  );
  assert.equal(
    marketingApexRedirect(new URL('https://www.loginscout.com/guides/burner-sms-for-game-signups'))?.href,
    'https://loginscout.com/guides/burner-sms-for-game-signups'
  );
});

test('www and trailing-slash marketing URLs 301 to apex without a slash in one hop', () => {
  const wwwSlash = marketingApexRedirect(new URL('https://www.loginscout.com/blog/'));
  assert.equal(wwwSlash?.href, 'https://loginscout.com/blog');
  const apexSlash = marketingApexRedirect(new URL('https://loginscout.com/blog/'));
  assert.equal(apexSlash?.href, 'https://loginscout.com/blog');
  const wwwPlain = marketingApexRedirect(new URL('https://www.loginscout.com/blog'));
  assert.equal(wwwPlain?.href, 'https://loginscout.com/blog');
  const alreadyApex = marketingApexRedirect(new URL('https://loginscout.com/blog'));
  assert.equal(alreadyApex, null);
  const preview = marketingApexRedirect(new URL('https://preview.pages.dev/blog/'), { previewHost: true });
  assert.equal(preview?.href, 'https://preview.pages.dev/blog');
  // Real http traffic still upgrades; local dev (wrangler pages dev) must not loop.
  assert.equal(marketingApexRedirect(new URL('http://loginscout.com/blog'))?.href, 'https://loginscout.com/blog');
  assert.equal(marketingApexRedirect(new URL('http://127.0.0.1:8790/api/auth/session')), null);
  assert.equal(marketingApexRedirect(new URL('http://localhost:8788/blog/'))?.href, 'http://localhost:8788/blog');
});

test('marketing HTML gets a Link rel=canonical header on the apex URL', async () => {
  const response = await middlewareOnRequest(
    mockContext({
      pathname: '/blog',
      next: async () =>
        new Response('<html><head></head><body>blog</body></html>', {
          status: 200,
          headers: { 'content-type': 'text/html; charset=utf-8' }
        })
    })
  );
  assert.equal(response.status, 200);
  assert.equal(response.headers.get('link'), '<https://loginscout.com/blog>; rel="canonical"');
  assert.equal(response.headers.get('x-robots-tag'), null);
});

test('vault HTML stays noindex and does not get a marketing canonical Link header', async () => {
  const response = await middlewareOnRequest(
    mockContext({
      pathname: '/login',
      next: async () =>
        new Response('<html><head><meta name="robots" content="noindex, nofollow"></head></html>', {
          status: 200,
          headers: { 'content-type': 'text/html; charset=utf-8' }
        })
    })
  );
  assert.equal(response.status, 200);
  assert.equal(response.headers.get('x-robots-tag'), 'noindex, nofollow');
  assert.equal(response.headers.get('link'), null);
});
