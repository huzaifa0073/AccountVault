<script>
  /** 0 (very weak) to 4 (very strong). */
  export let score = 0;
  export let label = '';
  export let detail = '';
  /** Grey the bar out (e.g. nothing typed yet). */
  export let empty = false;

  $: tone = score <= 1 ? 'var(--color-danger)' : score === 2 ? 'var(--color-warn)' : 'var(--color-ok)';
</script>

<div>
  <div class="grid grid-cols-5 gap-1.5" aria-hidden="true">
    {#each [0, 1, 2, 3, 4] as step}
      <span
        class="h-1.5 rounded-full transition-colors duration-200"
        style="background: {!empty && step <= score ? tone : 'var(--color-line)'}"
      ></span>
    {/each}
  </div>
  <p class="mt-2 flex flex-wrap items-baseline gap-x-2 text-[13px]" aria-live="polite">
    <span class="font-semibold text-ink">{label}</span>
    {#if detail}<span class="text-mute">{detail}</span>{/if}
  </p>
</div>
