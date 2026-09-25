# Private number setup

"My number" (`/app/number`) gives a user a US number they keep for as long as they pay for the add-on ($2.99/month, any plan). In this version the number can only receive texts: users can't send texts or make calls from it.

The "My number" sidebar item stays hidden until `TELNYX_API_KEY` is set. The app checks `/api/phone/status`, which also reports it as enabled when `PHONE_PROVIDER=mock` for local development. Until all three Telnyx settings below are in place, `/app/number` shows "Private numbers are almost here" and every other action returns 503.

## How it works

| Piece | File |
|---|---|
| Provider layer (Telnyx, plus `mock` for local dev) | `functions/_shared/phone-provider.js` |
| Tables, add-on access, number lifecycle, messages | `functions/_shared/phone-line.js` |
| App API: profile, search, claim, messages, release, checkout | `functions/api/phone/line.js` |
| Inbound texts from Telnyx (checks the Ed25519 signature) | `functions/api/phone/inbound.js` |
| Daily upkeep endpoint | `functions/api/phone/maintenance.js` |
| Cron Worker that calls the upkeep endpoint | `workers/phone-maintenance/` |
| New-text email alerts (never includes the message) | `functions/_shared/phone-notify.js` |
| Screen | `src/lib/redesign/screens/PrivateNumberScreen.svelte` |

Rules built in:

- One active number per user. At most 3 numbers claimed in any 30 days.
- When the add-on stops, the number keeps working for a **30-day grace period**, then the daily job releases it and deletes its texts.
- Each number keeps its newest 200 texts.
- The add-on uses its own Stripe subscription (metadata `kind=private_number`) and its own table (`phone_number_subscriptions`). Add-on events never change the user's Free/Premium plan.

## 1. Telnyx

1. Create an account at telnyx.com, complete their account verification and add a balance of about $20.
2. **Messaging → Messaging Profiles → Add new profile.** Name it "LoginScout private numbers".
   - Inbound webhook URL: `https://loginscout.com/api/phone/inbound`. Use the apex domain with no `www` and no trailing slash, because redirects drop webhook POSTs.
   - Copy the profile ID. It becomes `TELNYX_MESSAGING_PROFILE_ID`.
3. **Auth → API Keys → Create API key.** It becomes `TELNYX_API_KEY`.
4. **Keys & Credentials → Public Key.** Copy it. It becomes `TELNYX_PUBLIC_KEY`.
5. You don't need 10DLC registration while numbers only receive texts.

Before launching, buy one number by hand in the portal and try it on the sites and games your users care about most. Some services reject internet-based numbers.

## 2. Stripe

1. **Product catalog → Add product:** "Private number", recurring, $2.99/month.
2. Copy the price ID. It becomes `STRIPE_PRICE_PRIVATE_NUMBER_MONTHLY`.
3. The existing webhook endpoint (`/api/billing/webhook`) already handles `checkout.session.completed` and `customer.subscription.*`. There's nothing new to set up there.

## 3. Cloudflare Pages secrets

```bash
npx wrangler pages secret put TELNYX_API_KEY --project-name=accountvault
npx wrangler pages secret put TELNYX_MESSAGING_PROFILE_ID --project-name=accountvault
npx wrangler pages secret put TELNYX_PUBLIC_KEY --project-name=accountvault
npx wrangler pages secret put STRIPE_PRICE_PRIVATE_NUMBER_MONTHLY --project-name=accountvault
npx wrangler pages secret put PHONE_MAINTENANCE_SECRET --project-name=accountvault
```

Optional settings:

- `PRIVATE_NUMBER_ALLOWLIST`: comma-separated usernames or emails that get a number without paying, for testing.
- `PHONE_ALERT_FROM_EMAIL`: the "from" address for new-text alerts. It defaults to `LoginScout <alerts@loginscout.com>` and uses the existing `RESEND_API_KEY`.

## 4. Daily cleanup Worker

```bash
npm run deploy:phone-maintenance
npx wrangler secret put PHONE_MAINTENANCE_SECRET -c workers/phone-maintenance/wrangler.toml
```

Use the same `PHONE_MAINTENANCE_SECRET` value as in step 3. The Worker runs daily at 04:17 UTC.

## Local development

In `.dev.vars`:

```
PHONE_PROVIDER=mock
PRIVATE_NUMBER_ALLOWLIST=your-local-username
```

`mock` hands out fake numbers and accepts unsigned webhooks. **Never set it in production.** To send yourself a test text:

```bash
curl -X POST http://127.0.0.1:8788/api/phone/inbound -H 'content-type: application/json' -d '{"data":{"event_type":"message.received","payload":{"id":"test-1","from":{"phone_number":"+13125550001"},"to":[{"phone_number":"+14155551000"}],"text":"Your code is 482913","type":"SMS","media":[]}}}'
```

Replace `+14155551000` with the number you claimed.
