# Google Search Console setup

Production domain: `https://loginscout.com` (apex). `www` 301s to apex.

## Checklist

1. Open [Google Search Console](https://search.google.com/search-console) and use a **Domain** property for `loginscout.com` if possible (DNS verification). A URL-prefix property for `https://loginscout.com` also works.
2. Do **not** paste a fake `google-site-verification` meta tag into this repo. Use the token Google shows you, or DNS TXT at your registrar / Cloudflare DNS.
3. Sitemaps → submit `https://loginscout.com/sitemap.xml` once. It is already linked from `robots.txt`.
4. URL Inspection → request indexing **once** for new canonical URLs after they go live. Do not request the same URL daily.
5. Confirm **Pages** → indexed vs not indexed. Vault URLs (`/app`, `/login`, `/signup`, `/onboarding`, `/admin`) should stay out of the index (robots + `X-Robots-Tag` + `noindex` in the vault shell).
6. Ignore `*.pages.dev` preview URLs. Middleware sends `X-Robots-Tag: noindex` on `*.pages.dev`.

## After a content deploy

Request indexing only for URLs that are new or substantially rewritten. Then wait for Performance → Queries (often days to weeks).
