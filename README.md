# Account Vault

An account vault for keeping game accounts, Gmail accounts, VPN accounts, recovery reminders, and notes in one searchable place.

## What works now

Account Vault is a Cloudflare-backed encrypted vault where you can sign in with Google or a username, unlock with a 4-digit PIN, and securely store accounts, passwords, notes, recovery info, linked accounts, custom game/platform entries, and quick links. It supports search, filtering, editing, local encrypted browser storage, and encrypted cloud sync using Cloudflare D1.



## Important security note

This app encrypts vault contents before saving them in the browser. Your PIN is not stored, which also means it cannot be recovered if you lose it.

A 4-digit PIN is convenient, but it is weaker than a long master password. Google sign-in identifies the vault account, while the PIN still encrypts and decrypts the vault contents.

