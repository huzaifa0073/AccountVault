# Google Search Console setup

Production domain: `https://loginscout.com` (apex). `www` 301s to apex.

This repo cannot see Search Console. There is **no query, impression, or coverage data** in git. Do not invent rankings.

## Still needs a human (as of 2026-09-15, SEO pass 4)

These steps are dashboard-only. Code cannot complete them, and this repository still has **no Search Console query, impression, or coverage numbers**. Do not invent rankings.

1. Verify a **Domain** property for `loginscout.com` (DNS) or a URL-prefix property for `https://loginscout.com`.
2. Confirm ownership is green. Do **not** paste a fake `google-site-verification` meta tag into this repo.
3. Sitemaps → submit `https://loginscout.com/sitemap.xml` if it is not already listed as Success. `robots.txt` already points at it.
4. URL Inspection → request indexing **once** after a content deploy for new or substantially rewritten canonicals, currently including:
   - `/guides/organize-gaming-alt-accounts`
   - `/guides/temp-email-for-game-signups`
   - `/guides/burner-sms-for-game-signups`
   - `/about` (duplicate location heading removed in pass 4)
   - rewritten compare URLs if they were thin before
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
