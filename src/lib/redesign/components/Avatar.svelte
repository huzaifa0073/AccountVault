<script>
  import { initialOf } from '../utils.js';

  export let name = '';
  export let src = '';
  export let size = 32;
  export let rounded = 'full';
</script>

<span
  class="inline-flex shrink-0 items-center justify-center overflow-hidden border border-[var(--color-line)] bg-[var(--color-paper-3)] font-semibold text-ink {rounded ===
  'full'
    ? 'rounded-full'
    : 'rounded-[var(--radius-sm)]'} {$$props.class || ''}"
  style="width:{size}px;height:{size}px;font-size:{Math.round(size * 0.38)}px"
  aria-hidden="true"
>
  {#if src}
    <img {src} alt="" class="h-full w-full object-cover" />
  {:else}
    {initialOf(name)}
  {/if}
</span>
