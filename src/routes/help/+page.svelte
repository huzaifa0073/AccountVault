<script>
  import Seo from '$redesign/components/Seo.svelte';
  import MarketingDocScreen from '$redesign/screens/MarketingDocScreen.svelte';

  const crumbs = [
    { href: '/', name: 'Home' },
    { href: '/help', name: 'Help' }
  ];
</script>

<Seo
  title="Help Center · LoginScout"
  description="Answers for LoginScout vaults, encryption, temporary email, MFA, account generator tools, and burner numbers."
  path="/help"
  breadcrumbs={crumbs}
/>

<MarketingDocScreen
  kicker="Resources"
  title="Help Center"
  lede="Short answers for the things people ask most. Need a walkthrough? Take the product tour."
  breadcrumbs={crumbs}
>
  <h2 class="mt-2 text-[18px] font-semibold tracking-[-0.03em] text-ink">How do I get started?</h2>
  <p>
    Create a free vault from the homepage, then add logins as library cards. The
    <a class="font-medium text-ink underline underline-offset-4" href="/onboarding">tour</a>
    covers PIN setup, search, and backups.
  </p>

  <h2 class="text-[18px] font-semibold tracking-[-0.03em] text-ink">Is my vault encrypted?</h2>
  <p>
    Username and PIN vaults are encrypted on this device. Your PIN never leaves the browser. Optional cloud sync stores ciphertext only. Google convenience mode stores a vault key on our servers for that Google session — it is not zero-knowledge.
  </p>

  <h2 class="text-[18px] font-semibold tracking-[-0.03em] text-ink">What is Premium for?</h2>
  <p>
    Premium raises your account limit and unlocks a private vault-tied disposable inbox and burner numbers. Free still stores notes, authenticator codes, and the recovery email you save on each card. Plans and prices are on the
    <a class="font-medium text-ink underline underline-offset-4" href="/pricing">pricing</a>
    page.
  </p>

  <h2 class="text-[18px] font-semibold tracking-[-0.03em] text-ink">Temporary email</h2>
  <p>
    Premium vaults can create a disposable inbox for sign-ups. Verification messages land next to the saved password so you are not hunting through a public temp-mail site. Read the
    <a class="font-medium text-ink underline underline-offset-4" href="/temporary-email">temporary email</a>
    product page and the
    <a class="font-medium text-ink underline underline-offset-4" href="/guides/temp-email-for-game-signups">temp email for game signups</a>
    guide.
  </p>

  <h2 class="text-[18px] font-semibold tracking-[-0.03em] text-ink">Burner numbers</h2>
  <p>
    When a site wants SMS, Premium can buy a short-lived line through 5sim and show the text in your vault. That is for accounts you own — not spam or stolen logins. Details on
    <a class="font-medium text-ink underline underline-offset-4" href="/burner-numbers">burner numbers</a>
    and the
    <a class="font-medium text-ink underline underline-offset-4" href="/guides/burner-sms-for-game-signups">burner SMS for game signups</a>
    guide.
  </p>

  <h2 class="text-[18px] font-semibold tracking-[-0.03em] text-ink">Is this an account generator?</h2>
  <p>
    LoginScout is a signup kit and a vault: passwords, disposable email, optional SMS, and storage. It does not create or sell Steam, Fortnite, or streaming accounts. See
    <a class="font-medium text-ink underline underline-offset-4" href="/account-generator">account generator</a>.
  </p>

  <h2 class="text-[18px] font-semibold tracking-[-0.03em] text-ink">Still stuck?</h2>
  <p>
    Visit
    <a class="font-medium text-ink underline underline-offset-4" href="/contact">Contact us</a>
    or message
    <a class="font-medium text-ink underline underline-offset-4" href="https://www.instagram.com/login_scout" target="_blank" rel="noopener noreferrer">@login_scout</a>.
  </p>
</MarketingDocScreen>
