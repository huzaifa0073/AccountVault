<script>
  import Button from '../components/Button.svelte';
  import Breadcrumbs from '../components/Breadcrumbs.svelte';
  import LandingFooter from '../components/LandingFooter.svelte';
  import LandingHeader from '../components/LandingHeader.svelte';
  import Seo from '../components/Seo.svelte';
  import { compareHub, compareRows } from '../compare-data.js';
  import { canonicalUrl, faqJsonLd, organizationJsonLd } from '$lib/seo.js';

  /** @type {(typeof import('../compare-data.js').comparePages)[string]} */
  export let page;

  $: rows = page.rows || compareRows;
  $: officialLinks = page.competitorLinks || (page.competitorUrl
    ? [{ label: page.competitor, href: page.competitorUrl }]
    : []);
  $: faqs = page.faqs || [
    {
      question: `Is LoginScout a replacement for ${page.competitor}?`,
      answer: `No. ${page.competitor} is a general password manager. LoginScout is a web vault for gaming and service logins plus optional Premium temp mail and burner SMS. Use ${page.competitor} (or another manager) for banks if that is what you already trust.`
    },
    {
      question: `Who publishes ${page.competitor} pricing?`,
      answer: `${page.competitor} does. We do not copy their prices here because they change. Open their official site.`
    }
  ];
  $: choiceHeading = page.choiceHeading || 'How to choose';
  $: choiceParagraphs = page.choiceParagraphs || [
    `Keep ${page.competitor} (or Bitwarden, or another manager you already audit) for money and identity. Use LoginScout when the missing pieces are a gaming library, TOTP next to the launcher login, and — on Premium — a disposable inbox or SMS line for a signup you own.`,
    `LoginScout will not auto-fill the ${page.competitor} browser extension’s job. Do not migrate a bank login here as a “better” vault without understanding the encryption mode you picked.`
  ];
  $: crumbs = [
    { href: '/', name: 'Home' },
    { href: '/compare', name: 'Compare' },
    { href: page.path, name: page.title }
  ];
  $: siblingCompares = compareHub.links.filter((link) => link.href !== page.path);
</script>

<Seo
  title={page.metaTitle}
  description={page.description}
  path={page.path}
  jsonLd={[organizationJsonLd(), faqJsonLd(faqs, canonicalUrl(page.path))]}
  breadcrumbs={crumbs}
/>

<div class="min-h-[100dvh] bg-[var(--color-paper)] text-ink">
  <LandingHeader />
  <Breadcrumbs items={crumbs} />

  <main id="main-content">
  <section class="mx-auto max-w-6xl px-5 pb-10 pt-8">
    <p class="text-[12px] font-medium uppercase tracking-[0.14em] text-mute">Compare</p>
    <h1 class="mt-3 max-w-4xl text-[clamp(1.75rem,3vw,2.5rem)] font-semibold tracking-[-0.035em]">{page.title}</h1>
    <p class="mt-4 max-w-2xl text-[17px] leading-relaxed text-mute">{page.lede}</p>
    {#if officialLinks.length}
      <p class="mt-3 text-[14px] text-mute">
        Official {officialLinks.length > 1 ? 'sites' : `${page.competitor} site`}:
        {#each officialLinks as link, i}
          {#if i > 0}<span class="px-1">·</span>{/if}
          <a class="underline underline-offset-4 hover:text-ink" href={link.href} rel="noopener noreferrer" target="_blank"
            >{link.label}</a
          >
        {/each}
      </p>
    {/if}
  </section>

  <section class="border-y border-[var(--color-line)] py-12">
    <div class="mx-auto max-w-6xl overflow-x-auto px-5">
      <table class="min-w-[640px] w-full border-collapse text-left text-[14px]">
        <caption class="sr-only">{page.title} feature comparison</caption>
        <thead>
          <tr class="border-b border-[var(--color-line)] text-[12px] uppercase tracking-[0.12em] text-mute">
            <th class="py-3 pr-4 font-medium">Topic</th>
            <th class="py-3 pr-4 font-medium">LoginScout</th>
            <th class="py-3 font-medium">{page.competitor}</th>
          </tr>
        </thead>
        <tbody>
          {#each rows as row}
            <tr class="border-b border-[var(--color-line)] align-top">
              <th class="py-4 pr-4 font-semibold text-ink">{row.label}</th>
              <td class="py-4 pr-4 text-ink-2">{row.loginscout}</td>
              <td class="py-4 text-mute">{row.other}</td>
            </tr>
          {/each}
        </tbody>
      </table>
    </div>
  </section>

  <section class="mx-auto max-w-3xl px-5 py-16">
    {#if page.sections?.length}
      {#each page.sections as section}
        <section class="mb-12">
          <h2 class="text-[22px] font-semibold tracking-[-0.04em]">{section.heading}</h2>
          {#each section.paragraphs as paragraph}
            <p class="mt-4 text-[16px] leading-relaxed text-ink-2">{paragraph}</p>
          {/each}
          {#if section.links?.length}
            <nav class="mt-4 flex flex-wrap gap-4 text-[14px] text-mute" aria-label="Related reading">
              {#each section.links as link}
                <a class="underline decoration-[var(--color-line)] underline-offset-4 hover:text-ink" href={link.href}
                  >{link.label}</a
                >
              {/each}
            </nav>
          {/if}
        </section>
      {/each}
    {/if}
    <h2 class="text-[22px] font-semibold tracking-[-0.04em]">{choiceHeading}</h2>
    {#each choiceParagraphs as paragraph}
      <p class="mt-4 text-[16px] leading-relaxed text-ink-2">{paragraph}</p>
    {/each}
    <dl class="mt-10 grid gap-6">
      {#each faqs as item}
        <div>
          <dt class="font-semibold text-ink">{item.question}</dt>
          <dd class="mt-2 text-mute">{item.answer}</dd>
        </div>
      {/each}
    </dl>
    <div class="mt-10 flex flex-wrap gap-3">
      <Button href="/signup">Create a free vault</Button>
      <Button variant="secondary" href="/pricing">LoginScout pricing</Button>
      <Button variant="secondary" href="/guides/organize-gaming-alt-accounts">Organize gaming alts</Button>
      <Button variant="secondary" href="/guides/temp-email-for-game-signups">Temp email for signups</Button>
      <Button variant="secondary" href="/guides/burner-sms-for-game-signups">Burner SMS for signups</Button>
      <Button variant="secondary" href="/compare">All comparisons</Button>
    </div>
    {#if siblingCompares.length}
      <nav class="mt-8 flex flex-wrap gap-4 text-[14px] text-mute" aria-label="Other comparisons">
        {#each siblingCompares as link}
          <a class="underline underline-offset-4 hover:text-ink" href={link.href}>{link.title}</a>
        {/each}
      </nav>
    {/if}
  </section>
  </main>

  <LandingFooter />
</div>
