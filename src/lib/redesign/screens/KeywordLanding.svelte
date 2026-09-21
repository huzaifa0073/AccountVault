<script>
  import Button from '../components/Button.svelte';
  import LandingFooter from '../components/LandingFooter.svelte';
  import LandingHeader from '../components/LandingHeader.svelte';
  import Seo from '../components/Seo.svelte';
  import Breadcrumbs from '../components/Breadcrumbs.svelte';
  import { canonicalUrl, faqJsonLd, howToJsonLd, organizationJsonLd } from '$lib/seo.js';

  /** @type {(typeof import('../seo-pages.js').keywordPages)[string]} */
  export let page;

  $: howTo = page.howTo
    ? howToJsonLd({
        name: page.howTo.name || page.title,
        description: page.howTo.description || page.description,
        steps: page.steps,
        path: page.path,
        image: page.ogImage || page.image
      })
    : null;
  $: jsonLd = [
    organizationJsonLd(),
    faqJsonLd(page.faqs, canonicalUrl(page.path)),
    ...(howTo ? [howTo] : [])
  ];
  $: stepsHeading = page.stepsHeading || page.howTo?.name || 'How it works';
  $: benefitsHeading = page.benefitsHeading || 'Why keep it in a vault';
  $: leadBlocks = page.howTo ? ['steps', 'benefits'] : ['benefits', 'steps'];
  $: crumbs = page.breadcrumbs || (page.howTo
    ? [
        { href: '/', name: 'Home' },
        { href: '/guides', name: 'Guides' },
        { href: page.path, name: page.kicker || page.title }
      ]
    : [
        { href: '/', name: 'Home' },
        { href: '/resources', name: 'Resources' },
        { href: page.path, name: page.kicker || page.title }
      ]);
</script>

<Seo
  title={page.metaTitle}
  description={page.description}
  path={page.path}
  image={page.ogImage || page.image}
  {jsonLd}
  breadcrumbs={crumbs}
/>

