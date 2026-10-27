<script>
  import Breadcrumbs from '../Breadcrumbs.svelte';
  import Button from '../Button.svelte';
  import LandingFooter from '../LandingFooter.svelte';
  import LandingHeader from '../LandingHeader.svelte';
  import Seo from '../Seo.svelte';
  import { IconArrowRight } from '../../icons.js';
  import { FREE_TOOLS_HUB, ogImageFor, relatedTools } from '$lib/free-tools/tool-pages.js';
  import { canonicalUrl, faqJsonLd, organizationJsonLd, webApplicationJsonLd } from '$lib/seo.js';

  /** @type {import('$lib/free-tools/tool-pages.js').ToolPage} */
  export let page;
  export let kicker = '';
  export let heading = '';
  export let lede = '';
  /** @type {{ question: string, answer: string }[]} */
  export let faqs = [];
  export let faqHeading = '';

  $: crumbs = [
    { href: '/', name: 'Home' },
    { href: FREE_TOOLS_HUB.path, name: FREE_TOOLS_HUB.name },
    { href: page.path, name: page.name }
  ];
  $: related = relatedTools(page.path).slice(0, 6);
  $: jsonLd = [
    organizationJsonLd(),
    webApplicationJsonLd({ path: page.path, name: page.name, description: page.description, category: page.category }),
    ...(faqs.length ? [faqJsonLd(faqs, canonicalUrl(page.path))] : [])
  ];
</script>

<Seo
  title={page.metaTitle}
  description={page.description}
  path={page.path}
  image={ogImageFor(page.path)}
  {jsonLd}
  breadcrumbs={crumbs}
/>

