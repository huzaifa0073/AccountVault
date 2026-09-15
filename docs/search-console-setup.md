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

## What engineering already shipped

- Unique titles, descriptions, canonicals, and one H1 on public catalog URLs (build `seo-check`)
- Generated `sitemap.xml` from the catalog
- IndexNow delta ping on `npm run deploy` (creates/updates/**deletes** of public URLs only)
