<script>
  import '../components/resource/resource.css';
  import BottomCTA from '../components/resource/BottomCTA.svelte';
  import Button from '../components/Button.svelte';
  import FAQ from '../components/resource/FAQ.svelte';
  import FeatureGrid from '../components/resource/FeatureGrid.svelte';
  import LandingFooter from '../components/LandingFooter.svelte';
  import LandingHeader from '../components/LandingHeader.svelte';
  import RelatedGuides from '../components/resource/RelatedGuides.svelte';
  import ResourceHero from '../components/resource/ResourceHero.svelte';
  import Seo from '../components/Seo.svelte';
  import Breadcrumbs from '../components/Breadcrumbs.svelte';
  import StepGuide from '../components/resource/StepGuide.svelte';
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

<div class="resource-page min-h-[100dvh] overflow-x-clip bg-[var(--color-paper)] text-ink">
  <LandingHeader />
  <Breadcrumbs items={crumbs} />

  <ResourceHero
    kicker={page.kicker}
    title={page.title}
    lede={page.lede}
    primaryCta={page.primaryCta}
    primaryHref={page.primaryHref}
    secondaryCta={page.secondaryCta}
    secondaryHref={page.secondaryHref}
  />

  {#each leadBlocks as block}
    {#if block === 'benefits'}
      <FeatureGrid heading={benefitsHeading} items={page.benefits} tone="muted" />
    {:else}
      <StepGuide heading={stepsHeading} steps={page.steps} stacked={Boolean(page.howTo)} />
    {/if}
  {/each}

  {#if page.checklist?.length}
    <section id="checklist" class="scroll-mt-24 border-t border-[var(--color-line)] bg-[var(--color-paper-2)] py-16 md:py-20">
      <div class="mx-auto max-w-3xl px-5">
        <h2 class="text-[clamp(1.45rem,2.4vw,1.85rem)] font-semibold tracking-[-0.03em] text-ink">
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
        <h2 class="text-[clamp(1.45rem,2.4vw,1.85rem)] font-semibold tracking-[-0.03em] text-ink">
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
        <h2 class="text-[clamp(1.45rem,2.4vw,1.85rem)] font-semibold tracking-[-0.03em] text-ink">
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

  <FAQ items={page.faqs} />
  <RelatedGuides links={page.related} />
  <BottomCTA
    title={page.closingTitle || 'Keep the identity with the login.'}
    body={page.closingBody ||
      'Create a free vault, then upgrade for a private temp mailbox and burner numbers when the library grows.'}
    primaryCta={page.closingPrimaryCta || 'Create free vault'}
    primaryHref={page.closingPrimaryHref || '/signup'}
    secondaryCta={page.closingSecondaryCta || 'See pricing'}
    secondaryHref={page.closingSecondaryHref || '/pricing'}
  />

  <LandingFooter />
</div>
