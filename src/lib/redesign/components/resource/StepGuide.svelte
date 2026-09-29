<script>
  export let heading = 'How it works';
  export let id = 'how-to';
  /** @type {{ title: string, body: string }[]} */
  export let steps = [];
  export let stacked = false;
</script>

<section {id} class="scroll-mt-24 border-b border-[var(--color-line)] py-16 md:py-20">
  <div class="mx-auto max-w-6xl px-5">
    <h2 class="text-[clamp(1.45rem,2.4vw,1.85rem)] font-semibold tracking-[-0.03em] text-ink">{heading}</h2>
    <ol class={stacked ? 'mx-auto mt-10 grid max-w-3xl gap-4' : 'mt-10 grid gap-4 md:grid-cols-3'}>
      {#each steps as step, i}
        <li
          id="step-{i + 1}"
          class="resource-step rounded-[18px] border border-[var(--color-line)] bg-[var(--color-paper)] p-6"
        >
          <p class="text-[12px] font-medium uppercase tracking-[0.12em] text-mute">Step {i + 1}</p>
          <h3 class="mt-2 text-[17px] font-semibold tracking-[-0.03em] text-ink">{step.title}</h3>
          <p class="mt-2 text-[15px] leading-relaxed text-mute">{step.body}</p>
        </li>
      {/each}
    </ol>
  </div>
</section>
