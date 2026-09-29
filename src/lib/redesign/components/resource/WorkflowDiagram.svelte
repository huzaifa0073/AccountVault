<script>
  /** @type {{ label: string, detail: string }[]} */
  export let steps = [];
  export let heading = 'From signup to a saved card';
  export let intro = '';
</script>

<section class="border-b border-[var(--color-line)] bg-[var(--color-paper-2)] py-16 md:py-20" aria-labelledby="signup-workflow-title">
  <div class="mx-auto max-w-6xl px-5">
    <h2 id="signup-workflow-title" class="max-w-3xl text-[clamp(1.45rem,2.4vw,1.85rem)] font-semibold tracking-[-0.03em] text-ink">
      {heading}
    </h2>
    {#if intro}
      <p class="mt-4 max-w-2xl text-[16px] leading-relaxed text-ink-2">{intro}</p>
    {/if}
    <ol class="workflow" aria-label={heading}>
      {#each steps as step, i}
        <li class="workflow-item">
          <span class="workflow-index">{i + 1}</span>
          <span class="min-w-0">
            <span class="block text-[15px] font-semibold tracking-[-0.02em] text-ink">{step.label}</span>
            <span class="mt-1 block text-[13px] leading-snug text-mute">{step.detail}</span>
          </span>
        </li>
      {/each}
    </ol>
  </div>
</section>

<style>
  .workflow {
    display: grid;
    gap: 10px;
    margin-top: 28px;
  }

  .workflow-item {
    display: flex;
    align-items: flex-start;
    gap: 12px;
    min-width: 0;
    padding: 14px 14px 14px 12px;
    border: 1px solid var(--color-line);
    border-radius: 16px;
    background: var(--color-paper);
  }

  .workflow-index {
    display: flex;
    width: 28px;
    height: 28px;
    flex: none;
    align-items: center;
    justify-content: center;
    border-radius: 999px;
    background: color-mix(in oklab, var(--color-accent) 16%, var(--color-paper));
    color: var(--color-ink);
    font-size: 12px;
    font-weight: 700;
  }

  @media (min-width: 768px) {
    .workflow {
      grid-template-columns: repeat(3, minmax(0, 1fr));
    }
  }

  @media (min-width: 1100px) {
    .workflow {
      grid-template-columns: repeat(6, minmax(0, 1fr));
      gap: 12px;
    }
  }
</style>
