# SEO research files

Research behind the game hubs, platform 2FA guides and launch pages added on 2026-11-01. Nothing here ships to the site.

| File | What it is | How it was made |
| --- | --- | --- |
| `keywords.csv` | 604 real searches grouped by intent (product, comparison, how-to, informational, navigational, avoid), each mapped to the page that targets it | `node seo/tools/keyword-expand.mjs`: about 90 seed phrases expanded through Google Autocomplete (en-US) |
| `competitors.csv` | The 10 results for each of 9 target searches (90 rows): page type, title, meta description, H1, H2 outline, word count, structured data, link counts, FAQ, date, and the gaps we found | `node seo/tools/competitor-audit.mjs`: fetches each page; official pages that block bots are rendered in a local browser or read through Firecrawl (marked in `fetch_status`) |
| `serp-snapshot-2026-11-01.json` | Which URLs ranked for each search on 2026-11-01 | Firecrawl web search, United States. Google itself blocked automated result pages with a captcha. |
| `game-priority.csv` | The 30 most-played games with a primary-source player figure, the account system each uses, and hub status | Research from Steam's own charts and publisher statements |
| `tools/manual-audits.json` | Rows for official pages that refuse every automated fetch | Read via Firecrawl markdown; no word count or schema was captured for them |
| `tools/link-check.mjs` | Fails if any internal link in `dist/` points nowhere | `npm run build && npm run seo:links` |

## What these numbers are and are not

- **No search volumes.** Autocomplete proves people type a phrase, not how often. Search Console for loginscout.com is not connected to this machine's tools (the connected Google account has no access to the property), so there are no click, impression or position numbers here. `priority_estimate` in `keywords.csv` is our own judgement from intent fit and who ranks today. It is labelled as an estimate.
- **Positions** come from Firecrawl's search, which can differ slightly from a signed-out Google search.
- **Word counts** count visible text in the page's main content without running JavaScript. Pages built entirely in JavaScript (Reddit, YouTube) show near zero; that is a limit of the method, not of the page.

## Refreshing

```bash
npm run seo:keywords      # rebuild keywords.csv from autocomplete
npm run seo:competitors   # re-audit the URLs in the latest SERP snapshot
```

To audit a new set of searches, save a new `serp-snapshot-YYYY-MM-DD.json` in the same shape and pass its path to the competitor script.