<div class="min-h-[100dvh] bg-[var(--color-paper)] text-ink">
  <LandingHeader />
  <Breadcrumbs items={crumbs} />

  <section class="border-b border-[var(--color-line)] bg-[var(--color-paper)]">
    <div class="mx-auto max-w-6xl px-5 pb-14 pt-12 md:pb-20 md:pt-16">
      <p class="text-[12px] font-medium uppercase tracking-[0.14em] text-mute">{page.kicker}</p>
      <h1
        class="mt-3 max-w-4xl text-[clamp(2.1rem,5vw,3.6rem)] font-semibold leading-[1.05] tracking-[-0.05em] text-ink"
      >
        {page.title}
      </h1>
      <p class="mt-5 max-w-2xl text-[18px] leading-relaxed text-mute">{page.lede}</p>
      <div class="mt-8 flex flex-wrap items-center gap-3">
        <Button size="lg" href={page.primaryHref}>{page.primaryCta}</Button>
        <Button variant="secondary" size="lg" href={page.secondaryHref}>{page.secondaryCta}</Button>
      </div>
    </div>
  </section>

  {#each leadBlocks as block}
    {#if block === 'benefits'}
      <section class="border-b border-[var(--color-line)] bg-[var(--color-paper-2)] py-16 md:py-20">
        <div class="mx-auto max-w-6xl px-5">
          <h2 class="text-[clamp(1.6rem,3vw,2.2rem)] font-semibold tracking-[-0.04em] text-ink">
            {benefitsHeading}
          </h2>
          <div class="mt-10 grid gap-4 md:grid-cols-2">
            {#each page.benefits as item}
              <div class="rounded-[18px] border border-[var(--color-line)] bg-[var(--color-paper)] p-6">
                <h3 class="text-[17px] font-semibold tracking-[-0.03em] text-ink">{item.title}</h3>
                <p class="mt-2 text-[15px] leading-relaxed text-mute">{item.body}</p>
              </div>
            {/each}
          </div>
        </div>
      </section>
    {:else}
      <section id="how-to" class="border-b border-[var(--color-line)] py-16 md:py-20">
        <div class="mx-auto max-w-6xl px-5">
          <h2 class="text-[clamp(1.6rem,3vw,2.2rem)] font-semibold tracking-[-0.04em] text-ink">
            {stepsHeading}
          </h2>
          <ol class={page.howTo ? 'mx-auto mt-10 grid max-w-3xl gap-4' : 'mt-10 grid gap-4 md:grid-cols-3'}>
            {#each page.steps as step, i}
              <li
                id="step-{i + 1}"
                class="rounded-[18px] border border-[var(--color-line)] bg-[var(--color-paper)] p-6"
              >
                <p class="text-[12px] font-medium uppercase tracking-[0.12em] text-mute">Step {i + 1}</p>
                <h3 class="mt-2 text-[17px] font-semibold tracking-[-0.03em] text-ink">{step.title}</h3>
                <p class="mt-2 text-[15px] leading-relaxed text-mute">{step.body}</p>
              </li>
            {/each}
          </ol>
        </div>
      </section>
    {/if}
  {/each}

  {#if page.checklist?.length}
    <section id="checklist" class="scroll-mt-24 border-t border-[var(--color-line)] bg-[var(--color-paper-2)] py-16 md:py-20">
      <div class="mx-auto max-w-3xl px-5">
        <h2 class="text-[clamp(1.6rem,3vw,2.2rem)] font-semibold tracking-[-0.04em] text-ink">
          {page.checklistHeading || 'Checklist'}
        </h2>
        {#if page.checklistIntro}
          <p class="mt-4 text-[16px] leading-[1.75] text-ink-2">{page.checklistIntro}</p>
        {/if}
        <ol class="mt-8 grid gap-3">
          {#each page.checklist as item, i}
            <li class="rounded-[16px] border border-[var(--color-line)] bg-[var(--color-paper)] p-5">
              <p class="text-[12px] font-medium uppercase tracking-[0.12em] text-mute">
                {i + 1 < 10 ? `0${i + 1}` : i + 1}
              </p>
              <h3 class="mt-1 text-[17px] font-semibold tracking-[-0.03em] text-ink">{item.title}</h3>
              <p class="mt-2 text-[15px] leading-relaxed text-mute">{item.body}</p>
            </li>
          {/each}
        </ol>
        {#if page.planSplit?.length}
          <h3 class="mt-10 text-[18px] font-semibold tracking-[-0.03em] text-ink">
            {page.planSplitHeading || 'Free vs Premium'}
          </h3>
          <div class="mt-4 grid gap-4 md:grid-cols-2">
            {#each page.planSplit as plan}
              <div class="rounded-[16px] border border-[var(--color-line)] bg-[var(--color-paper)] p-5">
                <p class="text-[16px] font-semibold tracking-[-0.03em] text-ink">{plan.title}</p>
                <p class="mt-2 text-[15px] leading-relaxed text-mute">{plan.body}</p>
              </div>
            {/each}
          </div>
          <div class="mt-6 flex flex-wrap gap-3">
            <Button href="/signup">Create a free vault</Button>
            <Button variant="secondary" href="/pricing">See pricing</Button>
          </div>
        {/if}
      </div>
    </section>
  {/if}

  {#if page.contrasts?.length}
    <section class="border-t border-[var(--color-line)] py-16 md:py-20">
      <div class="mx-auto max-w-6xl px-5">
        <h2 class="text-[clamp(1.6rem,3vw,2.2rem)] font-semibold tracking-[-0.04em] text-ink">
          {page.contrastsHeading || 'How it compares'}
        </h2>
        <div class="mt-8 overflow-x-auto">
          <table class="min-w-[640px] w-full border-collapse text-left text-[14px]">
            <caption class="sr-only">{page.contrastsHeading || 'Comparison'}</caption>
            <thead>
              <tr class="border-b border-[var(--color-line)] text-[12px] uppercase tracking-[0.12em] text-mute">
                <th class="py-3 pr-4 font-medium">Topic</th>
                <th class="py-3 pr-4 font-medium">LoginScout Premium</th>
                <th class="py-3 font-medium">{page.contrastsOther || 'The other option'}</th>
              </tr>
            </thead>
            <tbody>
              {#each page.contrasts as row}
                <tr class="border-b border-[var(--color-line)] align-top">
                  <th class="py-4 pr-4 font-semibold text-ink">{row.label}</th>
                  <td class="py-4 pr-4 text-ink-2">{row.ours}</td>
                  <td class="py-4 text-mute">{row.theirs}</td>
                </tr>
              {/each}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  {/if}

  {#each page.sections as section}
    <section class="border-t border-[var(--color-line)] py-16 md:py-20">
      <div class="mx-auto max-w-3xl px-5">
        <h2 class="text-[clamp(1.6rem,3vw,2.2rem)] font-semibold tracking-[-0.04em] text-ink">
          {section.heading}
        </h2>
        <div class="mt-6 grid gap-4">
          {#each section.paragraphs as paragraph}
            <p class="text-[16px] leading-[1.75] text-ink-2">{paragraph}</p>
          {/each}
        </div>
        {#if section.links?.length}
          <nav class="mt-6 flex flex-wrap gap-4 text-[14px] text-mute" aria-label="Related reading">
            {#each section.links as link}
              <a class="underline decoration-[var(--color-line)] underline-offset-4 hover:text-ink" href={link.href}
                >{link.label}</a
              >
            {/each}
          </nav>
        {/if}
      </div>
    </section>
  {/each}

  <section class="border-t border-[var(--color-line)] bg-[var(--color-paper-2)] py-16 md:py-20">
    <div class="mx-auto max-w-3xl px-5">
      <h2 class="text-[clamp(1.6rem,3vw,2.2rem)] font-semibold tracking-[-0.04em] text-ink">
        Questions people ask
      </h2>
      <dl class="mt-10 grid gap-8">
        {#each page.faqs as item}
          <div>
            <dt class="text-[17px] font-semibold tracking-[-0.03em] text-ink">{item.question}</dt>
            <dd class="mt-2 text-[15px] leading-relaxed text-mute">{item.answer}</dd>
          </div>
        {/each}
      </dl>
    </div>
  </section>

  <section class="border-t border-[var(--color-line)] py-16">
    <div class="mx-auto max-w-6xl px-5">
      <div
        class="flex flex-col items-start justify-between gap-6 rounded-[22px] border border-[var(--color-line)] bg-[var(--color-paper-2)] px-6 py-8 md:flex-row md:items-center md:px-10"
      >
        <div class="max-w-xl">
          <h2 class="text-[22px] font-semibold tracking-[-0.04em] text-ink">
            {page.closingTitle || 'Keep the identity with the login.'}
          </h2>
          <p class="mt-2 text-[15px] text-mute">
            {page.closingBody ||
              'Create a free vault, then upgrade for a private temp mailbox and burner numbers when the library grows.'}
          </p>
        </div>
        <div class="flex flex-wrap gap-3">
          <Button href={page.closingPrimaryHref || '/signup'}>{page.closingPrimaryCta || 'Create free vault'}</Button>
          <Button variant="secondary" href={page.closingSecondaryHref || '/pricing'}
            >{page.closingSecondaryCta || 'See pricing'}</Button
          >
        </div>
      </div>
      <nav class="mt-8 flex flex-wrap gap-4 text-[14px] text-mute" aria-label="Related">
        {#each page.related as link}
          <a class="underline decoration-[var(--color-line)] underline-offset-4 hover:text-ink" href={link.href}
            >{link.label}</a
          >
        {/each}
      </nav>
    </div>
  </section>

  <LandingFooter />
</div>
