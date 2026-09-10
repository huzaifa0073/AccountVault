# Temp mail setup (Cloudflare)

LoginScout can create disposable addresses on your domain and show verification codes in **New entry**.

## Current default

Addresses look like: `hm-1@privatesolution.org` (initials of the signed-in user, then the next free number).  
Older inboxes such as `ls-001@…` or `loginscout315kzxj@privatesolution.org` still receive mail.

## One-time Cloudflare steps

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

## Cost

Email Routing inbound is free. The Worker uses the normal Workers free tier. No paid Email Sending is required.

## Notes

- Do **not** use `@tmp.privatesolution.org` unless that subdomain exists in DNS + Email Routing.
- Avoid `.` / `+` in generated local-parts (Epic rejects many of those).
- Some sites still block new/low-reputation domains; acceptance varies.

## Branded admin inboxes (`@loginscout.com`)

`main@loginscout.com` and `huz@loginscout.com` are permanent inboxes. They are listed on `/admin`.

`loginscout.com` DNS is on a different Cloudflare account than Pages/D1, so that zone cannot write to this database directly. Restore inbound mail with the bridge:

1. Keep `MAIL_INGEST_SECRET` on Pages (`accountvault`)
2. On the **loginscout.com** Cloudflare account, deploy `workers/email-bridge` and set the same secret
3. Point Email Routing catch-all → Worker `loginscout-email-bridge`

See `docs/loginscout-email-bridge.md`.
