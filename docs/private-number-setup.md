# Private number setup

"My number" (`/app/number`) gives a subscriber a US/Canada number they keep for as long as they pay for the add-on ($2.99/month, any plan). They can **receive and send SMS**, and **make and receive voice calls in the browser** when LoginScout is open.

The feature stays gated **off** in production until `TELNYX_API_KEY` is set. The sidebar checks `/api/phone/status`. Until the original three Telnyx messaging settings are in place, `/app/number` shows "Private numbers are almost here" and other actions return 503. Voice is a second gate: SMS send works with messaging configured; the dialer stays off until the voice settings below are set.

**Never set `PHONE_PROVIDER=mock` in production.** Mock skips webhook signatures and hands out fake numbers.

## How it works

| Piece | File |
|---|---|
| Provider layer (Telnyx, plus `mock` for local dev) | `functions/_shared/phone-provider.js` |
| Destination guards (911, short codes, US/CA only, STOP) | `functions/_shared/phone-guards.js` |
| Monthly caps and rate limits | `functions/_shared/phone-usage.js` |
| Tables, add-on access, number lifecycle, messages, calls | `functions/_shared/phone-line.js` |
| App API: profile, search, claim, threads, send, dial, voice token, release, checkout | `functions/api/phone/line.js` |
| Inbound texts + delivery receipts (Ed25519 signature) | `functions/api/phone/inbound.js` |
| TeXML + call status (Ed25519 signature) | `functions/api/phone/voice.js` |
| Daily upkeep endpoint | `functions/api/phone/maintenance.js` |
| Cron Worker that calls the upkeep endpoint | `workers/phone-maintenance/` |
| New-text email alerts (never includes the message) | `functions/_shared/phone-notify.js` |
| Screen | `src/lib/redesign/screens/PrivateNumberScreen.svelte` |
| Browser WebRTC client | `src/lib/private-number-voice.js` |
| Additive D1 migration | `migrations/0001_phone_second_line.sql` |

Rules built in:

- One active number per user. At most 3 numbers claimed in any 30 days.
- When the add-on stops, the number keeps **receiving** for a **30-day grace period**, then the daily job releases it and deletes texts/calls. Sending and calling require an active add-on.
- Each number keeps its newest 200 texts.
- Outbound SMS and call minutes are capped per subscriber per UTC month (defaults: **100 texts**, **60 minutes**). Hitting the cap returns a clear error.
- Destinations are US/Canada NANP only. 911/933/988, N11, short codes, premium-rate (900/976/…), and international numbers are blocked. The UI says emergency calling is not supported.
- STOP / STOPALL / UNSUBSCRIBE / CANCEL / END / QUIT (and ARRÊT) opt a sender out of further outbound texts. START / YES / UNSTOP restores them.
- Per-minute, per-recipient, and unique-recipient-per-day limits block bulk/marketing use.
- The add-on uses its own Stripe subscription (metadata `kind=private_number`) and its own table (`phone_number_subscriptions`). Add-on events never change the user's Free/Premium plan.

## Voice design (why TeXML + WebRTC)

Least complex approach that works on **Cloudflare Pages/Workers** (no Durable Objects, no media server):

1. Each DID is attached to a **Telnyx TeXML Application**. Inbound PSTN hits `POST /api/phone/voice?phase=inbound`. We look up that subscriber and return `<Dial><Sip>sip:{their-telephony-credential}@sip.telnyx.com</Sip></Dial>`. That is what makes multi-tenant routing work — a shared Credential Connection would ring every logged-in browser.
2. Each line gets a **telephony credential** on a **Credential Connection**. The browser uses `@telnyx/webrtc` with a short-lived JWT from `POST /api/phone/line` action `voiceToken`. Incoming calls ring in the tab when LoginScout is open. If nobody answers before `PHONE_INBOUND_RING_SECONDS`, we log a **missed call**. No voicemail in this version (no recording storage).
3. **Outbound PSTN is created by our Worker**, not by `TelnyxRTC.newCall()`. The Credential Connection should **not** have an outbound voice profile, so a client cannot bypass monthly caps. Click-to-call: we start a TeXML call to the user's SIP URI; the SDK auto-answers when the From number is their own DID; TeXML then `<Dial><Number>{destination}</Number></Dial>`. Call minutes are recorded from TeXML status callbacks.

Sinch can still be added later: guards, caps, and the line API talk to `getPhoneProvider(env)` only.

## 1. Telnyx — messaging (existing)

