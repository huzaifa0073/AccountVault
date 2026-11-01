# Content roadmap

No invented search volumes. Priority is product fit + distinct intent.

## P0 — Purchase intent

| URL | Type | Intent | Why |
| --- | --- | --- | --- |
| `/pricing` | Product | Cost | Exists. Keep in sync with homepage plans. |
| `/features` | Product | What I get | Exists. |
| `/security` | Trust | Can I trust encryption | Exists. Update if you publish a real audit. |

CTA: Create free vault / see pricing.

## P1 — Commercial investigation

| URL | Type | Notes |
| --- | --- | --- |
| `/compare/loginscout-vs-1password` | Compare | Exists. No fake 1Password prices. |
| `/compare/loginscout-vs-bitwarden` | Compare | Exists. |
| `/compare/loginscout-vs-proton-pass` | Compare | Exists. Hide-my-email adjacency; no invented Proton prices. Issued inbox is Premium. |
| `/compare/loginscout-vs-temp-mail` | Compare | Exists. Guerrilla Mail + Temp-Mail.org on one URL. Not a second `/temporary-email`. |
| `/compare/loginscout-vs-receive-sms` | Compare | Exists. SMS24 + Quackr + Receive-SMSS on one URL. Not a second `/burner-numbers`. |
| Possible later: vs LastPass | Compare | Only if we can stay factual and distinct from the 1Password/Bitwarden PWM compares. |

## P2 — Problem-aware

Temp email, burner numbers, authenticator, gaming PWM, account storage — **already live**. `/temporary-email` is the single permanent-temp-mail product URL (aliases 301). Do not duplicate it with `/permanent-temp-mail` as an indexable page.

## P3 — Education / authority

| Idea | URL | Notes |
| --- | --- | --- |
| Game how-tos | `/how-to-make-a-*-account` | Ship only for titles we will maintain. |
| Organize alts | `/guides/organize-gaming-alt-accounts` | Shipped. |
| Temp email for games | `/guides/temp-email-for-game-signups` | Shipped. Distinct from `/temporary-email`. |
| Burner SMS for games | `/guides/burner-sms-for-game-signups` | Shipped. Distinct from `/burner-numbers`. |
| Encryption / MFA posts | `/blog/*` | Expand when operations change. |
| Glossary | `/glossary` | Add terms to the **same** page. |

## P3b — Free tools (link magnets)

Shipped 2026-09-25: `/free-tools` hub, password generator, password strength checker (with Have I Been Pwned k-anonymity leak check), 2FA/TOTP code generator, username generator plus Roblox, Fortnite, and Xbox/PSN gamertag variants. Shipped 2026-10-05: Discord unique-username and Minecraft Java username pages (platform-specific rules; not near-copies). Keywords were picked from Google autocomplete, not invented volumes. See `docs/seo-strategy.md` → Free tools.

Candidates later: Valorant Riot ID (tagline rules are different from Discord/Minecraft). Twitch if the hub table still has a gap. Do not add a LastPass PWM clone of the 1Password/Bitwarden pages.

## P4 — Emerging / trending

Allowed only with a product hook (new game launch account flow, new 2FA requirement). Editorial review required. See `docs/seo-strategy.md`.

## Quality gate (before indexing a new article)

- Exact question it answers
- Not a duplicate of an existing URL
- Accurate vs official docs
- Canonical + internal links + real CTA
- No farmed accounts, no fake stats

## P2b: Game hubs and platform 2FA guides (shipped 2026-11-01)

12 game hubs, 9 platform 2FA and backup-code guides, the GTA 6 launch page and the spreadsheet comparison. Every fact cites an official page and shows a last-checked date. Next candidates are in `seo/game-priority.csv` (rows marked `queued`) and in the "next pages" list of the 2026-11-01 report. Re-check a hub's sources when its publisher changes 2FA or recovery rules, then bump `reviewed`.
