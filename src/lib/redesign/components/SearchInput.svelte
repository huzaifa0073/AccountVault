<script>
  import { IconSearch, IconX } from '../icons.js';

  export let value = '';
  export let placeholder = 'Search accounts';
  export let shortcut = '';
  export let ariaLabel = 'Search accounts';
</script>

<div class="relative h-11 {$$props.class || ''}">
  <span
    class="pointer-events-none absolute inset-y-0 left-0 z-10 flex w-10 items-center justify-center text-mute"
    aria-hidden="true"
  >
    <IconSearch size={16} stroke={1.7} />
  </span>

  <input
    type="text"
    {placeholder}
    aria-label={ariaLabel}
    autocomplete="off"
    class="h-11 w-full rounded-[var(--radius-md)] border border-[var(--color-line)] bg-[var(--color-paper-2)] py-0 pl-10 text-sm leading-none text-ink placeholder:text-mute-2 transition-colors duration-150 focus:border-[var(--color-ink)] focus:outline-none {value ||
    !shortcut
      ? 'pr-10'
      : 'pr-14'}"
    bind:value
    on:input
    on:keydown
  />

  {#if value}
    <button
      type="button"
      class="absolute inset-y-0 right-0 z-10 flex w-10 items-center justify-center text-mute transition-colors duration-150 hover:text-ink"
      aria-label="Clear search"
      on:click={() => (value = '')}
    >
      <IconX size={15} stroke={1.8} />
    </button>
  {:else if shortcut}
    <kbd
      class="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 rounded-[5px] border border-[var(--color-line)] bg-[var(--color-paper-2)] px-1.5 py-0.5 font-sans text-[11px] text-mute-2"
    >
      {shortcut}
    </kbd>
  {/if}
</div>
