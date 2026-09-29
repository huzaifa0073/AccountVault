<script>
  export let heading = 'Questions people ask';
  /** @type {{ question: string, answer: string }[]} */
  export let items = [];
</script>

<section class="border-t border-[var(--color-line)] bg-[var(--color-paper-2)] py-16 md:py-20">
  <div class="mx-auto max-w-3xl px-5">
    <h2 class="text-[clamp(1.45rem,2.4vw,1.85rem)] font-semibold tracking-[-0.03em] text-ink">{heading}</h2>
    <div class="mt-8 grid gap-3">
      {#each items as item, i}
        <details class="resource-card group rounded-[16px] border border-[var(--color-line)] bg-[var(--color-paper)]" open={i === 0}>
          <summary
            class="flex min-h-12 cursor-pointer list-none items-center justify-between gap-4 px-5 py-4 text-[16px] font-semibold tracking-[-0.03em] text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-focus)]"
          >
            <span>{item.question}</span>
            <span class="faq-chevron shrink-0 text-mute" aria-hidden="true">
              <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                <path d="M4 6.5 8 10.5 12 6.5" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" />
              </svg>
            </span>
          </summary>
          <p class="px-5 pb-5 text-[15px] leading-relaxed text-mute">{item.answer}</p>
        </details>
      {/each}
    </div>
  </div>
</section>

<style>
  summary::-webkit-details-marker {
    display: none;
  }

  .faq-chevron {
    transition: transform 160ms ease;
  }

  details[open] .faq-chevron {
    transform: rotate(180deg);
  }

  @media (prefers-reduced-motion: reduce) {
    .faq-chevron {
      transition: none;
    }
  }
</style>
