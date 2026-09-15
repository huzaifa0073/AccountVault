# Bing Webmaster Tools (also DuckDuckGo’s web index)

DuckDuckGo does not take site submissions. Bing’s index is the control panel.

## Checklist

1. Open [Bing Webmaster Tools](https://www.bing.com/webmasters) and sign in.
2. Fastest: **Import from Google Search Console**. Otherwise add `https://loginscout.com` and verify with DNS, meta, or XML file — use Bing’s real token, not a placeholder in git.
3. Sitemaps → submit `https://loginscout.com/sitemap.xml`. Status **Processing** is normal for a day or two.
4. **IndexNow**: a public key file is at `https://loginscout.com/b19ceec9e553ed0b257ac6e5a0289c1a.txt`. `npm run deploy` pings IndexNow for **new, lastmod-changed, or deleted** catalog URLs only. Private `/login` `/signup` `/app` URLs are never submitted. Optional env: `INDEXNOW_KEY` if you rotate the key (also replace the `.txt` filename in `static/`).
5. URL Inspection for a new page if it is missing after the sitemap finishes.
6. Use crawl diagnostics, keyword research, and backlink reports as Bing fills them in — empty reports on a young site are normal.

## Cloudflare

Turn on **Crawler Hints** in the Cloudflare dashboard for the zone (Caching). That is not something this git repo can toggle.
