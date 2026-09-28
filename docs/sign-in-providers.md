# Sign-in providers: Apple, Discord, Microsoft

Google sign-in already works. Apple, Discord, and Microsoft (the account Xbox uses) are built in
but stay hidden until their keys are added. Once every variable for a provider is set in
Cloudflare Pages, its button appears on `/login` and `/signup` within about five minutes.

All three end the same way as Google: LoginScout gets a **verified email**, signs a session for
it, and the vault works in the same "signed-in" mode as a Google vault. The same verified email
from two providers opens the same vault. Admin (`/admin`) stays Google-only.

Add the values in the Cloudflare dashboard: **Workers & Pages → accountvault → Settings →
Variables and Secrets → Production**. Mark every value as a **Secret**. Or from a terminal:

```bash
npx wrangler pages secret put DISCORD_CLIENT_SECRET --project-name=accountvault
```

## Discord (free, about 5 minutes)

1. Open <https://discord.com/developers/applications> → **New Application** → name it `LoginScout`.
2. **OAuth2** → **Redirects** → add `https://loginscout.com/api/auth/discord/callback` → Save.
3. Copy **Client ID** → `DISCORD_CLIENT_ID`.
4. **Reset Secret** → copy it → `DISCORD_CLIENT_SECRET`.

Discord users without a verified email on their Discord account are turned away with a clear message.

## Microsoft / Xbox (free, about 10 minutes)

1. Open <https://entra.microsoft.com> → **App registrations** → **New registration**.
2. Name `LoginScout`. Supported account types: **Personal Microsoft accounts only**.
3. Redirect URI: platform **Web**, `https://loginscout.com/api/auth/microsoft/callback` → Register.
4. Copy **Application (client) ID** → `MICROSOFT_CLIENT_ID`.
5. **Certificates & secrets** → **New client secret** → copy the **Value** (not the ID) →
   `MICROSOFT_CLIENT_SECRET`. Note its expiry date; Microsoft secrets expire (max 24 months).

Only personal accounts can sign in (the `/consumers` endpoint), so work and school accounts, whose
email claim is not always verified, are excluded.

## Apple (needs the Apple Developer Program, $99/year)

1. <https://developer.apple.com/account> → **Certificates, Identifiers & Profiles** → **Identifiers**.
2. Create an **App ID** (e.g. `com.loginscout.app`) with **Sign in with Apple** enabled.
3. Create a **Services ID** (e.g. `com.loginscout.web`) → enable **Sign in with Apple** →
   **Configure**: primary App ID from step 2, domain `loginscout.com`, return URL
   `https://loginscout.com/api/auth/apple/callback`. The Services ID is `APPLE_CLIENT_ID`.
4. **Keys** → new key with **Sign in with Apple** (linked to the App ID) → download the `.p8` file
   (you can only download it once). Its Key ID → `APPLE_KEY_ID`.
5. Your Team ID (top right of the developer site) → `APPLE_TEAM_ID`.
   If Apple asks you to verify the domain, it gives you a file named
   `apple-developer-domain-association.txt`: put it in `static/.well-known/` and redeploy.
6. `APPLE_PRIVATE_KEY` = the full contents of the `.p8` file, including the
   `-----BEGIN PRIVATE KEY-----` lines. Pasting it with real line breaks or with `\n` both work.

Apple may give users a private relay address (`…@privaterelay.appleid.com`). That is expected: it
is verified and stays the same for that user, so they always return to the same vault.

## Checking it

- `https://loginscout.com/api/auth/providers` lists the providers whose keys are complete.
- A failed sign-in lands on `/login` with a message naming the provider and the reason
  (cancelled, expired request, exchange failed, or no verified email).
