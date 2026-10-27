<script>
  import Seo from '$redesign/components/Seo.svelte';
  import MarketingDocScreen from '$redesign/screens/MarketingDocScreen.svelte';
  import { canonicalUrl, faqJsonLd } from '$lib/seo.js';
  import { androidApp } from '../../app/android-app-mode.js';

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
        'Yes. Your vault is encrypted on your device with AES-256-GCM before it is saved to your account. It is not zero-knowledge: we store a check value made from your username and 4-digit PIN, and Google convenience mode stores a vault key on our servers for that Google session. 2FA codes and quick notes are saved only on this device.'
    },
    {
      question: 'What is Premium for?',
      answer:
        'Premium raises your account limit and unlocks a private vault-tied disposable inbox and burner numbers. Free still stores notes, authenticator codes, and the recovery email you save on each card. Plans and prices are on the pricing page.',
      /** Android app (Google Play): no pointer to plans or prices. */
      appAnswer:
        'Premium raises your account limit and unlocks a private vault-tied disposable inbox. Free still stores notes, authenticator codes, and the recovery email you save on each card.'
    },
    {
      question: 'Does Free include a LoginScout-issued temp inbox?',
      answer:
        'No. A LoginScout-issued disposable inbox is Premium. Free can store the recovery email you already have — including a Proton alias or a public temp-mail address — on the library card.'
    },
    {
      question: 'How does temporary email work in LoginScout?',
      answer:
        'Premium vaults can create a disposable inbox for sign-ups. Verification messages land next to the saved password so you are not hunting through a public temp-mail site. See the temporary email page and the temp email for game signups guide.',
      /** Android app: those pages are not in the app. */
      appAnswer:
        'Premium vaults can create a disposable inbox for sign-ups. Verification messages land next to the saved password so you are not hunting through a public temp-mail site.'
    },
    {
      question: 'How do burner numbers work?',
      answer:
        'When a site wants SMS, Premium can buy a short-lived line through 5sim and show the text in your vault. That is for accounts you own — not spam or stolen logins.',
      /** Android app: burner numbers are not in the app (Google Play rules). */
      appHidden: true
    },
    {
      question: 'Is this an account generator?',
      answer:
        'LoginScout is a signup kit and a vault: passwords, disposable email, optional SMS, and storage. It does not create or sell Steam, Fortnite, or streaming accounts.',
      appAnswer:
        'LoginScout is a signup kit and a vault: passwords, disposable email, and storage. It does not create or sell Steam, Fortnite, or streaming accounts.'
    },
    {
      question: 'Is LoginScout a replacement for Proton Pass or Guerrilla Mail?',
      answer:
        'No. Proton Pass is a general password manager with hide-my-email aliases. Guerrilla Mail and Temp-Mail.org are public dumps. LoginScout is a gaming vault; only Premium issues a private inbox. See the compare pages.',
      /** Android app: the compare pages are not in the app. */
      appAnswer:
        'No. Proton Pass is a general password manager with hide-my-email aliases. Guerrilla Mail and Temp-Mail.org are public dumps. LoginScout is a gaming vault; only Premium issues a private inbox.'
    },
    {
      question: 'How do I delete my account?',
      answer:
        'Sign in, open Settings, then Vault data, and press Delete account. It is deleted right away. If you cannot sign in, email huz@loginscout.com. If you sign in with Google or another provider, send it from that email address. For username + PIN accounts, include your username, and we may ask a few questions to check it is yours before we delete it. We reply and finish within 30 days. The Delete account page (loginscout.com/delete-account) lists what we delete and what we keep.'
    }
  ];

  // The Android app leaves out answers about things it does not show (Google Play rules).
  $: shownFaqs = $androidApp ? faqs.filter((f) => !f.appHidden) : faqs;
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
    {#each shownFaqs as item}
      <div>
        <dt class="text-[18px] font-semibold tracking-[-0.03em] text-ink">{item.question}</dt>
        <dd class="mt-2">{($androidApp && item.appAnswer) || item.answer}</dd>
      </div>
    {/each}
  </dl>

  <h2 class="mt-4 text-[18px] font-semibold tracking-[-0.03em] text-ink">Where to go next</h2>
  {#if $androidApp}
    <!-- Android app: only pages the app shows, no pricing (Google Play rules). -->
    <p>
      More answers are in the
      <a class="font-medium text-ink underline underline-offset-4" href="/faq">FAQ</a>.
      Still stuck? Visit
      <a class="font-medium text-ink underline underline-offset-4" href="/contact">Contact us</a>
      or message
      <a class="font-medium text-ink underline underline-offset-4" href="https://www.instagram.com/login_scout" target="_blank" rel="noopener noreferrer">@login_scout</a>.
    </p>
  {:else}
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
  {/if}
</MarketingDocScreen>
