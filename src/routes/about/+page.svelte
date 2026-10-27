<script>
  import Seo from '$redesign/components/Seo.svelte';
  import MarketingDocScreen from '$redesign/screens/MarketingDocScreen.svelte';

  const crumbs = [
    { href: '/', name: 'Home' },
    { href: '/about', name: 'About' }
  ];
</script>

<Seo
  title="About LoginScout — private vault for gaming logins"
  description="LoginScout is account-storage software made in Toronto, Canada. Contact hello@loginscout.com or Instagram @login_scout. We do not invent a founding myth on this page."
  path="/about"
  pageType="AboutPage"
  breadcrumbs={crumbs}
/>

<MarketingDocScreen
  kicker="Company"
  title="About LoginScout"
  lede="LoginScout is a private vault for gaming and service logins, with optional Premium temporary email and burner numbers. This page is only what we can document."
  breadcrumbs={crumbs}
>
  <h2 class="text-[18px] font-semibold tracking-[-0.03em] text-ink">What we make</h2>
  <p>
    Software at
    <a class="font-medium text-ink underline underline-offset-4" href="/">loginscout.com</a>
    for storing logins you own — not a scout troop portal, not Skout, not Help Scout. See
    <a class="font-medium text-ink underline underline-offset-4" href="/what-is-loginscout">What is LoginScout</a>.
    Product facts live on
    <a class="font-medium text-ink underline underline-offset-4" href="/features">Features</a>,
    <a class="font-medium text-ink underline underline-offset-4" href="/security">Security</a>,
    <a class="font-medium text-ink underline underline-offset-4" href="/integrations">Integrations</a>,
    and
    <a class="font-medium text-ink underline underline-offset-4" href="/pricing">Pricing</a>.
  </p>

  <h2 class="text-[18px] font-semibold tracking-[-0.03em] text-ink">Where LoginScout is made</h2>
  <p>
    LoginScout is made in Toronto, Canada. That is the location already stated on the
    <a class="font-medium text-ink underline underline-offset-4" href="/contact">contact</a>
    page.
  </p>

  <h2 class="text-[18px] font-semibold tracking-[-0.03em] text-ink">Who it is for</h2>
  <p>
    People who keep gaming and service logins they own, including alts, recovery notes, and optional Premium temp mail or burner SMS.
    <a class="font-medium text-ink underline underline-offset-4" href="/use-cases">Use cases</a>
    and
    <a class="font-medium text-ink underline underline-offset-4" href="/compare">compare</a>
    pages explain how that differs from a general password manager, including
    <a class="font-medium text-ink underline underline-offset-4" href="/compare/loginscout-vs-proton-pass">LoginScout vs Proton Pass</a>
    and
    <a class="font-medium text-ink underline underline-offset-4" href="/compare/loginscout-vs-temp-mail">LoginScout vs public temp-mail</a>.
    Practical walkthroughs:
    <a class="font-medium text-ink underline underline-offset-4" href="/guides/organize-gaming-alt-accounts">organize gaming alts</a>,
    <a class="font-medium text-ink underline underline-offset-4" href="/guides/temp-email-for-game-signups">temp email for game signups</a>,
    and
    <a class="font-medium text-ink underline underline-offset-4" href="/guides/burner-sms-for-game-signups">burner SMS for game signups</a>.
  </p>

  <h2 class="text-[18px] font-semibold tracking-[-0.03em] text-ink">Contact</h2>
  <p>
    Email
    <a class="font-medium text-ink underline underline-offset-4" href="mailto:hello@loginscout.com">hello@loginscout.com</a>
    or Instagram
    <a class="font-medium text-ink underline underline-offset-4" href="https://www.instagram.com/login_scout" rel="noopener noreferrer" target="_blank">@login_scout</a>.
  </p>

  <h2 class="text-[18px] font-semibold tracking-[-0.03em] text-ink">What we are not putting here</h2>
  <p>
    No invented founding year, headcount, funding round, or celebrity endorsements. Homepage testimonials are not used as schema.org reviews. If a press kit or team page is added later, it should be factual.
  </p>

  <p>
    Legal:
    <a class="font-medium text-ink underline underline-offset-4" href="/privacy">Privacy</a>,
    <a class="font-medium text-ink underline underline-offset-4" href="/terms">Terms</a>,
    <a class="font-medium text-ink underline underline-offset-4" href="/editorial-policy">Editorial policy</a>.
  </p>
</MarketingDocScreen>
