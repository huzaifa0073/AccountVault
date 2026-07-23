# Account Vault

An account vault for keeping game accounts, Gmail accounts, VPN accounts, recovery reminders, and notes in one searchable place.

## What works now

Account Vault is a Cloudflare-backed encrypted vault where you can sign in with Google or use a username and 4-digit PIN to store accounts, passwords, notes, recovery info, linked accounts, custom game/platform entries, and quick links. It supports search, filtering, editing, local encrypted browser storage, and encrypted cloud sync using Cloudflare D1.



## Important security note

Username vaults encrypt and decrypt locally with a key derived from the PIN. The PIN is not stored, which also means it cannot be recovered if it is lost.

Google vaults use a stable random 256-bit per-user key stored in D1 and released only to that authenticated Google session. This removes recurring PIN prompts, but it is intentionally not zero-knowledge: the service manages the encryption key. Existing Google vaults remain PIN-encrypted until their owner enters the old PIN once for local migration. If that PIN is lost, the recovery flow downloads the old encrypted backup before replacing it with an empty Google-key vault.

## Stripe paywall setup

The app includes a server-enforced account-capacity paywall: Free allows 5 accounts, Premium is $4.99/month for up to 100 accounts, and Pro is $9.99/month with no account limit. Yearly billing is $49 for Premium and $99 for Pro. The browser shows the pricing modal, but the Cloudflare Function also checks the limit before every cloud save so the limit cannot be bypassed through the client.

Create four recurring Stripe Prices at those amounts, then configure these Cloudflare Pages environment variables (use secret variables for the key and webhook secret). The displayed prices do not change what Stripe charges, so the Price IDs must match:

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

You can confirm billing config without signing in:

```text
GET https://vault.privatesolution.org/api/billing/health
```

A healthy response returns `"ready": true` when the Stripe secret and all four price IDs are present.