1. Create an account at telnyx.com, complete verification, and add a small balance (~$20 to start; outbound SMS and minutes will consume it).
2. **Messaging → Messaging Profiles → Add new profile.** Name it "LoginScout private numbers".
   - Inbound webhook URL: `https://loginscout.com/api/phone/inbound`. Use the apex domain with no `www` and no trailing slash, because redirects drop webhook POSTs.
   - Copy the profile ID. It becomes `TELNYX_MESSAGING_PROFILE_ID`.
3. **Auth → API Keys → Create API key.** It becomes `TELNYX_API_KEY`.
4. **Keys & Credentials → Public Key.** Copy it. It becomes `TELNYX_PUBLIC_KEY`. Webhook signature verification is required for SMS and voice callbacks.
5. **10DLC / A2P:** receive-only did not need a campaign. **Outbound SMS to US numbers typically does.** Register a 10DLC brand + campaign on this messaging profile in the Telnyx portal before turning sending on for real users, or carriers will filter texts. This repo does not implement 10DLC; it is a portal step.

Before launching, buy one number by hand and try the sites and games your users care about. Some services reject internet-based numbers.

## 2. Telnyx — voice (new; required for the dialer)

Do this in the Mission Control Portal (or via API). IDs go into Pages env vars; do not put secrets in the repo.

1. **Voice → Outbound Voice Profiles → Add profile.** Name it "LoginScout private numbers". Allow **US** and **CA** only. Attach this profile to the **TeXML application** (step 3), **not** to the WebRTC Credential Connection, so browsers cannot place PSTN calls behind our caps.
2. **Voice → SIP Connections → Credential Connection.** Name it "LoginScout WebRTC".
   - Enable WebRTC.
   - Inbound: receive SIP URI calls from **your connections** (so TeXML can Dial the telephony credentials).
   - Do **not** attach the outbound voice profile (or outbound will bypass the Worker).
   - Copy the connection ID. It becomes `TELNYX_VOICE_CONNECTION_ID`.
3. **Voice → TeXML Applications → Create.** Name it "LoginScout private numbers voice".
   - Voice URL / webhook: `https://loginscout.com/api/phone/voice?phase=inbound`
   - Method: **POST** (GET is rejected in production because it cannot carry the Telnyx signature).
   - Hangup / status callback: `https://loginscout.com/api/phone/voice?phase=status`
   - Attach the outbound voice profile from step 1.
   - Copy the application ID. It becomes `TELNYX_TEXML_APP_ID`.
4. **Account SID** (Mission Control account settings). It becomes `TELNYX_ACCOUNT_SID`. Used to start outbound TeXML calls (`POST /v2/texml/Accounts/{sid}/Calls`).
5. **Assign numbers:** new claims set `connection_id` to the TeXML app when `TELNYX_TEXML_APP_ID` is present, and keep the messaging profile. Existing numbers can be patched in the portal: Voice connection = the TeXML application, Messaging profile = the profile from section 1.
6. Telephony credentials are created automatically per line on first `voiceToken` / `dial`. They are deleted when the number is released.

Webhook URLs must be HTTPS on `loginscout.com` (no `www`). Telnyx signs every POST; `/api/phone/inbound` and `/api/phone/voice` reject invalid signatures.

## 3. Stripe

1. **Product catalog → Add product:** "Private number", recurring, $2.99/month.
2. Copy the price ID. It becomes `STRIPE_PRICE_PRIVATE_NUMBER_MONTHLY`.
3. The existing webhook endpoint (`/api/billing/webhook`) already handles `checkout.session.completed` and `customer.subscription.*`. There's nothing new to set up there.

## 4. Cloudflare Pages secrets and vars

