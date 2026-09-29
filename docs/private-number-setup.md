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
| TeXML instruction fetch (HMAC `vtok`) + call status (Ed25519) | `functions/api/phone/voice.js` |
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
- Destinations are **US and Canada geographic NPAs only** (allowlist). 911/933/988, N11, short codes, premium-rate (900/976/…), **toll-free (800/888/…)**, Caribbean NANP (Bahamas +1242, Jamaica +1876, Dominican Republic +1809/829/849, Montserrat +1664, and other Caribbean codes), and international numbers are blocked. The UI says emergency calling is not supported. Toll-free is blocked on outbound texts **and** calls for now because of cost risk.
- STOP / STOPALL / UNSUBSCRIBE / CANCEL / END / QUIT (and ARRÊT), including `STOP?`, opt a sender out of further outbound texts. START / YES / UNSTOP (including `START?`) restores them. The sender is stored as E.164 even if Telnyx omits `+`. Only the **recipient’s** START clears a STOP — the subscriber cannot opt them back in from the app.
- Per-minute, per-recipient, and unique-recipient-per-day limits block bulk/marketing use. Unique-recipient inserts are a single atomic `INSERT … SELECT … WHERE count < cap`. Rate-limit and unique-recipient slots are refunded if the monthly cap blocks the send or the provider fails. A unique-recipient row is not deleted on failure if a successful outbound to that same recipient already exists that day (overlapping sends).
- The add-on uses its own Stripe subscription (metadata `kind=private_number`) and its own table (`phone_number_subscriptions`). Add-on events never change the user's Free/Premium plan.

## Voice design (why TeXML + WebRTC)

Least complex approach that works on **Cloudflare Pages/Workers** (no Durable Objects, no media server):

1. Each DID is attached to a **Telnyx TeXML Application**. Inbound PSTN hits `GET or POST /api/phone/voice?phase=inbound&vtok=…`. We look up that subscriber and return `<Dial timeLimit="…"><Sip>sip:{their-telephony-credential}@sip.telnyx.com</Sip></Dial>`. That is what makes multi-tenant routing work — a shared Credential Connection would ring every logged-in browser. `timeLimit` is remaining monthly seconds, **at least 60** (Telnyx’s minimum); inbound hangs up when fewer than 60 seconds remain, same as outbound.
2. Each line gets a **telephony credential** on a **Credential Connection**. The browser uses `@telnyx/webrtc` with a short-lived JWT from `POST /api/phone/line` action `voiceToken`. Incoming calls ring in the tab when LoginScout is open. If nobody answers before `PHONE_INBOUND_RING_SECONDS`, we log a **missed call**. No voicemail in this version (no recording storage).
3. **Outbound PSTN is created by our Worker**, not by `TelnyxRTC.newCall()`. The Credential Connection must have **no outbound voice profile**, so a client cannot bypass monthly caps. Click-to-call: we start a TeXML call to the user's SIP URI; the SDK auto-answers when the From number is their own DID; TeXML then `<Dial><Number>{stored peer}</Number></Dial>`. The connect URL is HMAC-signed and bound to the stored `phone_calls` row — it does **not** dial `?to=` from the query string (Telnyx signs the body and timestamp on event webhooks, not the query string). Call minutes are recorded from TeXML status callbacks.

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
   - Inbound: receive SIP URI calls from **your connections** (so TeXML can Dial the telephony credentials). **Unverified without a live account:** whether “SIP URI from my connections” is sufficient for `<Dial><Sip>sip:{credential}@sip.telnyx.com</Sip></Dial>`.
   - Do **not** attach an outbound voice profile. This connection must have **no outbound voice profile**. If it does, the browser SDK can place PSTN calls and bypass monthly caps.
   - Copy the connection ID. It becomes `TELNYX_VOICE_CONNECTION_ID`.
3. **Voice → TeXML Applications → Create.** Name it "LoginScout private numbers voice".
   - Voice URL / webhook: `https://loginscout.com/api/phone/voice?phase=inbound&vtok={INBOUND_TOKEN}`
   - Method: **GET** (Telnyx default) or **POST**. Instruction fetching is documented as unsigned (CallSid/From/To as query or form fields). Authenticity is the HMAC `vtok` in the URL, not Ed25519. The inbound token is **versioned and non-expiring** (HMAC of `phone-voice-inbound:{version}`). Paste it into the Telnyx portal once; there is no remint path on a live call. Connect-phase `vtok`s stay short-lived and bound to a stored call id.
     ```bash
     python3 -c "import hmac,hashlib,os
     secret=os.environ.get('PHONE_VOICE_HMAC_SECRET') or os.environ['TELNYX_API_KEY']
     version=1
     mac=hmac.new(secret.encode(), f'phone-voice-inbound:{version}'.encode(), hashlib.sha256).hexdigest()
     print(f'{version}.{mac}')"
     ```
     Optional override: set `PHONE_VOICE_HMAC_SECRET` and HMAC that value instead of the API key. **Rotating `PHONE_VOICE_HMAC_SECRET` or bumping `INBOUND_TOKEN_VERSION` invalidates the portal URL.** Update the Telnyx Voice URL in the same change, or inbound calls fail until the URL is replaced.
   - Hangup / status callback: `https://loginscout.com/api/phone/voice?phase=status`
   - Status callbacks and Dial `action=` URLs **are** event webhooks: Telnyx signs them with Ed25519 (`Telnyx-Signature-Ed25519` over `{timestamp}|{rawBody}`). `/api/phone/voice` verifies those.
   - Attach the outbound voice profile from step 1 to this **TeXML application** (not the Credential Connection).
   - Copy the application ID. It becomes `TELNYX_TEXML_APP_ID`.
