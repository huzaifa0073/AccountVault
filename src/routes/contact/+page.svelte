<script>
  import Seo from '$redesign/components/Seo.svelte';
  import MarketingDocScreen from '$redesign/screens/MarketingDocScreen.svelte';

  const crumbs = [
    { href: '/', name: 'Home' },
    { href: '/contact', name: 'Contact' }
  ];
</script>

<Seo
  title="Contact us · LoginScout"
  description="Get in touch with the LoginScout team about vaults, billing, temporary email, or burner numbers."
  path="/contact"
  breadcrumbs={crumbs}
/>

<MarketingDocScreen
  kicker="Company"
  title="Contact us"
  lede="Questions, billing, or press — we read everything."
  breadcrumbs={crumbs}
>
  <p>
    The fastest way to reach us is Instagram:
    <a class="font-medium text-ink underline underline-offset-4" href="https://www.instagram.com/login_scout" target="_blank" rel="noopener noreferrer">@login_scout</a>.
  </p>
  <p>
    For account or billing help, email
    <a class="font-medium text-ink underline underline-offset-4" href="mailto:hello@loginscout.com">hello@loginscout.com</a>.
  </p>
  <p>
    How-to and product docs:
    <a class="font-medium text-ink underline underline-offset-4" href="/help">Help Center</a>,
    <a class="font-medium text-ink underline underline-offset-4" href="/faq">FAQ</a>,
    <a class="font-medium text-ink underline underline-offset-4" href="/resources">Resources</a>.
  </p>
  <p>LoginScout is made in Texas, USA.</p>
</MarketingDocScreen>
