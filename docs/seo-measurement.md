# SEO measurement

Do not add extra invasive trackers beyond what the product already uses. Privacy Policy already mentions product analytics.

Search Console and Bing numbers are **not in this repository**. If a report is empty, that is a dashboard/access issue, not missing code. SEO pass 5 (2026-09-15) still cannot log into those products.

## Funnel events (when analytics exists)

| Event | Meaning |
| --- | --- |
| Organic landing | First page from Google/Bing/DDG |
| CTA click | Create free vault / See pricing |
| Signup started | `/signup` |
| Signup completed | Vault created |
| Checkout started | Stripe Premium |
| Subscription | Paid plan active |

If you add events, prefer first-party analytics that matches the privacy policy. Do not dump full vault contents into third parties.

## Weekly (Search Console + Bing) — human login required

- Impressions, clicks, CTR, average position
- Indexed vs not indexed
- Top queries and landing pages
- New how-to / commercial URLs appearing (`/guides/*`, `/compare/*`)

## Monthly (business)

- Signups that arrived from organic landings (if referrer is available)
- Premium conversions from `/pricing` and compare pages
- Do not optimize for raw sessions on “login scout” if those visits wanted Scouts Canada
