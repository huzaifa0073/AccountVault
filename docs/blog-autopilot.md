# Blog autopilot

The daily blog routine follows this file. Humans can follow it too. The goal is
one genuinely useful post per run that ranks for a real search and leads readers
to a free vault. If no topic clears the bar, skip the day: one weak post hurts
more than a missed day. Google treats mass-produced low-value pages as spam, and
that penalty hits the whole site.

## 1. Pick a keyword

1. Open `docs/blog-keywords.md` and take the top `todo` row.
2. If the backlog has fewer than 10 `todo` rows, refill it first. Get real
   searches from Google autocomplete:
   `https://suggestqueries.google.com/complete/search?client=firefox&hl=en&q=<seed>`
   Seeds that work: "steam guard", "epic games 2fa", "roblox account hacked",
   "discord account hacked", "how to keep track of passwords", "<game> account".
   If the sandbox blocks that endpoint, use WebSearch for the seed and take real
   questions from "People also ask" and forum thread titles. Say which you used in the PR.
3. Reject a keyword when:
   - an existing page already answers it (check `src/lib/seo-catalog.js` and `/guides`,
     `/how-to-recover-a-hacked-*`, `/how-to-make-a-*` pages)
   - it is about buying, selling, sharing or cracking accounts, ban evasion,
     smurfing for an unfair advantage, or bypassing any platform's rules
   - you cannot answer it accurately from official help pages
4. Mark the row `writing` in the backlog.

## 2. Research

Read the platform's official help pages for anything factual (Steam Support,
Epic, Riot, Roblox, Discord, Microsoft, Sony, Nintendo). Never invent steps,
numbers, wait times or policies. If a detail varies or you are not sure, say so
plainly or leave it out.

If the sandbox cannot fetch the official pages directly, use WebSearch limited
to the official domain (for example `allowed_domains: ["help.steampowered.com"]`)
and only use facts quoted in those results. List the pages in the PR body.

## 3. Write the post

Create `src/content/blog/<slug>.js` (copy the shape of
`keep-track-of-gaming-usernames-and-passwords.js`; types are in `format.js`).

- **slug**: kebab-case, close to the keyword, not the same as any existing path.
- **title**: 30 to 70 characters, contains the keyword's main words, reads like a human wrote it.
- **excerpt**: 100 to 170 characters. It is the meta description, so make it make someone click.
- **date**: today (YYYY-MM-DD). **tag**: Guides, Security or Product.
- **body**: 900 to 3000 words. Start with a hook paragraph (a relatable problem, a surprising fact, a "quick test"), then at least 4 `h2` sections. Use `ol` for steps, `ul` for lists, `tip` for the one thing to do today.
- **links**: at least 4 internal links written `[label](/path)`, including `/signup` near the end. Link the matching free tool, recovery guide or how-to page where it genuinely helps.
- **faqs**: 3 to 6 real questions people ask (check "People also ask"), answers of 2 to 3 sentences.
- **related**: 2 to 5 existing pages.

House style (also enforced by tests):
- Sound like a gamer who knows their stuff, talking to a friend. Short sentences. Confident.
- **No em dashes** (—). Use commas, periods or parentheses.
- None of: excited to announce, game changer, revolutionize, seamlessly, unlock the power, in today's digital world, delve, look no further, ultimate guide.
- Mention LoginScout where it honestly helps, usually once in the body and once at the end. Never make claims about the product that are not on the site (see `src/lib/redesign/pricing.js`: Free is 5 accounts, Premium 100).

## 4. Ship it

```bash
node scripts/render-blog-image.mjs <slug>   # hero image: static/blog/<slug>.jpg + .webp
# add the import to src/content/blog/index.js
npm test                                     # includes the quality gate (tests/blog-content.test.mjs)
npm run build                                # includes seo-check
```

Fix anything the gate reports. Do not weaken or skip the gate. The build
regenerates `static/sitemap.xml`; do not commit it (restore it with
`git checkout -- static/sitemap.xml`). Then mark the
backlog row `published` with the date and slug, commit on a branch, open a PR
titled `Blog: <title>`, and merge it once checks pass. Merging to master deploys
production. The ops worker sends the new URL to IndexNow the next morning.

## 5. Never

- Publish without `npm test` and `npm run build` passing.
- Edit existing pages, pricing, legal pages or app code as part of a blog run.
- Add external links, affiliate links, fake statistics, fake quotes or fake reviews.
- Publish more than one post per run.
