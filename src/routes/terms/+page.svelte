<script>
  import Seo from '$redesign/components/Seo.svelte';
  import MarketingDocScreen from '$redesign/screens/MarketingDocScreen.svelte';

  const crumbs = [
    { href: '/', name: 'Home' },
    { href: '/terms', name: 'Terms' }
  ];
</script>

<Seo
  title="Terms of Service · LoginScout"
  description="Terms for using LoginScout, including vaults, Premium, temporary email, and burner numbers."
  path="/terms"
  breadcrumbs={crumbs}
/>

<MarketingDocScreen
  kicker="Company"
  title="Terms of Service"
  lede="Last updated August 19, 2026. By creating a vault or using LoginScout, you agree to these terms."
  breadcrumbs={crumbs}
>
  <h2 class="text-[18px] font-semibold tracking-[-0.03em] text-ink">The service</h2>
  <p>
    LoginScout is a private account library. You are responsible for the logins you store, for keeping your PIN, Google, or Discord session safe, and for exporting backups before you delete a vault.
  </p>

  <h2 class="text-[18px] font-semibold tracking-[-0.03em] text-ink">Acceptable use</h2>
  <p>
    Do not use LoginScout to attack other people or services, to harvest credentials you do not own, or to abuse temp mail and burner numbers. We may suspend accounts that break these rules or the law. LoginScout does not generate, farm, or sell third-party game or streaming accounts.
  </p>

  <h2 class="text-[18px] font-semibold tracking-[-0.03em] text-ink">Premium</h2>
  <p>
    Paid plans are billed through Stripe and renew until you cancel. Features, limits, and prices can change. If a purchase fails or a provider (such as 5sim) is unavailable, we will try to make it right, but third-party numbers and inboxes are not guaranteed.
  </p>

  <h2 class="text-[18px] font-semibold tracking-[-0.03em] text-ink">No warranty</h2>
  <p>
    The product is provided as-is. Device-side encryption protects vault data, but we cannot recover a forgotten PIN. Keep a backup. LoginScout is not liable for lost access, lost accounts, or damages beyond what the law requires.
  </p>

  <h2 class="text-[18px] font-semibold tracking-[-0.03em] text-ink">Contact</h2>
  <p>
    Questions about these terms:
    <a class="font-medium text-ink underline underline-offset-4" href="/contact">Contact us</a>.
  </p>
</MarketingDocScreen>
