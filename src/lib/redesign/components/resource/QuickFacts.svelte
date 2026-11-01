<script>
  export let heading = 'Quick facts';
  export let intro = '';
  export let id = 'quick-facts';
  /** @type {{ label: string, value: string, source?: string }[]} */
  export let rows = [];
</script>

{#if rows.length}
  <section {id} class="scroll-mt-24 border-b border-[var(--color-line)] py-14 md:py-16">
    <div class="mx-auto max-w-3xl px-5">
      <h2 class="text-[clamp(1.45rem,2.4vw,1.85rem)] font-semibold tracking-[-0.03em] text-ink">{heading}</h2>
      {#if intro}
        <p class="mt-4 text-[16px] leading-[1.75] text-ink-2">{intro}</p>
      {/if}
      <dl class="mt-8 overflow-hidden rounded-[18px] border border-[var(--color-line)] bg-[var(--color-paper)]">
        {#each rows as row, i}
          <div
            class="grid gap-1 px-5 py-4 sm:grid-cols-[minmax(0,0.38fr)_minmax(0,1fr)] sm:gap-6 {i > 0
              ? 'border-t border-[var(--color-line)]'
              : ''}"
          >
            <dt class="text-[14px] font-semibold tracking-[-0.01em] text-ink">{row.label}</dt>
            <dd class="text-[15px] leading-relaxed text-ink-2">
              {row.value}
              {#if row.source}
                <a
                  class="ml-1 whitespace-nowrap text-[13px] text-mute underline decoration-[var(--color-line)] underline-offset-4 hover:text-ink"
                  href={row.source}
                  rel="noopener">Source</a
                >
              {/if}
            </dd>
          </div>
        {/each}
      </dl>
    </div>
  </section>
{/if}
