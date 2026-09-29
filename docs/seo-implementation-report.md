# SEO implementation report

Date: 2026-08-27. Deployed to production with this tree (IndexNow accepted 38 URLs).

## What was wrong

- Homepage (and every shell) duplicated SEO in `app.html`, including a homepage canonical that could leak onto other routes.
- Sitemap was hand-edited and easy to drift from real routes.
- Core commercial URLs (`/pricing`, `/features`, `/security`, `/how-it-works`) were mostly homepage hashes, which are weak landing pages.
- No breadcrumbs, no public 404 document, IndexNow re-pinged every URL on every deploy.
- Preview `*.pages.dev` hosts were indexable.
- Schema mixed Organization into a SoftwareApplication node and used a single `$0` offer.
- Footer/header did not expose crawlable product/resource URLs.
- No automated check that public HTML has title/description/canonical.

## What you changed

Central catalog (`src/lib/seo-catalog.js`), generated `sitemap.xml`, richer JSON-LD helpers, breadcrumbs, marketing nav, IndexNow delta submits, preview `noindex`, Cloudflare `404.html`, `docs/*`, and `scripts/seo-check.mjs` on production build.

Landing **hero / SalesAssistant / chat were not restyled**. Homepage H1 copy is unchanged.

## New pages created

`/features` `/how-it-works` `/pricing` `/security` `/faq` `/use-cases` `/authenticator` `/integrations` `/about` `/resources` `/guides` `/glossary` `/compare` `/compare/loginscout-vs-1password` `/compare/loginscout-vs-bitwarden` `/editorial-policy`

Existing keyword and how-to URLs remain.

## Technical SEO

- Removed global homepage meta from `app.html`; each page uses `Seo.svelte`.
- Canonicals stay on `https://loginscout.com` with no trailing slash except `/`.
- `www` still 301s in middleware; `*.pages.dev` gets `X-Robots-Tag: noindex`.
- Vault/app still `noindex` in `VaultShell` plus `_headers` / robots Disallow.

## Structured data

- Organization + WebSite + SoftwareApplication graph (Free `$0` and Premium `$4.99` monthly offers from published pricing — **no aggregateRating**).
- FAQPage, HowTo, BlogPosting, BreadcrumbList, DefinedTermSet on glossary.
- Comparisons do **not** invent 1Password/Bitwarden prices.

## Sitemap / robots / IndexNow

- Sitemap is generated from the catalog at build (38 URLs at time of this report).
- robots.txt allows Googlebot, Bingbot, DuckDuckBot, and major AI crawlers on public paths; still Disallow `/app` `/admin` `/redesign` `/api`.
- IndexNow writes `.indexnow-state.json` and only submits new/changed lastmod URLs. Optional `INDEXNOW_KEY`.

## Internal links

Header: Features, How it works, Pricing, Resources. Footer: Product / Resources / Company. Hubs at `/resources` and `/guides`. Keyword landings CTA to `/pricing`.

## Performance

No Lighthouse run in this pass (no Chrome DevTools MCP). Did not strip LogRocket or restyle the landing for synthetic scores. `404.html` is a tiny static file.

## Content still recommended

- Real audit/SOC report **only if you have one**.
- Named authors **only if they are real people**.
- Homepage landing FAQ still says free includes temp mail; Help/Premium copy says otherwise. **Do not “fix” that in the Codex landing without an explicit product decision.**
- Celebrity testimonials (and their photos in `static/avatars/`) were removed on 2026-09-29. Only add testimonials from real customers who agreed to be quoted, and keep them out of Review schema.

## Manual actions

1. Deploy this branch (`npm run deploy`) and commit so GitHub/Codex cannot wipe it.
2. Google Search Console: sitemap + one-time inspect for new URLs — `docs/search-console-setup.md`.
3. Bing Webmaster: sitemap already submitted; let Processing finish — `docs/bing-webmaster-setup.md`.
4. Cloudflare Crawler Hints on.
5. Ads if you need “login scout” at the top this week.
6. Backlink outreach — `docs/backlink-strategy.md`. No purchased links.

## Highest-priority next steps

Ship the deploy, request indexing for `/pricing` `/features` `/security` `/what-is-loginscout`, then stop adding pages until Search Console queries exist.
