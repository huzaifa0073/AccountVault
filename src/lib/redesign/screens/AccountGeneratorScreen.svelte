<script>
  import '../components/resource/resource.css';
  import AccountBuilderDemo from '../components/resource/AccountBuilderDemo.svelte';
  import BottomCTA from '../components/resource/BottomCTA.svelte';
  import Breadcrumbs from '../components/Breadcrumbs.svelte';
  import ComparisonSection from '../components/resource/ComparisonSection.svelte';
  import FAQ from '../components/resource/FAQ.svelte';
  import FeatureGrid from '../components/resource/FeatureGrid.svelte';
  import LandingFooter from '../components/LandingFooter.svelte';
  import LandingHeader from '../components/LandingHeader.svelte';
  import ProductScreenshot from '../components/resource/ProductScreenshot.svelte';
  import RelatedGuides from '../components/resource/RelatedGuides.svelte';
  import ResourceHero from '../components/resource/ResourceHero.svelte';
  import SavedAccountPreview from '../components/resource/SavedAccountPreview.svelte';
  import Seo from '../components/Seo.svelte';
  import SignupStepVisuals from '../components/resource/SignupStepVisuals.svelte';
  import VisualHowTo from '../components/resource/VisualHowTo.svelte';
  import WorkflowDiagram from '../components/resource/WorkflowDiagram.svelte';
  import { IconCheck, IconX } from '../icons.js';
  import { keywordPages } from '../seo-pages.js';
  import { canonicalUrl, faqJsonLd, howToJsonLd, organizationJsonLd } from '$lib/seo.js';

  const page = keywordPages['account-generator'];

  const walkthrough = [
    {
      title: 'Create the account card',
      body: 'Add the platform, generate a password, and name the account so you can search it later.',
      caption: 'Platform, username, and generate on the password field: the same controls as a new vault card.',
      annotation: 'Account card'
    },
    {
      title: 'Use a private email',
      body: 'Copy a private @loginscout.com address into the signup form on the real site. Issued LoginScout inboxes are Premium. Free can still store an email you already have.',
      caption: 'Copy the LoginScout address into the site’s email field.',
      annotation: 'Temp mail'
    },
    {
      title: 'Catch the verification',
      body: 'Use temp mail for the email field and a burner number only if the site requires SMS. Catch codes in the vault. Burner numbers are a Premium quota, and some sites reject virtual numbers.',
      caption: 'A Temp Mail code, and a burner line only when the form asks for SMS.',
      annotation: 'Verification'
    },
    {
      title: 'Save everything together',
      body: 'If the service offers authenticator setup, save the secret in LoginScout MFA. Put recovery codes in notes. That is how you avoid lockouts.',
      caption: 'Username, private email, masked password, and MFA on one saved card.',
      annotation: 'Saved card'
    }
  ];

  const features = [
    {
      icon: 'mail',
      title: 'Private email',
      body: 'Premium issues a disposable inbox on @loginscout.com and files it on the card. Free does not issue a LoginScout mailbox. It can still store an address you already use.'
    },
    {
      icon: 'key',
      title: 'Strong passwords',
      body: 'Generate a password in the vault, save it encrypted on this device, and copy it when the launcher asks again in six months.'
    },
    {
      icon: 'phone',
      title: 'SMS verification',
      body: 'Temp mail and burner numbers cover the two fields that leak your real identity. Use them for accounts you own. Burner numbers are a Premium quota. Some sites block virtual numbers, and LoginScout cannot force a site to accept one.'
    },
    {
      icon: 'shield',
      title: 'MFA',
      body: 'Save an authenticator secret in LoginScout MFA and copy the code when the service asks. Recovery codes belong in notes on the same card.'
    },
    {
      icon: 'lock',
      title: 'Account vault',
      body: 'Username, generated password, disposable inbox, and phone (if you need SMS) sit on a single library card instead of four apps.'
    }
  ];

  const workflow = [
    { label: 'Signup', detail: 'On the real platform' },
    { label: 'Private email', detail: 'Premium inbox' },
    { label: 'Password', detail: 'Generated in the vault' },
    { label: 'Verification', detail: 'Email, or SMS if required' },
    { label: 'MFA', detail: 'Authenticator on the card' },
    { label: 'Saved', detail: 'One searchable login' }
  ];

  const does = [
    'Generates a password and stores the login you create',
    'Issues a private inbox and optional burner number on Premium',
    'Keeps authenticator codes and recovery notes with that card'
  ];

  const doesNot = [
    'Does not sell, farm, or generate Steam, Fortnite, Google, or Netflix accounts',
    'Does not provide stolen or shared credentials',
    'Does not bypass a platform’s rules, bans, or identity checks'
  ];

  const crumbs = [
    { href: '/', name: 'Home' },
    { href: '/resources', name: 'Resources' },
    { href: page.path, name: page.kicker }
  ];

  const jsonLd = [
    organizationJsonLd(),
    faqJsonLd(page.faqs, canonicalUrl(page.path)),
    howToJsonLd({
      name: 'How to create a signup and save it in LoginScout',
      description: page.description,
      steps: walkthrough,
      path: page.path,
      image: page.ogImage || page.image
    })
  ];
