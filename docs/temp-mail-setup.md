# Temp mail setup (Cloudflare)

LoginScout can create disposable addresses on your domain and show verification codes in **New entry**.

## Current default

New addresses look like: `hm-1@loginscout.com` (initials of the signed-in user, then the next free number).

Older inboxes on `@privatesolution.org` still receive mail, including `ls-001@privatesolution.org` and `loginscout315kzxj@privatesolution.org`. Ingest keeps accepting that domain. Do not remove its Email Routing or DNS.

`TEMP_MAIL_DOMAIN` still overrides the mint domain. `PERMANENT_MAIL_DOMAIN` / `BRANDED_MAIL_DOMAIN` still override permanent inboxes. `TEMP_MAIL_DOMAINS` still adds extra receive domains. `privatesolution.org` stays on the receive list either way.

## privatesolution.org (existing inboxes)

Keep this catch-all. Do not delete it when adding `loginscout.com`.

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

## loginscout.com (new mints) — Infra follow-up

Code mints `@loginscout.com` by default. Inbound mail for those addresses arrives only after Email Routing / MX catch-all on **loginscout.com** points at the same worker or ingest path as `privatesolution.org`. This is separate from the code change.

- Zone on the Pages account: **Email → Email Routing → Catch-all → Send to a Worker** → `accountvault-email-inbox`.
- Zone on the other Cloudflare account (current setup): catch-all → Worker `loginscout-email-bridge`, which POSTs to `https://loginscout.com/api/mail/ingest`. See `docs/loginscout-email-bridge.md`.

Also confirm the Pages project does not pin `TEMP_MAIL_DOMAIN=privatesolution.org`. When that var is unset, the code default is `loginscout.com`.

## Cost

Email Routing inbound is free. The Worker uses the normal Workers free tier. No paid Email Sending is required.

## Notes

- Do **not** use `@tmp.privatesolution.org` unless that subdomain exists in DNS + Email Routing.
- Avoid `.` / `+` in generated local-parts (Epic rejects many of those).
- Some sites still block new/low-reputation domains; acceptance varies.

## Branded admin inboxes (`@loginscout.com`)

`main@loginscout.com` and `huz@loginscout.com` are permanent inboxes. They are listed on `/admin`. New disposable addresses use the same domain, so the catch-all above covers both.

`loginscout.com` DNS is on a different Cloudflare account than Pages/D1, so that zone cannot write to this database directly. Restore inbound mail with the bridge:

1. Keep `MAIL_INGEST_SECRET` on Pages (`accountvault`)
2. On the **loginscout.com** Cloudflare account, deploy `workers/email-bridge` and set the same secret
3. Point Email Routing catch-all → Worker `loginscout-email-bridge`

See `docs/loginscout-email-bridge.md`.
