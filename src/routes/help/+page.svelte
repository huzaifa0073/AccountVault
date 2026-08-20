<script>
  import MarketingDocScreen from '$redesign/screens/MarketingDocScreen.svelte';
</script>

<svelte:head>
  <title>Help Center · LoginScout</title>
  <meta name="description" content="Answers for LoginScout vaults, encryption, temp mail, MFA, and burner numbers." />
</svelte:head>

<MarketingDocScreen
  kicker="Resources"
  title="Help Center"
  lede="Short answers for the things people ask most. Need a walkthrough? Take the product tour."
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
    Premium raises your account limit and unlocks tools like temp mail and burner numbers. Plans and prices are on the
    <a class="font-medium text-ink underline underline-offset-4" href="/#pricing">pricing</a>
    section.
  </p>

  <h2 class="text-[18px] font-semibold tracking-[-0.03em] text-ink">Temp mail and burner numbers</h2>
  <p>
    Temp mail creates a disposable inbox for sign-ups. Burner numbers buy a short-lived SMS line through 5sim when a site wants a phone. Both are Premium tools with monthly limits.
  </p>

  <h2 class="text-[18px] font-semibold tracking-[-0.03em] text-ink">Still stuck?</h2>
  <p>
    Visit
    <a class="font-medium text-ink underline underline-offset-4" href="/contact">Contact us</a>
    or message
    <a class="font-medium text-ink underline underline-offset-4" href="https://www.instagram.com/login_scout" target="_blank" rel="noopener noreferrer">@login_scout</a>.
  </p>
</MarketingDocScreen>