4. **Account SID** (Mission Control account settings). It becomes `TELNYX_ACCOUNT_SID`. Used to start outbound TeXML calls (`POST /v2/texml/Accounts/{sid}/Calls`).
5. **Assign numbers:** new claims set `connection_id` to the TeXML app when `TELNYX_TEXML_APP_ID` is present, and keep the messaging profile. Existing numbers can be patched in the portal: Voice connection = the TeXML application, Messaging profile = the profile from section 1.
6. Telephony credentials are created automatically per line on first `voiceToken` / `dial`. They are deleted when the number is released.

Webhook URLs must be HTTPS on `loginscout.com` (no `www`). Messaging webhooks and TeXML **status** callbacks require a valid Ed25519 signature. TeXML **instruction fetches** (Voice URL / outbound `Url=`) are authenticated with the HMAC `vtok` described above.

### Unverified without a funded Telnyx account

These were not confirmed live. Treat them as setup checks on first enable:

- Telephony-credential **JWT TTL** returned by `POST /v2/telephony_credentials/{id}/token` (how often the browser must refresh `voiceToken`).
- Whether **SIP URI from my connections** on the Credential Connection is enough for TeXML `<Dial><Sip>` to reach that credential.
- Exact live TeXML form field names on Dial action / status callbacks (`DialCallStatus` vs `CallStatus`, duration field names). The parser accepts both the documented TeXML names and Call Control JSON.
- Whether Telnyx executes a TeXML body on a non-2xx Voice URL response. Invalid inbound `vtok`s return **401 with a `<Hangup/>` body** so the PSTN leg still terminates if Telnyx reads the XML. If Telnyx ignores the body on 401, inbound would fail closed (no Dial) rather than ring.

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
| `PHONE_MONTHLY_SMS_CAP` | `100` | Outbound texts per subscriber per UTC month. Unset uses 100. `0` disables sending. Negative/NaN **disable sending** (fail closed; they do not fall back to 100). |
| `PHONE_MONTHLY_CALL_MINUTES_CAP` | `60` | Billable call minutes (inbound answered + outbound) per month. Unset uses 60. `0` / negative / NaN disable calling. |
| `PHONE_SMS_PER_MINUTE` | `6` | Outbound texts per rolling minute. `0` / negative / NaN disable sending. |
| `PHONE_SMS_PER_RECIPIENT_HOUR` | `8` | Outbound texts to one destination per hour. Invalid values disable sending. |
| `PHONE_SMS_UNIQUE_RECIPIENTS_DAY` | `20` | Distinct destinations per UTC day (anti-bulk). Invalid values disable new recipients. |
| `PHONE_CALLS_PER_MINUTE` | `4` | New outbound call attempts per rolling minute. Invalid values disable calling. |
| `PHONE_INBOUND_RING_SECONDS` | `30` | How long inbound calls ring the browser before a missed-call log. Invalid values use the safe minimum (10s). |
| `PHONE_VOICE_HMAC_SECRET` | (API key) | HMAC secret for TeXML instruction-fetch `vtok`. Defaults to `TELNYX_API_KEY`. Rotating this (or bumping `INBOUND_TOKEN_VERSION`) requires updating the Telnyx Voice URL in the same change. |
| `PRIVATE_NUMBER_ALLOWLIST` | (empty) | Comma-separated usernames/emails that get a number without paying |
| `PHONE_ALERT_FROM_EMAIL` | `LoginScout <alerts@loginscout.com>` | From-address for new-text alerts (`RESEND_API_KEY`) |

## 5. D1 migration

`migrations/0001_phone_second_line.sql` is for **existing PR #32 databases** and should be **run once**. SQLite cannot `ADD COLUMN IF NOT EXISTS`, so a re-run fails on duplicate-column `ALTER`s — skip those errors, or skip the file and let `ensurePhoneLineTables` apply the same changes (it ignores duplicate-column errors).

The file starts with PR #32 `CREATE TABLE IF NOT EXISTS` so an empty database does not die on `ALTER TABLE phone_messages`. Then it `ALTER`s, then creates new tables/indexes. Creating `idx_phone_messages_peer` before `peer_number` exists rolls back the whole D1 batch.

To apply explicitly on production D1:

```bash
npx wrangler d1 execute account-vault-db --remote --file=./migrations/0001_phone_second_line.sql
```

If a column already exists, skip that `ALTER` error and continue. Never run a destructive `DROP`. Runtime `ensurePhoneLineTables` is the supported idempotent path.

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
6. Point TeXML Voice URL at `https://loginscout.com/api/phone/voice?phase=inbound&vtok={INBOUND_TOKEN}` (GET or POST). Confirm the Credential Connection has **no outbound voice profile**. Any later secret or version rotation must update this Voice URL in the same change.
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

A fake inbound call (unsigned mock provider still requires the HMAC `vtok`):

```bash
VTOK=$(python3 -c "import hmac,hashlib
secret=b'mock-phone-voice-hmac'; version=1
mac=hmac.new(secret, f'phone-voice-inbound:{version}'.encode(), hashlib.sha256).hexdigest()
print(f'{version}.{mac}')")
curl -X GET "http://127.0.0.1:8788/api/phone/voice?phase=inbound&vtok=$VTOK&CallSid=test-call&From=+13125550001&To=+14155551000"
```
