# Temp mail setup (Cloudflare)

Account Vault can create disposable addresses on your domain and show verification codes in **New entry**.

## One-time Cloudflare steps

1. Pick a subdomain for throwaway mail, e.g. `tmp.privatesolution.org`.
2. In Cloudflare DNS for that zone, enable **Email Routing** for the subdomain (MX records Cloudflare provides).
3. Deploy the inbox worker:

```bash
npx wrangler deploy -c workers/email-inbox/wrangler.toml
```

4. In **Email Routing → Routing rules**, set the **Catch-all** action to **Send to a Worker** → `accountvault-email-inbox`.
5. In Pages project `accountvault`, set env var (optional override):

```text
TEMP_MAIL_DOMAIN=tmp.privatesolution.org
```

6. Apply D1 schema (also auto-created at runtime):

```bash
npm run db:remote
```

## Cost

Email Routing inbound is free. The Worker uses the normal Workers free tier. No paid Email Sending is required.

## App behavior

In **New entry**, click **Use temp mail**. It expands, creates `name.xxxxxx@tmp.privatesolution.org`, fills the Email field, polls for mail, and shows a copied verification code when one arrives.
