<script>
  import { IconCheck } from '../icons.js';

  export let checked = false;
  export let label = '';
</script>

<label class="flex cursor-pointer items-start gap-2.5 {$$props.class || ''}">
  <span
    class="mt-0.5 flex h-[18px] w-[18px] shrink-0 items-center justify-center rounded-[5px] border transition-colors duration-150 {checked
      ? 'border-[var(--color-ink)] bg-[var(--color-ink)] text-paper'
      : 'border-[var(--color-line)] bg-[var(--color-paper)]'}"
  >
    {#if checked}
      <IconCheck size={12} stroke={2.4} />
    {/if}
  </span>
  <input type="checkbox" bind:checked class="sr-only" on:change />
  <span class="text-[13px] leading-snug text-ink">{label}<slot /></span>
</label>
