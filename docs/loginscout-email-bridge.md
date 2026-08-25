# Login Scout email bridge (keep domain on other Cloudflare account)

Use this when `loginscout.com` DNS stays on a different Cloudflare account than Pages/D1 (`bluep0073`).

## Already done on bluep0073 / Login Scout

- Inbox API: `POST /api/mail/ingest`
- Secret: `MAIL_INGEST_SECRET` on Pages project `accountvault`
- Permanent mailboxes: `main@loginscout.com`, `huz@loginscout.com`

## You do this on the loginscout.com Cloudflare account

### 1. Activate Email Routing

Email → Email Routing → **Activate** (accept MX/TXT records).

### 2. Deploy the bridge Worker

In this repo, switch Wrangler to the **loginscout.com** account (or log into that account in a terminal):

```bash
npx wrangler logout
npx wrangler login
# pick the account that owns loginscout.com

npm run deploy:email-bridge
npx wrangler secret put MAIL_INGEST_SECRET -c workers/email-bridge/wrangler.toml
```

Paste the same `MAIL_INGEST_SECRET` value used on Pages.

Then switch Wrangler back to bluep0073 when finished:

```bash
npx wrangler logout
npx wrangler login
```

### 3. Point catch-all at the bridge

Email Routing → Routing rules → Catch-all:

- Action: **Send to a Worker**
- Worker: **`loginscout-email-bridge`**

### 4. Test

Send an email to `main@loginscout.com`, then open `/admin` → Permanent addresses → **Inbox**.
