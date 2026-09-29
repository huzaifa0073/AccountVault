<script>
  import Breadcrumbs from '$redesign/components/Breadcrumbs.svelte';
  import LandingFooter from '$redesign/components/LandingFooter.svelte';
  import LandingHeader from '$redesign/components/LandingHeader.svelte';
  import Seo from '$redesign/components/Seo.svelte';
  import ValueComparison from '$redesign/components/ValueComparison.svelte';
  import { compareHub } from '$redesign/compare-data.js';
  import { canonicalUrl, faqJsonLd, itemListJsonLd, organizationJsonLd } from '$lib/seo.js';

  const crumbs = [
    { href: '/', name: 'Home' },
    { href: '/compare', name: 'Compare' }
  ];
</script>

<Seo
  title={compareHub.metaTitle}
  description={compareHub.description}
  path="/compare"
  jsonLd={[
    organizationJsonLd(),
    itemListJsonLd({
      name: 'LoginScout comparisons',
      description: compareHub.description,
      path: '/compare',
      items: compareHub.links
    }),
    faqJsonLd(compareHub.faqs, canonicalUrl('/compare'))
  ]}
  pageType="CollectionPage"
  breadcrumbs={crumbs}
/>

<div class="min-h-[100dvh] bg-[var(--color-paper)] text-ink">
  <LandingHeader />
  <Breadcrumbs items={crumbs} />

  <main class="mx-auto max-w-3xl px-5 py-12 md:py-16">
    <p class="text-[12px] font-medium uppercase tracking-[0.14em] text-mute">Compare</p>
    <h1 class="mt-3 text-[clamp(1.75rem,3vw,2.5rem)] font-semibold tracking-[-0.035em]">
      {compareHub.title}
    </h1>
    <p class="mt-4 text-[17px] leading-relaxed text-mute">{compareHub.intro}</p>
    <p class="mt-4 text-[16px] leading-relaxed text-ink-2">{compareHub.whoThisIsFor}</p>
    <p class="mt-4 text-[16px] leading-relaxed text-ink-2">{compareHub.howToRead}</p>
    <p class="mt-4 text-[16px] leading-relaxed text-ink-2">
      The reusable inbox itself is
      <a class="underline underline-offset-4 hover:text-ink" href="/temporary-email">permanent temp mail</a>.
      This hub compares tools. It is not a second product URL, and it does not replace the game-signup guide.
    </p>

    <div class="mt-10">
      <ValueComparison />
    </div>

    <h2 class="mt-12 text-[20px] font-semibold tracking-[-0.04em]">Comparisons</h2>
    <ul class="mt-6 grid gap-4">
      {#each compareHub.links as item}
        <li class="rounded-[16px] border border-[var(--color-line)] p-5">
          <a class="text-[18px] font-semibold tracking-[-0.03em] hover:underline" href={item.href}>{item.title}</a>
          <p class="mt-2 text-[14px] text-mute">{item.body}</p>
        </li>
      {/each}
    </ul>

    <h2 class="mt-12 text-[20px] font-semibold tracking-[-0.04em]">Questions people ask</h2>
    <dl class="mt-6 grid gap-6">
      {#each compareHub.faqs as item}
        <div>
          <dt class="font-semibold text-ink">{item.question}</dt>
          <dd class="mt-2 text-mute">{item.answer}</dd>
        </div>
      {/each}
    </dl>

    <h2 class="mt-12 text-[20px] font-semibold tracking-[-0.04em]">Related guides</h2>
    <nav class="mt-6 flex flex-wrap gap-4 text-[14px] text-mute" aria-label="Related">
      {#each compareHub.related as link}
        <a class="underline underline-offset-4 hover:text-ink" href={link.href}>{link.label}</a>
      {/each}
    </nav>
  </main>

  <LandingFooter />
</div>
