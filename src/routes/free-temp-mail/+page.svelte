<script>
  import Breadcrumbs from '$redesign/components/Breadcrumbs.svelte';
  import Button from '$redesign/components/Button.svelte';
  import FreeTempMailTool from '$redesign/components/FreeTempMailTool.svelte';
  import LandingFooter from '$redesign/components/LandingFooter.svelte';
  import LandingHeader from '$redesign/components/LandingHeader.svelte';
  import Seo from '$redesign/components/Seo.svelte';
  import { canonicalUrl, faqJsonLd, organizationJsonLd } from '$lib/seo.js';

  const path = '/free-temp-mail';
  const crumbs = [
    { href: '/', name: 'Home' },
    { href: '/free-tools', name: 'Free tools' },
    { href: path, name: 'Free temp mail' }
  ];

  const compare = [
    { label: 'Inboxes', free: '1 per day', premium: 'A new address when you need one' },
    { label: 'How long it receives', free: '15 minutes', premium: 'Kept as long as you want' },
    { label: 'Emails you can read', free: 'The first one', premium: 'Every email' },
    { label: 'Keep the address', free: 'No', premium: 'Yes, saved next to the login' },
    { label: 'Send and reply', free: 'No', premium: 'Yes' },
    { label: 'Burner SMS numbers', free: 'No', premium: '1 a month' }
  ];

  const faqs = [
    {
      question: 'Is this temp mail really free?',
      answer:
        'Yes. You get one free inbox per day with no signup. It receives email for 15 minutes and shows the first message in full. Premium keeps the address in your vault and shows every email it gets.'
    },
    {
      question: 'Why can I only read the first email?',
      answer:
        'The free inbox is a sample for quick verification codes. Later emails still arrive, but they stay locked until you upgrade, so you can see who sent them.'
    },
    {
      question: 'Can I keep my free temp email address?',
      answer:
        'Yes, with Premium. Press “Keep email permanent”, upgrade, and the address moves into your vault with its mail. You have 24 hours after it expires to do this.'
    },
    {
      question: 'Can I send email from the free inbox?',
      answer: 'No. Free inboxes are receive-only. Premium inboxes can send and reply.'
    },
    {
      question: 'Should I use temp mail for my main game account?',
      answer:
        'No. Use a real inbox you will keep for accounts you care about, like your Epic, Steam, or Rockstar login. Temp mail is for low-stakes signups.'
    }
  ];

  const title = 'Free Temp Mail Generator: Disposable Email With Inbox | LoginScout';
  const description =
    'Generate a free temporary email address with a real inbox in one click. Catch a verification code within 15 minutes, no signup, then keep it with Premium.';
</script>

<Seo
  {title}
  {description}
  {path}
  jsonLd={[organizationJsonLd(), faqJsonLd(faqs, canonicalUrl(path))]}
  breadcrumbs={crumbs}
/>

<div class="min-h-[100dvh] bg-[var(--color-paper)] text-ink">
  <LandingHeader />
  <Breadcrumbs items={crumbs} />

  <main>
    <section class="border-b border-[var(--color-line)]">
      <div class="mx-auto max-w-3xl px-5 pb-14 pt-12 md:pb-20 md:pt-16">
        <p class="text-[12px] font-medium uppercase tracking-[0.14em] text-mute">Free temp mail</p>
        <h1 class="mt-3 text-[clamp(1.85rem,3.6vw,2.6rem)] font-semibold leading-[1.08] tracking-[-0.035em] text-ink">
          Free temp mail: a disposable inbox in one click
        </h1>
        <p class="mt-5 text-[18px] leading-relaxed text-mute">
          Need a quick verification code without handing out your real email? Get a free LoginScout address, catch the
          code, and move on. Want to keep it? Premium makes it permanent.
        </p>
        <div class="mt-8">
          <FreeTempMailTool />
        </div>
      </div>
    </section>

    <section class="border-b border-[var(--color-line)] bg-[var(--color-paper-2)] py-16 md:py-20">
      <div class="mx-auto max-w-3xl px-5">
        <h2 class="text-[clamp(1.45rem,2.4vw,1.85rem)] font-semibold tracking-[-0.03em] text-ink">Free inbox vs Premium</h2>
        <div class="mt-8 overflow-x-auto">
          <table class="w-full min-w-[480px] border-collapse text-left text-[14px]">
            <caption class="sr-only">Free temp mail compared with LoginScout Premium</caption>
            <thead>
              <tr class="border-b border-[var(--color-line)] text-[12px] uppercase tracking-[0.12em] text-mute">
                <th class="py-3 pr-4 font-medium" scope="col">Feature</th>
                <th class="py-3 pr-4 font-medium" scope="col">Free inbox</th>
                <th class="py-3 font-medium" scope="col">Premium</th>
              </tr>
            </thead>
            <tbody>
              {#each compare as row}
                <tr class="border-b border-[var(--color-line)] align-top">
                  <th class="py-4 pr-4 font-semibold text-ink" scope="row">{row.label}</th>
                  <td class="py-4 pr-4 text-mute">{row.free}</td>
                  <td class="py-4 text-ink-2">{row.premium}</td>
                </tr>
              {/each}
            </tbody>
          </table>
        </div>
        <div class="mt-8 flex flex-wrap gap-3">
          <Button href="/pricing">See Premium pricing</Button>
          <Button variant="secondary" href="/temporary-email">How permanent temp mail works</Button>
        </div>
      </div>
    </section>

    <section class="border-b border-[var(--color-line)] py-16 md:py-20">
      <div class="mx-auto grid max-w-3xl gap-4 px-5">
        <h2 class="text-[clamp(1.45rem,2.4vw,1.85rem)] font-semibold tracking-[-0.03em] text-ink">When temp mail is a good idea</h2>
        <p class="text-[16px] leading-[1.75] text-ink-2">
          Temp mail is great for a free trial, a newsletter gate, a one-off download, or a game you only want to try.
          It keeps spam out of your real inbox and your main address out of another company’s database.
        </p>
        <p class="text-[16px] leading-[1.75] text-ink-2">
          It is the wrong tool for an account you will keep. If you lose the inbox, you lose password resets. For your
          main Steam, Epic, Riot, or Rockstar login, use a real email and save it in a LoginScout vault.
        </p>
        <nav class="mt-2 flex flex-wrap gap-4 text-[14px] text-mute" aria-label="Related reading">
          <a class="underline decoration-[var(--color-line)] underline-offset-4 hover:text-ink" href="/guides/temp-email-for-game-signups"
            >Temp email for game signups</a
          >
          <a class="underline decoration-[var(--color-line)] underline-offset-4 hover:text-ink" href="/compare/loginscout-vs-temp-mail"
            >LoginScout vs public temp-mail</a
          >
          <a class="underline decoration-[var(--color-line)] underline-offset-4 hover:text-ink" href="/burner-numbers">Burner numbers for SMS</a>
        </nav>
      </div>
    </section>

    <section class="bg-[var(--color-paper-2)] py-16 md:py-20">
      <div class="mx-auto max-w-3xl px-5">
        <h2 class="text-[clamp(1.45rem,2.4vw,1.85rem)] font-semibold tracking-[-0.03em] text-ink">Free temp mail questions</h2>
        <dl class="mt-10 grid gap-8">
          {#each faqs as item}
            <div>
              <dt class="text-[17px] font-semibold tracking-[-0.03em] text-ink">{item.question}</dt>
              <dd class="mt-2 text-[15px] leading-relaxed text-mute">{item.answer}</dd>
            </div>
          {/each}
        </dl>
      </div>
    </section>
  </main>

  <LandingFooter />
</div>