<div class="min-h-[100dvh] bg-[var(--color-paper)] text-ink">
  <LandingHeader />
  <Breadcrumbs items={crumbs} />

  <main>
    <section class="border-b border-[var(--color-line)]">
      <div class="mx-auto max-w-3xl px-5 pb-14 pt-12 md:pb-20 md:pt-16">
        <p class="text-[12px] font-medium uppercase tracking-[0.14em] text-mute">{kicker}</p>
        <h1 class="mt-3 text-[clamp(2.1rem,5vw,3.4rem)] font-semibold leading-[1.05] tracking-[-0.05em] text-ink">
          {heading}
        </h1>
        <p class="mt-5 text-[18px] leading-relaxed text-mute">{lede}</p>
        <div class="mt-8">
          <slot name="tool" />
        </div>
      </div>
    </section>

    <div class="tool-content">
      <slot />
    </div>

    {#if faqs.length}
      <section class="border-b border-[var(--color-line)] bg-[var(--color-paper-2)] py-16 md:py-20">
        <div class="mx-auto max-w-3xl px-5">
          <h2 class="text-[clamp(1.6rem,3vw,2.2rem)] font-semibold tracking-[-0.04em] text-ink">
            {faqHeading || `${page.name} questions`}
          </h2>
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
    {/if}

    <section class="border-b border-[var(--color-line)] py-16 md:py-20">
      <div class="mx-auto max-w-3xl px-5">
        <h2 class="text-[clamp(1.6rem,3vw,2.2rem)] font-semibold tracking-[-0.04em] text-ink">More free tools</h2>
        <ul class="mt-8 grid gap-3 sm:grid-cols-2">
          {#each related as tool}
            <li>
              <a
                href={tool.path}
                class="group flex h-full items-start justify-between gap-3 rounded-[16px] border border-[var(--color-line)] bg-[var(--color-paper-2)] p-4 transition-colors hover:border-[var(--color-mute-2)]"
              >
                <span>
                  <span class="block text-[15px] font-semibold tracking-[-0.02em] text-ink">{tool.name}</span>
                  <span class="mt-1 block text-[13px] leading-relaxed text-mute">{tool.short}</span>
                </span>
                <IconArrowRight size={16} stroke={1.9} class="mt-1 shrink-0 text-mute transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
              </a>
            </li>
          {/each}
        </ul>
        <p class="mt-6 text-[14px] text-mute">
          <a class="underline decoration-[var(--color-line)] underline-offset-4 hover:text-ink" href={FREE_TOOLS_HUB.path}>See all free tools</a>
        </p>
      </div>
    </section>

    <section class="bg-[var(--color-paper-2)] py-16 md:py-20">
      <div class="mx-auto max-w-3xl px-5">
        <h2 class="text-[clamp(1.6rem,3vw,2.2rem)] font-semibold tracking-[-0.04em] text-ink">Keep the login, not just the idea</h2>
        <p class="mt-4 text-[16px] leading-[1.75] text-ink-2">
          LoginScout is a private vault for gaming logins. Keep every Steam, Epic, Roblox, and Riot account with its password,
          2FA backup codes, and recovery notes, encrypted on your device. Free for 5 accounts.
        </p>
        <div class="mt-8 flex flex-wrap gap-3">
          <Button href="/signup">Create free vault</Button>
          <Button variant="secondary" href="/gaming-password-manager">Why gamers use a vault</Button>
        </div>
      </div>
    </section>
  </main>

  <LandingFooter />
</div>

<style>
  .tool-content :global(.tool-section) {
    border-bottom: 1px solid var(--color-line);
    padding-block: 4rem;
  }
  .tool-content :global(.tool-section.alt) {
    background: var(--color-paper-2);
  }
  .tool-content :global(.tool-section > div) {
    margin-inline: auto;
    max-width: 48rem;
    padding-inline: 1.25rem;
    display: grid;
    gap: 1rem;
  }
  .tool-content :global(.tool-section h2) {
    font-size: clamp(1.6rem, 3vw, 2.2rem);
    font-weight: 600;
    letter-spacing: -0.04em;
    line-height: 1.1;
    color: var(--color-ink);
  }
  .tool-content :global(.tool-section h3) {
    margin-top: 0.75rem;
    font-size: 18px;
    font-weight: 600;
    letter-spacing: -0.02em;
    color: var(--color-ink);
  }
  .tool-content :global(.tool-section p),
  .tool-content :global(.tool-section li) {
    font-size: 16px;
    line-height: 1.75;
    color: var(--color-ink-2);
  }
  .tool-content :global(.tool-section ul),
  .tool-content :global(.tool-section ol) {
    display: grid;
    gap: 0.5rem;
    padding-left: 1.25rem;
  }
  .tool-content :global(.tool-section ul) {
    list-style: disc;
  }
  .tool-content :global(.tool-section ol) {
    list-style: decimal;
  }
  .tool-content :global(.tool-section a) {
    text-decoration: underline;
    text-decoration-color: var(--color-line);
    text-underline-offset: 4px;
  }
  .tool-content :global(.tool-section a:hover) {
    color: var(--color-ink);
  }
  .tool-content :global(.tool-table-wrap) {
    overflow-x: auto;
  }
  .tool-content :global(.tool-table) {
    width: 100%;
    min-width: 520px;
    border-collapse: collapse;
    text-align: left;
    font-size: 14px;
  }
  .tool-content :global(.tool-table th),
  .tool-content :global(.tool-table td) {
    border-bottom: 1px solid var(--color-line);
    padding: 0.75rem 0.75rem 0.75rem 0;
    vertical-align: top;
  }
  .tool-content :global(.tool-table thead th) {
    font-size: 12px;
    font-weight: 500;
    letter-spacing: 0.08em;
    text-transform: uppercase;
    color: var(--color-mute);
  }
  .tool-content :global(.tool-table tbody th) {
    font-weight: 600;
    color: var(--color-ink);
  }
  .tool-content :global(.tool-table td) {
    color: var(--color-ink-2);
  }
  @media (min-width: 768px) {
    .tool-content :global(.tool-section) {
      padding-block: 5rem;
    }
  }
</style>
