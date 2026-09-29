<script>
  import Breadcrumbs from '$redesign/components/Breadcrumbs.svelte';
  import LandingFooter from '$redesign/components/LandingFooter.svelte';
  import LandingHeader from '$redesign/components/LandingHeader.svelte';
  import Seo from '$redesign/components/Seo.svelte';
  import { glossaryTerms } from '$redesign/glossary-terms.js';
  import { SITE_URL, canonicalUrl, organizationJsonLd } from '$lib/seo.js';

  const crumbs = [
    { href: '/', name: 'Home' },
    { href: '/glossary', name: 'Glossary' }
  ];

  const definedTermSet = {
    '@context': 'https://schema.org',
    '@type': 'DefinedTermSet',
    name: 'LoginScout glossary',
    url: canonicalUrl('/glossary'),
    hasDefinedTerm: glossaryTerms.map((item) => ({
      '@type': 'DefinedTerm',
      name: item.term,
      description: item.definition,
      url: `${SITE_URL}/glossary#${item.id}`
    }))
  };
</script>

<Seo
  title="Glossary — vault, temp email, and TOTP terms | LoginScout"
  description="Definitions for LoginScout terms: account library, temporary email, burner number, TOTP, PIN vault, and LoginScout vs login scout."
  path="/glossary"
  jsonLd={[organizationJsonLd(), definedTermSet]}
  breadcrumbs={crumbs}
/>

<div class="min-h-[100dvh] bg-[var(--color-paper)] text-ink">
  <LandingHeader />
  <Breadcrumbs items={crumbs} />

  <main class="mx-auto max-w-3xl px-5 py-12 md:py-16">
    <p class="text-[12px] font-medium uppercase tracking-[0.14em] text-mute">Glossary</p>
    <h1 class="mt-3 text-[clamp(1.75rem,3vw,2.5rem)] font-semibold tracking-[-0.035em]">Words we actually use</h1>
    <p class="mt-4 text-[17px] text-mute">
      One page of definitions so we do not ship a thin URL for every synonym.
    </p>

    <dl class="mt-12 grid gap-10">
      {#each glossaryTerms as item}
        <div id={item.id}>
          <dt class="text-[18px] font-semibold tracking-[-0.03em]">{item.term}</dt>
          <dd class="mt-2 text-[15px] leading-relaxed text-ink-2">{item.definition}</dd>
          {#if item.href}
            <p class="mt-2 text-[14px]">
              <a class="underline underline-offset-4" href={item.href}>{item.linkLabel}</a>
            </p>
          {/if}
        </div>
      {/each}
    </dl>
  </main>

  <LandingFooter />
</div>
