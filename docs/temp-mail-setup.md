# Temp mail setup (Cloudflare)

LoginScout can create disposable addresses on your domain and show verification codes in **New entry**.

## Current default

New addresses look like: `hm-1@loginscout.com` (initials of the signed-in user, then the next free number).

Older inboxes on `@privatesolution.org` still receive mail, including `ls-001@privatesolution.org` and `loginscout315kzxj@privatesolution.org`. Ingest keeps accepting that domain. Do not remove its Email Routing or DNS.

Ingest delivers only when a `temp_mailboxes` row already exists for that exact address. A saved card such as `hatchenberg3sx29q@privatesolution.org` with no row returns 404 until the owner opens that card’s temp mail once. Open claims and re-inserts the historical address. It does not mint a new `@loginscout.com` inbox. Send the inbound E2E test only after that open.

`TEMP_MAIL_DOMAIN` still overrides the mint domain. `PERMANENT_MAIL_DOMAIN` / `BRANDED_MAIL_DOMAIN` still override permanent inboxes. `TEMP_MAIL_DOMAINS` still adds extra receive domains. `privatesolution.org` stays on the receive list either way.

## privatesolution.org (existing inboxes)

This route is already live and must stay: Email Routing catch-all → Worker **`accountvault-email-inbox`**. Do not change it when adding `loginscout.com`.

1. Open Cloudflare → zone **`privatesolution.org`**
2. **Email → Email Routing → Routing rules**
3. Set **Catch-all** to:
   - Action: **Send to a Worker**
   - Worker: **`accountvault-email-inbox`**
4. Keep your existing custom address rules (they still take priority)
5. Deploy the inbox worker if needed:

```bash
npm run deploy:email-worker
```

6. Apply D1 schema if needed:

```bash
npm run db:remote
```

## loginscout.com (new mints) — Infra hold

Code mints `@loginscout.com` by default. Do not treat that as live until the remaining owner step is confirmed.

Already done:

- `loginscout.com` MX and SPF are on Cloudflare Email Routing.
- `TEMP_MAIL_DOMAINS` already includes `loginscout.com`.

Remaining owner step, on the Cloudflare account that owns `loginscout.com`:

1. Email Routing catch-all → Worker **`loginscout-email-bridge`**
2. That worker POSTs to `https://loginscout.com/api/mail/ingest` with the same `MAIL_INGEST_SECRET` as Pages

See `docs/loginscout-email-bridge.md`. Hold the production flip until Infra confirms that catch-all and bridge are live.

Also confirm the Pages project does not pin `TEMP_MAIL_DOMAIN=privatesolution.org`. When that var is unset, the code default is `loginscout.com`.

## Cost

Email Routing inbound is free. The Worker uses the normal Workers free tier. No paid Email Sending is required.

## Notes

- Do **not** use `@tmp.privatesolution.org` unless that subdomain exists in DNS + Email Routing.
- Avoid `.` / `+` in generated local-parts (Epic rejects many of those).
- Some sites still block new/low-reputation domains; acceptance varies.

## Branded admin inboxes (`@loginscout.com`)

`main@loginscout.com` and `huz@loginscout.com` are permanent inboxes. They are listed on `/admin`. New disposable addresses use the same domain, so the catch-all above covers both.

`loginscout.com` DNS is on a different Cloudflare account than Pages/D1, so that zone cannot write to this database directly. MX and SPF are already on Cloudflare Email Routing. The remaining step is the catch-all:

1. Keep `MAIL_INGEST_SECRET` on Pages (`accountvault`)
2. On the **loginscout.com** Cloudflare account, deploy `workers/email-bridge` and set the same secret
3. Point Email Routing catch-all → Worker `loginscout-email-bridge` (POST `/api/mail/ingest`)

See `docs/loginscout-email-bridge.md`.