</script>

<Seo
  title={page.metaTitle}
  description={page.description}
  path={page.path}
  image={page.ogImage || page.image}
  {jsonLd}
  breadcrumbs={crumbs}
/>

<div class="resource-page min-h-[100dvh] overflow-x-clip bg-[var(--color-paper)] text-ink">
  <LandingHeader />
  <Breadcrumbs items={crumbs} />
  <main id="main-content">

  <ResourceHero
    kicker="Account generator"
    title="Create the pieces. Keep the account."
    supporting={page.title}
    lede="Generate a strong password, use a private LoginScout inbox, handle verification when required, and save everything together."
    primaryCta="Create free vault"
    primaryHref={page.primaryHref}
    secondaryCta="See how it works"
    secondaryHref="#how-it-works"
    note="Free starts with passwords, notes, and authenticator codes. A LoginScout-issued inbox and burner SMS are Premium."
  >
    <svelte:fragment slot="visual">
      <ProductScreenshot
        glow
        annotation="Saved securely"
        caption="Example Fortnite card in LoginScout. You create the Epic account yourself. The vault keeps the username, private email, password, and MFA."
      >
        <SavedAccountPreview secure showMfa tempMailHref="/temporary-email" password="N7kQ2pLm9sR4wX8cYd3h" />
      </ProductScreenshot>
    </svelte:fragment>
  </ResourceHero>

  <WorkflowDiagram
    heading="From signup to a saved card"
    intro="You still create the account on the real service. LoginScout keeps the pieces you would otherwise scatter."
    steps={workflow}
  />

  <VisualHowTo
    id="how-it-works"
    heading="How it works"
    intro="Four steps. The account is created on the platform. LoginScout stores what you need to get back in."
    steps={walkthrough}
    ctaLabel="Create my first account"
    ctaHref={page.primaryHref}
  >
    <svelte:fragment slot="visual" let:step let:index>
      <ProductScreenshot annotation={step.annotation} caption={step.caption}>
        <SignupStepVisuals {index} />
      </ProductScreenshot>
    </svelte:fragment>
  </VisualHowTo>

  <section id="demo" class="scroll-mt-24 border-b border-[var(--color-line)] bg-[var(--color-paper-2)] py-16 md:py-20">
    <div class="mx-auto max-w-6xl px-5">
      <h2 class="max-w-3xl text-[clamp(1.45rem,2.4vw,1.85rem)] font-semibold tracking-[-0.03em] text-ink">
        Build an account
      </h2>
      <p class="mt-4 max-w-2xl text-[16px] leading-relaxed text-ink-2">
        Pick a platform, name the login, generate a private email and a password, and preview the card. This does not
        create a real account.
      </p>
      <div class="mt-8">
        <AccountBuilderDemo />
      </div>
    </div>
  </section>

  <FeatureGrid
    heading="Everything you need for a new login"
    intro="Passwords, notes, and authenticator codes start on the free vault. A LoginScout-issued inbox and burner SMS are Premium."
    items={features}
  />

  <ComparisonSection
    heading="Scattered tools, or one account card"
    intro="A password in one place, an inbox in another, and a code in a third is how alts get lost. This compares the workflow, not other companies."
    withoutTitle="Without LoginScout"
    withoutBody="The signup works until you need it again."
    withoutItems={[
      'A generated password left in a separate tab',
      'An inbox on a different site',
      'A phone number you cannot match to the login later',
      'Recovery codes in a note that is easy to lose'
    ]}
    withTitle="With LoginScout"
    withBody="The pieces sit on one library card you can search."
    withItems={[
      'Platform, username, email, and password together',
      'The private inbox linked from that card',
      'MFA and recovery notes stored with the login',
      'A library that still finds the account months later'
    ]}
  />

  <section class="border-t border-[var(--color-line)] bg-[var(--color-paper-2)] py-16 md:py-20">
    <div class="mx-auto max-w-6xl px-5">
      <h2 class="max-w-3xl text-[clamp(1.45rem,2.4vw,1.85rem)] font-semibold tracking-[-0.03em] text-ink">
        What LoginScout does and does not do
      </h2>
      <p class="mt-4 max-w-2xl text-[16px] leading-relaxed text-ink-2">
        LoginScout does not generate, buy, or sell Steam, Fortnite, or Google accounts. It stores logins you create and
        are allowed to use.
      </p>
      <div class="mt-8 grid gap-4 lg:grid-cols-2">
        <article class="rounded-[18px] border border-[var(--color-line)] bg-[var(--color-paper)] p-6">
          <h3 class="text-[18px] font-semibold tracking-[-0.03em] text-ink">What LoginScout does</h3>
          <ul class="mt-4 grid gap-3">
            {#each does as item}
              <li class="flex gap-2.5 text-[15px] leading-relaxed text-ink-2">
                <IconCheck size={16} stroke={1.8} class="mt-0.5 shrink-0 text-ok" />
                <span>{item}</span>
              </li>
            {/each}
          </ul>
        </article>
        <article class="rounded-[18px] border border-[var(--color-line)] bg-[var(--color-paper)] p-6">
          <h3 class="text-[18px] font-semibold tracking-[-0.03em] text-ink">What LoginScout does not do</h3>
          <ul class="mt-4 grid gap-3">
            {#each doesNot as item}
              <li class="flex gap-2.5 text-[15px] leading-relaxed text-ink-2">
                <IconX size={16} stroke={1.8} class="mt-0.5 shrink-0 text-danger" />
                <span>{item}</span>
              </li>
            {/each}
          </ul>
        </article>
      </div>
    </div>
  </section>

  {#each page.sections as section, index}
    <section class="border-t border-[var(--color-line)] py-16 md:py-20">
      <div class="mx-auto max-w-3xl px-5">
        <h2 class="text-[clamp(1.45rem,2.4vw,1.85rem)] font-semibold tracking-[-0.03em] text-ink">{section.heading}</h2>
        <div class="mt-6 grid gap-4">
          {#if index === 0}
            <p class="text-[16px] leading-[1.75] text-ink-2">{page.lede}</p>
          {/if}
          {#each section.paragraphs as paragraph}
            <p class="text-[16px] leading-[1.75] text-ink-2">{paragraph}</p>
          {/each}
        </div>
      </div>
    </section>
  {/each}

  <FAQ items={page.faqs} />
  <RelatedGuides links={page.related} />
  <BottomCTA
    title="Save the next signup in one place."
    body="Create a free vault, then upgrade for a private temp mailbox and burner numbers when the library grows."
    primaryCta="Create free vault"
    primaryHref={page.primaryHref}
    secondaryCta="See pricing"
    secondaryHref="/pricing"
  />
  </main>
  <LandingFooter />
</div>
