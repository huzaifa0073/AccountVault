<script>
  import Button from '$redesign/components/Button.svelte';
  import Breadcrumbs from '$redesign/components/Breadcrumbs.svelte';
  import LandingFooter from '$redesign/components/LandingFooter.svelte';
  import LandingHeader from '$redesign/components/LandingHeader.svelte';
  import Seo from '$redesign/components/Seo.svelte';
  import { corePages } from '$redesign/core-pages.js';
  import { canonicalUrl, faqJsonLd, organizationJsonLd } from '$lib/seo.js';
  import { androidApp, androidAppLinks } from '../../app/android-app-mode.js';

  const page = corePages.faq;
  const crumbs = page.breadcrumbs;
  // The Android app leaves out marketing pages like Pricing (Google Play rules).
  $: related = androidAppLinks(page.related, $androidApp);
  // It also leaves out answers about things it does not show, like burner numbers.
  $: faqs = $androidApp ? page.faqs.filter((f) => !f.appHidden) : page.faqs;
</script>

<Seo
  title={page.metaTitle}
  description={page.description}
  path={page.path}
  jsonLd={[organizationJsonLd(), faqJsonLd(page.faqs, canonicalUrl(page.path))]}
  breadcrumbs={crumbs}
/>

<div class="min-h-[100dvh] bg-[var(--color-paper)] text-ink">
  <LandingHeader />
  <Breadcrumbs items={crumbs} />

  <section class="mx-auto max-w-3xl px-5 pb-8 pt-10">
    <p class="text-[12px] font-medium uppercase tracking-[0.14em] text-mute">{page.kicker}</p>
    <h1 class="mt-3 text-[clamp(1.7rem,3vw,2.4rem)] font-semibold tracking-[-0.035em]">{page.title}</h1>
    <p class="mt-4 text-[17px] leading-relaxed text-mute">{page.lede}</p>
  </section>

  <section class="mx-auto max-w-3xl px-5 pb-16">
    <dl class="grid gap-8">
      {#each faqs as item}
        <div>
          <dt class="text-[17px] font-semibold tracking-[-0.03em]">{item.question}</dt>
          <dd class="mt-2 text-[15px] leading-relaxed text-mute">{($androidApp && item.appAnswer) || item.answer}</dd>
        </div>
      {/each}
    </dl>
    <div class="mt-10 flex flex-wrap gap-3">
      <Button href="/signup">Create a free vault</Button>
      <Button variant="secondary" href="/help">Help Center</Button>
    </div>
    <nav class="mt-8 flex flex-wrap gap-4 text-[14px] text-mute" aria-label="Related">
      {#each related as link}
        <a class="underline underline-offset-4 hover:text-ink" href={link.href}>{link.label}</a>
      {/each}
    </nav>
  </section>

  <LandingFooter />
</div>
