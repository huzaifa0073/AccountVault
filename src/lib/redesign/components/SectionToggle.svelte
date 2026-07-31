<script>
  import { slide } from 'svelte/transition';
  import { cubicOut } from 'svelte/easing';
  import { IconChevronDown } from '../icons.js';

  export let title = '';
  export let caption = '';
  export let open = false;
  export let count = null;
</script>

<section
  class="overflow-hidden rounded-[var(--radius-md)] border border-[var(--color-line)] bg-[var(--color-paper)] {$$props.class ||
    ''}"
>
  <button
    type="button"
    class="flex w-full items-center gap-3 px-3.5 py-3 text-left transition-colors duration-150 hover:bg-[var(--color-paper-2)]"
    aria-expanded={open}
    on:click={() => (open = !open)}
  >
    <span class="min-w-0 flex-1">
      <span class="flex items-center gap-2 text-[13px] font-medium text-ink">
        <slot name="icon" />
        {title}
        {#if count != null}
          <span class="rounded-full bg-[var(--color-paper-3)] px-1.5 py-0.5 text-[11px] text-mute">{count}</span>
        {/if}
      </span>
      {#if caption}
        <span class="mt-0.5 block text-[12px] text-mute">{caption}</span>
      {/if}
    </span>
    <span class="shrink-0 text-mute transition-transform duration-200 {open ? 'rotate-180' : ''}">
      <IconChevronDown size={16} stroke={1.7} />
    </span>
  </button>

  {#if open}
    <div class="border-t border-[var(--color-line)] px-3.5 py-3.5" transition:slide={{ duration: 200, easing: cubicOut }}>
      <slot />
    </div>
  {/if}
</section>
