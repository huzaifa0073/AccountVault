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
| `/gaming-password-manager` | PWM for games |
| `/account-storage` | Account storage tool |
| `/account-generator` | Signup kit vs stolen-account generators |

### Informational

| URL | Intent |
| --- | --- |
| `/temporary-email` | Temp mail for signups |
| `/burner-numbers` | SMS verification numbers |
| `/authenticator` | TOTP next to the login |
| `/security` | Encryption model |
| `/how-it-works` | How the vault works |
| `/faq` `/help` | Questions |
| `/guides` + how-to game URLs | Official game signup, then store |
| `/glossary` | Definitions |
| `/blog/*` | Longer education |

### Long-tail / questions

Game how-tos (`/how-to-make-a-*-account`), FAQ entries, blog checklists.

## Cannibalization rules

- Do **not** add a second temp-email URL for “disposable email” — aliases 301 to `/temporary-email`.
- `/compare/loginscout-vs-temp-mail` is commercial investigation (public dump vs vault-bound inbox), not a clone of `/temporary-email` or `/guides/temp-email-for-game-signups`.
- `/help` is getting-started; `/faq` is the Q&A cluster. Cross-link, do not clone.
- `/glossary` is one page, not a thin term per slug.
- Do not clone `/what-is-loginscout`.

## What we will not rank for soon

Broad “temporary email”, “account generator AI”, two-word “login scout”. Ads and exact-match branded queries are the honest short path.

## Trending topics

Only if the trend is **about storing logins, verification, MFA, or a game account signup we already document**. Process: see `docs/seo-content-roadmap.md`. No celebrity news.
