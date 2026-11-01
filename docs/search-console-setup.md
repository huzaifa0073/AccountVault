# Google Search Console setup

Production domain: `https://loginscout.com` (apex). `www` 301s to apex.

This repo cannot see Search Console. There is **no query, impression, or coverage data** in git. Do not invent rankings.

## Coverage snapshot (domain property, last update ~2026-09-17)

Indexed 45 / Not indexed 12. Code can fix technical duplicates and discoverability; Google still has to recrawl.

| GSC reason | URL / cluster | What this pass changed | What remains |
| --- | --- | --- | --- |
| Duplicate without user-selected canonical | `https://www.loginscout.com/blog` | Apex `/blog` self-canonical is `https://loginscout.com/blog`. `canonicalUrl()` strips www/http/trailing slash. Middleware 301s `www` **and** `/blog/` to that URL in one hop (previously www `/blog/` kept the slash, then Cloudflare 308d). Marketing HTML also sends `Link: rel=canonical`. | Google must recrawl the www URL. After recrawl it should move to **Page with redirect**, not stay as a duplicate. |
| Discovered – currently not indexed | `https://loginscout.com/compare/loginscout-vs-temp-mail` | Already in sitemap. Strengthened homepage FAQ + footer + resources links. Unique title/description kept distinct from `/temporary-email`. | Wait for crawl. Request indexing once after deploy if the URL is still “Discovered.” |
| Crawled – currently not indexed | `https://loginscout.com/how-to-make-a-gta-6-account` | Deeper launch-day vault checklist, GTA 5 vs GTA 6 section, clearer H1/meta, HowTo/FAQ, internal links from home, organize guide, resources, account-storage. White-hat only; not a shop. | Recrawl. Quality pages can still sit in this bucket for days/weeks on a young domain. |
| Page with redirect | 8 URLs, mostly `www` / `http` → apex | Internal links and sitemap stay **https://loginscout.com** only. www→apex redirects remain. Trailing slashes collapse in the same 301. | Those 8 URLs should stay “Page with redirect.” Do not remove the 301s. |
| Excluded by noindex | `/login` (and other auth/vault) | **Unchanged.** `/login` `/signup` `/app` stay noindex. | Intentional. |

## Still needs a human (as of 2026-09-21)

These steps are dashboard-only. Code cannot complete them, and this repository still has **no Search Console query, impression, or coverage numbers**. Do not invent rankings.

1. Verify a **Domain** property for `loginscout.com` (DNS) or a URL-prefix property for `https://loginscout.com`.
2. Confirm ownership is green. Do **not** paste a fake `google-site-verification` meta tag into this repo.
3. Sitemaps → submit `https://loginscout.com/sitemap.xml` if it is not already listed as Success. `robots.txt` already points at it.
4. URL Inspection → request indexing **once** after a content deploy for new or substantially rewritten canonicals, currently including:
   - `https://loginscout.com/blog` (apex canonical for the www duplicate)
   - `/compare/loginscout-vs-temp-mail`
   - `/how-to-make-a-gta-6-account`
   - `/guides/organize-gaming-alt-accounts`
   - `/guides/temp-email-for-game-signups`
   - `/guides/burner-sms-for-game-signups`
5. Pages → check indexed vs not indexed. Vault URLs (`/app`, `/login`, `/signup`, `/onboarding`, `/admin`) should stay out. If `/login` or `/signup` appear, they should be **Excluded / noindex** (HTML robots + `X-Robots-Tag`), not indexed.
6. Ignore `*.pages.dev` preview URLs. Middleware sends `X-Robots-Tag: noindex` on preview hosts.

## After a content deploy

Request indexing only for URLs that are new or substantially rewritten. Then wait for Performance → Queries (often days to weeks). Empty Performance reports on a young property are normal — they are not a code bug.

## If `/sitemap.xml` returns 5xx

In-repo, `/sitemap.xml` is a static urlset generated at build (`scripts/generate-sitemap.mjs`) and fail-soft served by `functions/sitemap.xml.js` plus middleware. Catalog / lastmod errors must still return HTTP 200 XML. This repository still has **no Search Console coverage numbers**.

If production still 500s after deploy, that is usually a Cloudflare Worker isolate error (1101) in front of Pages. Infrastructure Bot — dashboard only, not in git:

1. Zone **loginscout.com** → Caching → Cache Rules → add a rule: hostname equals `loginscout.com` and URI Path equals `/sitemap.xml` (also `/robots.txt` and `/b19ceec9e553ed0b257ac6e5a0289c1a.txt`). Eligible for cache. Edge TTL 1 hour. Respect origin `stale-if-error`. Serve stale on origin error if the UI offers it.
2. Security → WAF / Bot Fight Mode: skip or allowlisted exception for `/sitemap.xml`, `/robots.txt`, and the IndexNow `.txt` so Googlebot/Bingbot are not challenged. Do not put a JS challenge on those paths.
3. Confirm there is no Transform Rule rewriting `/sitemap.xml` to HTML. Keep the existing www → apex 301 (middleware already does this; a zone Redirect Rule for `www` → `https://loginscout.com` is extra insurance).
4. After deploy: `curl -sS -D - -o /tmp/sitemap.xml -w '%{http_code}\n' https://loginscout.com/sitemap.xml` must be `200`, `content-type: application/xml`, body starts with `<urlset`, and `cf-cache-status` should eventually be `HIT`/`EXPIRED`/`REVALIDATED` rather than a 5xx. Repeat for `https://loginscout.com/b19ceec9e553ed0b257ac6e5a0289c1a.txt` (200, body equals the filename).

## What engineering already shipped

- Unique titles, descriptions, canonicals, and one H1 on public catalog URLs (build `seo-check`)
- Generated `sitemap.xml` from the catalog
- IndexNow delta ping on `npm run deploy` (creates/updates/**deletes** of public URLs only)

## Search Console access for the SEO tooling (2026-11-01)

The `gsc` MCP server on the owner's machine is signed in as hm.mansoor2@gmail.com, which has no access to the loginscout.com property, so the 2026-11-01 SEO pass had no query, click or position data. To fix: in Search Console for loginscout.com, Settings, Users and permissions, add hm.mansoor2@gmail.com (Full or Restricted is enough to read data), or reconnect the MCP with the Google account that owns the property. After that, `seo_audit` with `striking_distance` / `quick_wins` lists the pages ranking 5-20 to improve first.
