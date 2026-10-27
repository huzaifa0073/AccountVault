<script>
  import Seo from '$redesign/components/Seo.svelte';
  import MarketingDocScreen from '$redesign/screens/MarketingDocScreen.svelte';
  import { androidApp } from '../../app/android-app-mode.js';

  const crumbs = [
    { href: '/', name: 'Home' },
    { href: '/contact', name: 'Contact' }
  ];
</script>

<Seo
  title="Contact us · LoginScout"
  description="Get in touch with the LoginScout team about vaults, billing, temporary email, or burner numbers."
  path="/contact"
  pageType="ContactPage"
  breadcrumbs={crumbs}
/>

<MarketingDocScreen
  kicker="Company"
  title="Contact us"
  lede="Questions, billing, or press — we read everything."
  breadcrumbs={crumbs}
>
  <h2 class="text-[18px] font-semibold tracking-[-0.03em] text-ink">Instagram and email</h2>
  <p>
    The fastest way to reach us is Instagram:
    <a class="font-medium text-ink underline underline-offset-4" href="https://www.instagram.com/login_scout" target="_blank" rel="noopener noreferrer">@login_scout</a>.
  </p>
  <p>
    For account or billing help, email
    <a class="font-medium text-ink underline underline-offset-4" href="mailto:hello@loginscout.com">hello@loginscout.com</a>.
  </p>

  <h2 class="text-[18px] font-semibold tracking-[-0.03em] text-ink">Help first</h2>
  {#if $androidApp}
    <!-- Android app: only pages the app shows (Google Play rules). -->
    <p>
      How-to answers:
      <a class="font-medium text-ink underline underline-offset-4" href="/help">Help Center</a>
      and
      <a class="font-medium text-ink underline underline-offset-4" href="/faq">FAQ</a>.
    </p>
  {:else}
  <p>
    How-to and product docs:
    <a class="font-medium text-ink underline underline-offset-4" href="/help">Help Center</a>,
    <a class="font-medium text-ink underline underline-offset-4" href="/faq">FAQ</a>,
    <a class="font-medium text-ink underline underline-offset-4" href="/resources">Resources</a>,
    and
    <a class="font-medium text-ink underline underline-offset-4" href="/guides">guides</a>
    (including
    <a class="font-medium text-ink underline underline-offset-4" href="/guides/burner-sms-for-game-signups">burner SMS for game signups</a>,
    <a class="font-medium text-ink underline underline-offset-4" href="/compare/loginscout-vs-proton-pass">vs Proton Pass</a>,
    and
    <a class="font-medium text-ink underline underline-offset-4" href="/compare/loginscout-vs-temp-mail">vs public temp-mail</a>).
    Company facts we can document live on
    <a class="font-medium text-ink underline underline-offset-4" href="/about">About</a>.
  </p>
  {/if}

  <h2 class="text-[18px] font-semibold tracking-[-0.03em] text-ink">Where LoginScout is made</h2>
  <p>LoginScout is made in Toronto, Canada. We do not publish a public street address or phone number on this page.</p>
</MarketingDocScreen>
