# LoginScout browser extension

Saves a login the moment you sign in, fills it next time, and can create a new
account for a site (username + strong password, saved before you even submit).

## What it does

- **Saves right away.** Sign in or sign up anywhere and a small notice says
  "Saved to LoginScout" (with Undo). A changed password updates the saved login.
  Two-step sign-ins (email first, password next) are saved as one login.
- **Fills in one click.** Click a login box and your saved logins for that site
  show under it. On two-step sign-ins the password fills itself on the next step.
- **Creates accounts.** On sign-up forms, "Create a new login" fills a username
  and strong password and saves them to the vault immediately. Premium users get
  a private LoginScout inbox as the email, and verification codes sent there are
  filled in on the page automatically.
- **Ask first** (optional): turn off "Save new logins automatically" in the popup
  to get a Save / Not now prompt instead.

## Connecting

- **Signed in on loginscout.com** (Google, Apple, Discord, Microsoft): nothing to
  do, the extension uses that session.
- **Username + PIN vault:** unlock once in the popup, or just open your vault on
  loginscout.com and the extension connects by itself. The PIN is never stored;
  the derived key lives in memory (`chrome.storage.session`) until the browser closes.

Logins submitted before you connect are held in memory and saved as soon as you do.

The vault API must accept the extension's origin for signed-in (Google etc.)
users. That is the `isBrowserExtensionOrigin` check in `functions/api/vault.js`.
It has to be deployed before those users can connect. Username + PIN vaults
don't go through that check, so they don't depend on it.

## Build and load

```sh
npm run extension:build                    # talks to https://loginscout.com
npm run extension:dev                      # rebuilds on change, talks to http://127.0.0.1:5173
```

Then open `chrome://extensions`, turn on Developer mode, choose **Load unpacked**
and pick `extension/dist`.

## Test

- `npm test` includes `tests/extension-logins.test.mjs` (matching, save/update/undo,
  generator, and a vault written by the extension opening in the web app).
- `node tests/e2e/extension.mjs` drives the real extension in Chromium against the
  local stack (`npx wrangler pages dev static --ip 127.0.0.1 --port 8788` and
  `npm run dev:vite`). It uses stand-in copies of Discord, Google, Roblox and
  Twitch pages served by Playwright, so no real site or production data is touched.
  Screenshots land in `$TMP/loginscout-extension-e2e`.

## Layout

| Path | What it is |
| --- | --- |
| `manifest.json` | Manifest template (the build adds the dev host when needed) |
| `src/background/vault.js` | Connecting, reading and saving the encrypted vault (same crypto as the web app) |
| `src/background/logins.js` | What a submitted form means: new login, new password, or nothing |
| `src/background/match.js` | Which saved logins belong to a page (incl. Google / Microsoft / Epic sign-in families) |
| `src/background/index.js` | Messages, notices, undo, account creation, inbox codes |
| `src/content/forms.js` | Finding, reading and filling sign-in / sign-up forms |
| `src/content/ui.js` | The notice, menu and field badge (closed shadow DOM) |
| `src/content/index.js` | Wires it together on each page; loginscout.com handoff |
| `src/popup/` | Toolbar popup |
