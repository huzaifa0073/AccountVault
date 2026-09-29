<script>
  import Button from '../Button.svelte';

  export let kicker = '';
  export let title = '';
  export let lede = '';
  export let supporting = '';
  export let primaryCta = '';
  export let primaryHref = '/signup';
  export let secondaryCta = '';
  export let secondaryHref = '';
  export let note = '';
</script>

<section class="border-b border-[var(--color-line)] bg-[var(--color-paper)]">
  <div
    class="mx-auto grid max-w-6xl items-center gap-10 px-5 pb-14 pt-10 md:pb-20 md:pt-16 {$$slots.visual
      ? 'lg:grid-cols-[minmax(0,1.08fr)_minmax(280px,0.92fr)]'
      : ''}"
  >
    <div class="min-w-0 max-w-2xl">
      {#if kicker}
        <p class="text-[12px] font-medium uppercase tracking-[0.14em] text-mute">{kicker}</p>
      {/if}
      <h1
        class="mt-3 text-[clamp(1.85rem,3.6vw,2.75rem)] font-semibold leading-[1.08] tracking-[-0.035em] text-ink"
      >
        {title}
      </h1>
      {#if supporting}
        <p class="mt-4 text-[15px] leading-relaxed text-ink-2">{supporting}</p>
      {/if}
      {#if lede}
        <p class="mt-4 max-w-xl text-[17px] leading-relaxed text-mute sm:text-[18px]">{lede}</p>
      {/if}
      <div class="mt-8 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
        {#if primaryCta}
          <Button size="lg" href={primaryHref} class="w-full sm:w-auto">{primaryCta}</Button>
        {/if}
        {#if secondaryCta && secondaryHref}
          <Button variant="secondary" size="lg" href={secondaryHref} class="w-full sm:w-auto">{secondaryCta}</Button>
        {/if}
      </div>
      {#if note}
        <p class="mt-4 max-w-xl text-[13px] leading-relaxed text-mute">{note}</p>
      {/if}
    </div>
    {#if $$slots.visual}
      <div class="min-w-0">
        <slot name="visual" />
      </div>
    {/if}
  </div>
</section>
