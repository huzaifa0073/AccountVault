# SEO strategy (LoginScout)

LoginScout is a **private web vault** for gaming and service logins you own, with optional Premium **temporary email** and **burner SMS** (5sim), plus TOTP in the library. It is **not** Scouts Canada, Skout, Help Scout, or an account shop.

Do not target “login scout” (two words) as a winnable #1 query. Treat it as a disambiguation problem (`/what-is-loginscout`) plus ads.

## Intent map (one primary intent per URL)

### Navigational / brand

| URL | Intent |
| --- | --- |
| `/` | What is this product |
| `/what-is-loginscout` | Disambiguate vs Scouts / Skout |
| `/about` | Company facts we can prove |
| `/contact` | How to reach us |

### Transactional

| URL | Intent |
| --- | --- |
| `/pricing` | What it costs to start / upgrade |
| `/signup` | Create vault (noindex) |
| `/features` | What I get |

### Commercial investigation

| URL | Intent |
| --- | --- |
| `/compare` | Category comparison hub |
| `/compare/loginscout-vs-1password` | vs 1Password |
| `/compare/loginscout-vs-bitwarden` | vs Bitwarden |
| `/compare/loginscout-vs-proton-pass` | vs Proton Pass (hide-my-email adjacency) |
| `/compare/loginscout-vs-temp-mail` | vs public dumps (Guerrilla Mail, Temp-Mail.org) — not a second temp-email product URL |
| `/compare/loginscout-vs-receive-sms` | vs public receive-SMS dumps (SMS24, Quackr, Receive-SMSS) — not a second `/burner-numbers` |
| `/gaming-password-manager` | PWM for games |
| `/account-storage` | Account storage tool |
| `/account-generator` | Signup kit vs stolen-account generators |

### Informational

| URL | Intent |
| --- | --- |
| `/temporary-email` | Permanent / reusable vault temp mail (product). Aliases such as `/temp-mail` and `/permanent-temp-mail` 301 here. |
| `/burner-numbers` | SMS verification numbers |
| `/authenticator` | TOTP next to the login |
| `/security` | Encryption model |
| `/how-it-works` | How the vault works |
| `/faq` `/help` | Questions |
| `/guides` + how-to game URLs | Official game signup, then store |
| `/glossary` | Definitions |
| `/blog/*` | Longer education |

### Free tools (added 2026-09-25)

Real in-browser tools that match popular "generator" / "checker" searches and lead into the vault. Metadata lives in `src/lib/free-tools/tool-pages.js` (feeds the catalog, `/free-tools`, footer, homepage, `/resources`).

| URL | Intent |
| --- | --- |
| `/free-tools` | Hub for every free tool |
| `/password-generator` | "password generator", "strong password generator", 12/16/20 characters, passphrases, "ai password generator" (answered honestly: use a secure random source) |
| `/password-strength-checker` | "how long to crack my password", "password strength checker", "ai password guesser/checker" |
| `/2fa-code-generator` | "2fa code generator", "totp generator online", "authenticator code generator" |
| `/username-generator` | "username generator gaming", "gamertag generator", all platforms |
| `/roblox-username-generator` | "roblox username generator" (Roblox rules, short names) |
| `/fortnite-name-generator` | "fortnite name generator" (Epic display name rules) |
| `/gamertag-generator` | "gamertag generator xbox / ps5" |
| `/discord-username-generator` | "discord username generator" (unique handles after discriminator retirement, not display names) |
| `/minecraft-username-generator` | "minecraft username generator" (Java 3–16; Bedrock is an Xbox gamertag) |
| `/free-temp-mail` | "temp mail generator", "email generator with inbox" (title retargeted 2026-09-25) |
| `/ai-scams-targeting-gamers` | "ai scams 2026" with a game-account angle |

