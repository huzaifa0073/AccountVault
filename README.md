# Account Vault

A Svelte account organizer for keeping game accounts, Gmail accounts, VPN accounts, recovery reminders, and notes in one searchable place.

## Get started

Install dependencies:

```bash
npm install
```

Run the local development server:

```bash
npm run dev
```

Build the production version:

```bash
npm run build
```

Preview the production build:

```bash
npm run preview
```

## What works now

- 4-digit PIN setup/unlock screen.
- AES-GCM encrypted browser storage using a key derived from your PIN.
- Migration from the earlier plaintext localStorage prototype into the encrypted vault.
- Search accounts by service, email, username, category, or notes.
- Filter accounts by category.
- Choose a game/platform from common options or create a custom one.
- Add new accounts.
- Edit account details directly.
- Save login email and password fields.
- Add linked accounts such as Discord, Xbox, PlayStation, Epic Games, Twitch, or custom links.
- Save notes and recovery/security reminders.
- Persist encrypted vault data in browser `localStorage`.

## Important security note

This app encrypts vault contents before saving them in the browser. Your PIN is not stored, which also means it cannot be recovered if you lose it.

A 4-digit PIN is convenient, but it is weaker than a long master password. For a public deployment, consider also putting the site behind Cloudflare Access.

Before treating this like a production-grade password manager, consider adding:

- Export/import backups.
- Auto-lock timeout.
- Password generator.
- More formal security review.
- Optional Cloudflare Access in front of the deployed site.

## Cloudflare Pages settings

Use these settings when connecting the GitHub repo to Cloudflare Pages:

```txt
Framework preset: Svelte / Vite
Build command: npm run build
Build output directory: dist
Node version: 22
```
