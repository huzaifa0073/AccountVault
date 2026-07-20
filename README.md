# Account Vault

An account vault for keeping game accounts, Gmail accounts, VPN accounts, recovery reminders, and notes in one searchable place.

## What works now

Account Vault is a Cloudflare-backed encrypted vault where you can sign in with Google or a username, unlock with a 4-digit PIN, and securely store accounts, passwords, notes, recovery info, linked accounts, custom game/platform entries, and quick links. It supports search, filtering, editing, local encrypted browser storage, and encrypted cloud sync using Cloudflare D1.



## Important security note

This app encrypts vault contents before saving them in the browser. Your PIN is not stored, which also means it cannot be recovered if you lose it.

A 4-digit PIN is convenient, but it is weaker than a long master password. Google sign-in identifies the vault account, while the PIN still encrypts and decrypts the vault contents.

## Stripe paywall setup

The app includes a server-enforced account-capacity paywall: Free allows 5 accounts, Premium allows 100, and Pro is unlimited. The browser shows the pricing modal, but the Cloudflare Function also checks the limit before every cloud save so the limit cannot be bypassed through the client.

Create four recurring Stripe Prices, then configure these Cloudflare Pages environment variables (use secret variables for the key and webhook secret):

```text
STRIPE_SECRET_KEY=sk_...
STRIPE_WEBHOOK_SECRET=whsec_...
STRIPE_PRICE_PREMIUM_MONTHLY=price_...
STRIPE_PRICE_PREMIUM_YEARLY=price_...
STRIPE_PRICE_PRO_MONTHLY=price_...
STRIPE_PRICE_PRO_YEARLY=price_...
```

Also configure the existing `DB` D1 binding. In Stripe, add a webhook endpoint at `https://<your-domain>/api/billing/webhook` and subscribe to:

- `checkout.session.completed`
- `customer.subscription.created`
- `customer.subscription.updated`
- `customer.subscription.deleted`

Enable the Stripe Customer Portal so customers can update payment details, change plans, or cancel. The checkout and portal endpoints use the current request origin for their return URLs, so they work with the deployed domain without an extra URL variable.

