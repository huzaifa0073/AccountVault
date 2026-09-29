<script>
  import Breadcrumbs from '../components/Breadcrumbs.svelte';
  import LandingFooter from '../components/LandingFooter.svelte';
  import LandingHeader from '../components/LandingHeader.svelte';

  export let kicker = '';
  export let title = '';
  export let lede = '';
  /** @type {{ href: string, name: string }[]} */
  export let breadcrumbs = [];
</script>

<div class="min-h-[100dvh] bg-[var(--color-paper)] text-ink">
  <LandingHeader />
  <Breadcrumbs items={breadcrumbs} />

  <main class="mx-auto max-w-2xl px-5 py-14 md:py-20">
    {#if kicker}
      <p class="text-[12px] font-medium uppercase tracking-[0.14em] text-mute">{kicker}</p>
    {/if}
    <h1 class="mt-3 text-[clamp(1.7rem,3vw,2.4rem)] font-semibold tracking-[-0.035em] text-ink">{title}</h1>
    {#if lede}
      <p class="mt-4 text-[16px] leading-relaxed text-mute">{lede}</p>
    {/if}
    <div class="mt-10 grid gap-5 text-[15px] leading-[1.7] text-ink-2">
      <slot />
    </div>
  </main>

  <LandingFooter />
</div>
