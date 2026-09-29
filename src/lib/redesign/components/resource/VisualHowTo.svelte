<script>
  import Button from '../Button.svelte';

  export let heading = 'How it works';
  export let id = 'how-it-works';
  export let intro = '';
  /** @type {{ title: string, body: string, caption?: string, annotation?: string }[]} */
  export let steps = [];
  export let ctaLabel = '';
  export let ctaHref = '/signup';
</script>

<section {id} class="scroll-mt-24 border-b border-[var(--color-line)] py-16 md:py-20">
  <div class="mx-auto max-w-6xl px-5">
    <h2 class="max-w-3xl text-[clamp(1.45rem,2.4vw,1.85rem)] font-semibold tracking-[-0.03em] text-ink">{heading}</h2>
    {#if intro}
      <p class="mt-4 max-w-2xl text-[16px] leading-relaxed text-ink-2">{intro}</p>
    {/if}
    <ol class="mt-10 grid gap-12">
      {#each steps as step, i}
        <li id="step-{i + 1}" class="resource-step grid items-center gap-6 lg:grid-cols-2 lg:gap-10">
          <div class="min-w-0 {i % 2 === 1 ? 'lg:order-2' : ''}">
            <p class="text-[12px] font-medium uppercase tracking-[0.12em] text-mute">Step {i + 1}</p>
            <h3 class="mt-2 text-[clamp(1.35rem,2vw,1.7rem)] font-semibold tracking-[-0.04em] text-ink">{step.title}</h3>
            <p class="mt-3 max-w-xl text-[15px] leading-relaxed text-mute">{step.body}</p>
          </div>
          <div class="min-w-0 {i % 2 === 1 ? 'lg:order-1' : ''}">
            <slot name="visual" {step} index={i} />
          </div>
        </li>
      {/each}
    </ol>
    {#if ctaLabel}
      <div class="mt-12 flex flex-col gap-3 sm:flex-row">
        <Button size="lg" href={ctaHref} class="w-full sm:w-auto">{ctaLabel}</Button>
      </div>
    {/if}
  </div>
</section>