Required to show the feature and receive texts (same as PR #32):

```bash
npx wrangler pages secret put TELNYX_API_KEY --project-name=accountvault
npx wrangler pages secret put TELNYX_MESSAGING_PROFILE_ID --project-name=accountvault
npx wrangler pages secret put TELNYX_PUBLIC_KEY --project-name=accountvault
npx wrangler pages secret put STRIPE_PRICE_PRIVATE_NUMBER_MONTHLY --project-name=accountvault
npx wrangler pages secret put PHONE_MAINTENANCE_SECRET --project-name=accountvault
```

Required to turn on browser calling (leave unset to ship SMS-only):

```bash
npx wrangler pages secret put TELNYX_VOICE_CONNECTION_ID --project-name=accountvault
npx wrangler pages secret put TELNYX_TEXML_APP_ID --project-name=accountvault
npx wrangler pages secret put TELNYX_ACCOUNT_SID --project-name=accountvault
```

Optional (also fine as Pages **environment variables**, not secrets):

| Variable | Default | Meaning |
|---|---|---|
| `PHONE_PROVIDER` | `telnyx` | `telnyx` or `mock`. **Never `mock` in production.** |
| `PHONE_WEBHOOK_BASE_URL` | request origin / `https://loginscout.com` | Absolute origin Telnyx should call back |
| `PHONE_MONTHLY_SMS_CAP` | `100` | Outbound texts per subscriber per UTC month |
| `PHONE_MONTHLY_CALL_MINUTES_CAP` | `60` | Billable call minutes (inbound answered + outbound) per month |
| `PHONE_SMS_PER_MINUTE` | `6` | Outbound texts per rolling minute |
| `PHONE_SMS_PER_RECIPIENT_HOUR` | `8` | Outbound texts to one destination per hour |
| `PHONE_SMS_UNIQUE_RECIPIENTS_DAY` | `20` | Distinct destinations per UTC day (anti-bulk) |
| `PHONE_CALLS_PER_MINUTE` | `4` | New outbound call attempts per rolling minute |
| `PHONE_INBOUND_RING_SECONDS` | `30` | How long inbound calls ring the browser before a missed-call log |
| `PRIVATE_NUMBER_ALLOWLIST` | (empty) | Comma-separated usernames/emails that get a number without paying |
| `PHONE_ALERT_FROM_EMAIL` | `LoginScout <alerts@loginscout.com>` | From-address for new-text alerts (`RESEND_API_KEY`) |

## 5. D1 migration

Schema changes are additive. `ensurePhoneLineTables` applies `CREATE TABLE IF NOT EXISTS` and `ALTER TABLE ... ADD COLUMN` on first request (duplicate-column errors are ignored).

To apply explicitly on production D1:

```bash
npx wrangler d1 execute account-vault-db --remote --file=./migrations/0001_phone_second_line.sql
```

If a column already exists, skip that `ALTER` error and continue. Never run a destructive `DROP`.

## 6. Daily cleanup Worker

```bash
npm run deploy:phone-maintenance
npx wrangler secret put PHONE_MAINTENANCE_SECRET -c workers/phone-maintenance/wrangler.toml
```

Use the same `PHONE_MAINTENANCE_SECRET` value as in step 4. The Worker runs daily at 04:17 UTC.

## 7. Turning it on (runbook)

Feature remains **off** in production until you do this. Do not merge-deploy with `PHONE_PROVIDER=mock`.

1. Put a small Telnyx balance on the account.
2. Set the five original secrets (API key, messaging profile, public key, Stripe price, maintenance secret). Sidebar "My number" appears; users can buy the add-on and receive texts.
3. Complete 10DLC for the messaging profile if you will send SMS.
4. Apply the D1 migration (or rely on the first API request).
5. Create the Credential Connection, TeXML app, outbound voice profile (US/CA only), and set `TELNYX_VOICE_CONNECTION_ID`, `TELNYX_TEXML_APP_ID`, `TELNYX_ACCOUNT_SID`.
6. Point TeXML Voice URL at `https://loginscout.com/api/phone/voice?phase=inbound` (POST).
7. Claim a test number on an allowlisted account, send a text to a real US/CA phone, and call it from that phone with LoginScout open in the browser. Confirm a missed call appears if you let it ring out.
8. Leave caps at the conservative defaults until you see real usage.

## Local development

In `.dev.vars`:

```
PHONE_PROVIDER=mock
PRIVATE_NUMBER_ALLOWLIST=your-local-username
```

`mock` hands out fake numbers, accepts unsigned webhooks, and logs calls without WebRTC. **Never set it in production.** To send yourself a test text:

```bash
curl -X POST http://127.0.0.1:8788/api/phone/inbound -H 'content-type: application/json' -d '{"data":{"event_type":"message.received","payload":{"id":"test-1","from":{"phone_number":"+13125550001"},"to":[{"phone_number":"+14155551000"}],"text":"Your code is 482913","type":"SMS","media":[]}}}'
```

Replace `+14155551000` with the number you claimed.

A fake inbound call (unsigned, mock only):

```bash
curl -X POST 'http://127.0.0.1:8788/api/phone/voice?phase=inbound' -H 'content-type: application/x-www-form-urlencoded' -d 'CallSid=test-call&From=+13125550001&To=+14155551000'
```
