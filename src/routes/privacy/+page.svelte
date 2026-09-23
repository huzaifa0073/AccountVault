<script>
  import Seo from '$redesign/components/Seo.svelte';
  import MarketingDocScreen from '$redesign/screens/MarketingDocScreen.svelte';

  const crumbs = [
    { href: '/', name: 'Home' },
    { href: '/privacy', name: 'Privacy' }
  ];
</script>

<Seo
  title="Privacy Policy · LoginScout"
  description="How LoginScout handles vault data, accounts, billing, temporary email, and burner numbers."
  path="/privacy"
  breadcrumbs={crumbs}
/>

<MarketingDocScreen
  kicker="Company"
  title="Privacy Policy"
  lede="Last updated September 23, 2026. LoginScout is built to keep logins private. This page explains what we collect and why."
  breadcrumbs={crumbs}
>
  <h2 class="text-[18px] font-semibold tracking-[-0.03em] text-ink">Vault contents</h2>
  <p>
    Logins, notes, MFA secrets, and other vault items are encrypted in your browser before they are stored. We cannot read a PIN-protected vault. If you use Google or Discord convenience mode, we store a random vault key and release it only to your authenticated session for that verified email on this site.
  </p>

  <h2 class="text-[18px] font-semibold tracking-[-0.03em] text-ink">Account and billing</h2>
  <p>
    We keep the username, or the verified email from Google or Discord, needed to sign you in, plus the display name and picture those providers return for the session. We also keep plan status and usage counters (for example account limits and monthly burner buys). Payments go through Stripe. We do not store full card numbers.
  </p>

  <h2 class="text-[18px] font-semibold tracking-[-0.03em] text-ink">Optional tools</h2>
  <p>
    Temp mail stores messages sent to addresses we issue on your behalf. Burner numbers are purchased through 5sim; we keep order identifiers so we can show SMS codes and enforce quota. Do not use these tools for abuse or to evade the law.
  </p>

  <h2 class="text-[18px] font-semibold tracking-[-0.03em] text-ink">Cookies and device data</h2>
  <p>
    We use local storage for the encrypted vault, theme, and session state. Analytics may record product usage so we can keep the app reliable. We do not sell personal information.
  </p>

  <h2 class="text-[18px] font-semibold tracking-[-0.03em] text-ink">Contact</h2>
  <p>
    Privacy questions:
    <a class="font-medium text-ink underline underline-offset-4" href="mailto:hello@loginscout.com">hello@loginscout.com</a>
    or
    <a class="font-medium text-ink underline underline-offset-4" href="/contact">Contact us</a>.
  </p>
</MarketingDocScreen>