Rules: never call a tool "AI" unless a model actually runs it. The username family is AI-backed since 2026-09-25: `workers/ai-usernames` (Gemma 4 on Workers AI, deployed with `npm run deploy:ai-usernames`, served from `loginscout-ai-usernames.bluep0073.workers.dev`, CORS limited to LoginScout origins, 6 requests/min per IP). Every AI name is re-checked against platform rules and a word filter (`src/lib/free-tools/ai-usernames.js`). Password, strength, and 2FA tools stay local-only; never send secrets to the AI. Username pages stay distinct by platform (rules, name-change policy, tips); do not add near-copies per game without platform-specific facts.

### Long-tail / questions

Game how-tos (`/how-to-make-a-*-account`), FAQ entries, blog checklists.

## Cannibalization rules

- Do **not** add a second indexable temp-email URL for “disposable email”, “permanent temp mail”, or “temp mail that doesn’t expire” — those aliases 301 to `/temporary-email`.
- `/compare/loginscout-vs-temp-mail` is commercial investigation (public dump vs vault-bound inbox), not a clone of `/temporary-email` or `/guides/temp-email-for-game-signups`.
- `/compare/loginscout-vs-receive-sms` is commercial investigation (public SMS dump vs vault-bound burner number), not a clone of `/burner-numbers` or `/guides/burner-sms-for-game-signups`.
- `/temporary-email` may say “permanent temp mail” for a kept, vault-tied address. Do not claim it never expires, is unlimited, or outranks public dumps.
- `/help` is getting-started; `/faq` is the Q&A cluster. Cross-link, do not clone.
- `/glossary` is one page, not a thin term per slug.
- Do not clone `/what-is-loginscout`.

## What we will not rank for soon

Broad head terms are competitive. `/temporary-email` is the single page for temp-mail queries; this doc does not promise a ranking. Two-word “login scout” stays a disambiguation problem. Ads and exact-match branded queries are the honest short path.

## Trending topics

Only if the trend is **about storing logins, verification, MFA, or a game account signup we already document**. Process: see `docs/seo-content-roadmap.md`. No celebrity news.

### Game hubs, platform 2FA guides, launch pages (added 2026-11-01)

Data lives in `src/lib/redesign/hubs/` (one file per page, rules in `define.js`), rendered by `KeywordLanding`. Quality gate: `tests/game-hubs.test.mjs`. Research: `seo/`.

| URL | Intent |
| --- | --- |
| `/games` | Hub: account security by game |
| `/games/<game>` | One game's account security overview: the account it runs on, 2FA options, backup codes, recovery path, scams, alt rules, what to keep on a vault card |
| `/games/upcoming/<game>` | Confirmed launch facts (date, platforms, editions, pre-load, region rules) plus account prep. Official sources only; update the same day the publisher posts news |
| `/guides/enable-<platform>-2fa`, `/guides/set-up-battle-net-authenticator` | Step-by-step 2FA setup for one platform |
| `/guides/steam-guard-backup-codes`, `/guides/back-up-2fa-codes` | Backup codes: one platform, and every platform side by side |
| `/compare/loginscout-vs-spreadsheet` | Commercial investigation: Google Sheets or Excel vs a vault |

Cannibalization rules for this family:

- A game hub is the overview. The existing `/how-to-recover-a-hacked-*` page stays the deep dive on recovery, and `/how-to-make-*` stays the signup walkthrough. Hubs link to both; they do not repeat them (the test fails pages that share too many five-word phrases with any other page).
- Two games on one account system (Valorant and League on Riot, Apex and EA FC on EA) get separate hubs only when the game-specific content stands on its own. The platform's 2FA steps live once, in the platform guide.
- `/games/upcoming/gta-6` owns "GTA 6 release date / pre-load / editions". `/how-to-make-a-gta-6-account` owns the account setup walkthrough. `/can-you-get-gta-6-for-free` owns "free GTA 6" scams.
- Do not target "gaming account manager" (results are job listings) or "store game logins" (results are login pages of shops). See `seo/competitors.csv`.
