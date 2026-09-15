<script>
  import Breadcrumbs from '$redesign/components/Breadcrumbs.svelte';
  import LandingFooter from '$redesign/components/LandingFooter.svelte';
  import LandingHeader from '$redesign/components/LandingHeader.svelte';
  import Seo from '$redesign/components/Seo.svelte';
  import { compareHub } from '$redesign/compare-data.js';
  import { organizationJsonLd } from '$lib/seo.js';

  const crumbs = [
    { href: '/', name: 'Home' },
    { href: '/compare', name: 'Compare' }
  ];
</script>

<Seo
  title="Compare LoginScout vs password managers"
  description="Balanced comparisons of LoginScout vs general password managers. No invented competitor prices. LoginScout is a gaming login library, not a browser autofill suite."
  path="/compare"
  jsonLd={organizationJsonLd()}
  breadcrumbs={crumbs}
/>

<div class="min-h-[100dvh] bg-[var(--color-paper)] text-ink">
  <LandingHeader />
  <Breadcrumbs items={crumbs} />

  <main class="mx-auto max-w-3xl px-5 py-12 md:py-16">
    <p class="text-[12px] font-medium uppercase tracking-[0.14em] text-mute">Compare</p>
    <h1 class="mt-3 text-[clamp(2rem,4vw,3.2rem)] font-semibold tracking-[-0.05em]">
      LoginScout next to password managers
    </h1>
    <p class="mt-4 text-[17px] leading-relaxed text-mute">{compareHub.intro}</p>
    <p class="mt-4 text-[16px] leading-relaxed text-ink-2">{compareHub.whoThisIsFor}</p>
    <p class="mt-4 text-[16px] leading-relaxed text-ink-2">{compareHub.howToRead}</p>

    <h2 class="mt-12 text-[20px] font-semibold tracking-[-0.04em]">Comparisons</h2>
    <ul class="mt-6 grid gap-4">
      {#each compareHub.links as item}
        <li class="rounded-[16px] border border-[var(--color-line)] p-5">
          <a class="text-[18px] font-semibold tracking-[-0.03em] hover:underline" href={item.href}>{item.title}</a>
          <p class="mt-2 text-[14px] text-mute">{item.body}</p>
        </li>
      {/each}
    </ul>

    <h2 class="mt-12 text-[20px] font-semibold tracking-[-0.04em]">Related guides</h2>
    <nav class="mt-6 flex flex-wrap gap-4 text-[14px] text-mute" aria-label="Related">
      {#each compareHub.related as link}
        <a class="underline underline-offset-4 hover:text-ink" href={link.href}>{link.label}</a>
      {/each}
    </nav>
  </main>

  <LandingFooter />
</div>
