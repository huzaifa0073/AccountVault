<script>
  export let heading = 'Without the vault, and with it';
  export let intro = '';
  export let withoutTitle = 'Without LoginScout';
  export let withoutBody = '';
  /** @type {string[]} */
  export let withoutItems = [];
  export let withTitle = 'With LoginScout';
  export let withBody = '';
  /** @type {string[]} */
  export let withItems = [];
</script>

<section class="border-t border-[var(--color-line)] py-16 md:py-20">
  <div class="mx-auto max-w-6xl px-5">
    <h2 class="max-w-3xl text-[clamp(1.45rem,2.4vw,1.85rem)] font-semibold tracking-[-0.03em] text-ink">{heading}</h2>
    {#if intro}
      <p class="mt-4 max-w-2xl text-[16px] leading-relaxed text-ink-2">{intro}</p>
    {/if}
    <div class="mt-8 grid gap-4 lg:grid-cols-2">
      <article class="rounded-[18px] border border-[var(--color-line)] bg-[var(--color-paper)] p-6">
        <h3 class="text-[18px] font-semibold tracking-[-0.03em] text-ink">{withoutTitle}</h3>
        {#if withoutBody}
          <p class="mt-2 text-[15px] leading-relaxed text-mute">{withoutBody}</p>
        {/if}
        <ul class="mt-4 grid gap-2.5">
          {#each withoutItems as item}
            <li class="flex gap-2.5 text-[15px] leading-relaxed text-ink-2">
              <span class="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--color-mute-2)]" aria-hidden="true"></span>
              <span>{item}</span>
            </li>
          {/each}
        </ul>
      </article>
      <article class="rounded-[18px] border border-[var(--color-line)] bg-[var(--color-paper-2)] p-6">
        <h3 class="text-[18px] font-semibold tracking-[-0.03em] text-ink">{withTitle}</h3>
        {#if withBody}
          <p class="mt-2 text-[15px] leading-relaxed text-mute">{withBody}</p>
        {/if}
        <ul class="mt-4 grid gap-2.5">
          {#each withItems as item}
            <li class="flex gap-2.5 text-[15px] leading-relaxed text-ink-2">
              <span class="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--color-accent)]" aria-hidden="true"></span>
              <span>{item}</span>
            </li>
          {/each}
        </ul>
      </article>
    </div>
  </div>
</section>
