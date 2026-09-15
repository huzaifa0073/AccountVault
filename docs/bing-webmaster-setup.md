# Bing Webmaster Tools (also DuckDuckGo’s web index)

DuckDuckGo does not take site submissions. Bing’s index is the control panel.

This repo cannot see Bing Webmaster reports. There is **no keyword or crawl-error data** in git. Do not invent it.

## Still needs a human (as of 2026-09-15, SEO pass 4)

1. Open [Bing Webmaster Tools](https://www.bing.com/webmasters) and sign in.
2. Fastest: **Import from Google Search Console**. Otherwise add `https://loginscout.com` and verify with DNS, meta, or XML file — use Bing’s real token, not a placeholder in git.
3. Sitemaps → submit `https://loginscout.com/sitemap.xml` if status is not Success. **Processing** is normal for a day or two.
4. Confirm the IndexNow key file is recognized: `https://loginscout.com/b19ceec9e553ed0b257ac6e5a0289c1a.txt` (public by protocol; contents match the filename). `robots.txt` comments the same path. Engineering re-confirmed this URL returns **200** with matching contents during SEO pass 4; Bing’s “IndexNow recognized” UI still needs a human login.
5. URL Inspection for a new page if it is missing after the sitemap finishes (same new guide URLs as Search Console, plus `/about` after the heading fix).
6. Use crawl diagnostics, keyword research, and backlink reports as Bing fills them in — empty reports on a young site are normal.

## IndexNow (already in deploy)

- Key file: `static/b19ceec9e553ed0b257ac6e5a0289c1a.txt` → `https://loginscout.com/b19ceec9e553ed0b257ac6e5a0289c1a.txt`
- `npm run deploy` pings IndexNow for **new, lastmod-changed, or deleted** catalog URLs only.
- Private `/login` `/signup` `/app` URLs are filtered out and never submitted.
- Deleted public URLs stay in the delta so Bing can drop them. The ping runs on production deploy, not in PR CI.
- Optional env: `INDEXNOW_KEY` if you rotate the key (also replace the `.txt` filename in `static/`, `_headers`, and `robots.txt`).

## Cloudflare (dashboard only)

Turn on **Crawler Hints** in the Cloudflare dashboard for the zone (Caching). That is not something this git repo can toggle.
