<script>
  import Seo from '$redesign/components/Seo.svelte';
  import MarketingDocScreen from '$redesign/screens/MarketingDocScreen.svelte';
  import { canonicalUrl, faqJsonLd } from '$lib/seo.js';

  const crumbs = [
    { href: '/', name: 'Home' },
    { href: '/help', name: 'Help' }
  ];

  const faqs = [
    {
      question: 'How do I get started?',
      answer:
        'Create a free vault from the homepage, then add logins as library cards. The onboarding tour covers PIN setup, search, and backups.'
    },
    {
      question: 'Is my vault encrypted?',
      answer:
        'Username and PIN vaults are encrypted on this device. Your PIN never leaves the browser. Optional cloud sync stores ciphertext only. Google or Discord convenience mode stores a vault key on our servers for that verified-email session — it is not zero-knowledge.'
    },
    {
      question: 'What is Premium for?',
      answer:
        'Premium raises your account limit and unlocks a private vault-tied disposable inbox and burner numbers. Free still stores notes, authenticator codes, and the recovery email you save on each card. Plans and prices are on the pricing page.'
    },
    {
      question: 'Does Free include a LoginScout-issued temp inbox?',
      answer:
        'No. A LoginScout-issued disposable inbox is Premium. Free can store the recovery email you already have — including a Proton alias or a public temp-mail address — on the library card.'
    },
    {
      question: 'How does temporary email work in LoginScout?',
      answer:
        'Premium vaults can create a disposable inbox for sign-ups. Verification messages land next to the saved password so you are not hunting through a public temp-mail site. See the temporary email page and the temp email for game signups guide.'
    },
    {
      question: 'How do burner numbers work?',
      answer:
        'When a site wants SMS, Premium can buy a short-lived line through 5sim and show the text in your vault. That is for accounts you own — not spam or stolen logins.'
    },
    {
      question: 'Is this an account generator?',
      answer:
        'LoginScout is a signup kit and a vault: passwords, disposable email, optional SMS, and storage. It does not create or sell Steam, Fortnite, or streaming accounts.'
    },
    {
      question: 'Is LoginScout a replacement for Proton Pass or Guerrilla Mail?',
      answer:
        'No. Proton Pass is a general password manager with hide-my-email aliases. Guerrilla Mail and Temp-Mail.org are public dumps. LoginScout is a gaming vault; only Premium issues a private inbox. See the compare pages.'
    }
  ];
</script>

<Seo
  title="Help Center · LoginScout"
  description="Answers for LoginScout vaults, encryption, temporary email, MFA, account generator tools, and burner numbers."
  path="/help"
  jsonLd={faqJsonLd(faqs, canonicalUrl('/help'))}
  breadcrumbs={crumbs}
/>

<MarketingDocScreen
  kicker="Resources"
  title="Help Center"
  lede="Short answers for the things people ask most. Need a walkthrough? Take the product tour. The FAQ cluster is the longer Q&A set; this page is getting started."
  breadcrumbs={crumbs}
>
  <dl class="grid gap-6">
    {#each faqs as item}
      <div>
        <dt class="text-[18px] font-semibold tracking-[-0.03em] text-ink">{item.question}</dt>
        <dd class="mt-2">{item.answer}</dd>
      </div>
    {/each}
  </dl>

  <h2 class="mt-4 text-[18px] font-semibold tracking-[-0.03em] text-ink">Where to go next</h2>
  <p>
    Create a free vault from the
    <a class="font-medium text-ink underline underline-offset-4" href="/">homepage</a>
    or take the
    <a class="font-medium text-ink underline underline-offset-4" href="/onboarding">tour</a>.
    Product facts:
    <a class="font-medium text-ink underline underline-offset-4" href="/pricing">pricing</a>,
    <a class="font-medium text-ink underline underline-offset-4" href="/integrations">integrations</a>,
    <a class="font-medium text-ink underline underline-offset-4" href="/temporary-email">permanent temp mail</a>,
    <a class="font-medium text-ink underline underline-offset-4" href="/guides/temp-email-for-game-signups">temp email for game signups</a>,
    <a class="font-medium text-ink underline underline-offset-4" href="/burner-numbers">burner numbers</a>,
    and
    <a class="font-medium text-ink underline underline-offset-4" href="/guides/burner-sms-for-game-signups">burner SMS for game signups</a>.
    Comparisons:
    <a class="font-medium text-ink underline underline-offset-4" href="/compare/loginscout-vs-proton-pass">vs Proton Pass</a>
    and
    <a class="font-medium text-ink underline underline-offset-4" href="/compare/loginscout-vs-temp-mail">vs public temp-mail</a>.
    Still stuck? Visit
    <a class="font-medium text-ink underline underline-offset-4" href="/contact">Contact us</a>
    or message
    <a class="font-medium text-ink underline underline-offset-4" href="https://www.instagram.com/login_scout" target="_blank" rel="noopener noreferrer">@login_scout</a>.
  </p>
</MarketingDocScreen>
