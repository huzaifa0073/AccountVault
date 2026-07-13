# Account Vault

An account vault for keeping game accounts, Gmail accounts, VPN accounts, recovery reminders, and notes in one searchable place.

## What works now

- Cloudflare-backed encrypted vault sync through Pages Functions + D1.
- Optional "Sign in with Google" button using app-level OAuth.
- Username fallback when Cloudflare Access is not enabled.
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
- Persist encrypted vault data in browser `localStorage` and Cloudflare D1.



## Important security note

This app encrypts vault contents before saving them in the browser. Your PIN is not stored, which also means it cannot be recovered if you lose it.

A 4-digit PIN is convenient, but it is weaker than a long master password. Google sign-in identifies the vault account, while the PIN still encrypts and decrypts the vault contents.

