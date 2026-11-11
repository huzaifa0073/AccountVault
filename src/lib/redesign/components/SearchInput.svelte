<script>
  import { IconSearch, IconX } from '../icons.js';

  export let value = '';
  export let placeholder = 'Search accounts';
  export let shortcut = '';
  export let ariaLabel = 'Search accounts';
  /** 'sm' sits in desktop toolbars next to h-9 buttons; 'md' is the full-width mobile field. */
  /** @type {'sm' | 'md'} */
  export let size = 'md';

  /** @type {HTMLInputElement | undefined} */
  let input;

  export function focus() {
    input?.focus();
    input?.select();
  }

  function handleKeydown(event) {
    if (event.key !== 'Escape') return;
    if (value) {
      // First Escape clears; the next one leaves the field.
      event.preventDefault();
      event.stopPropagation();
      value = '';
    } else {
      input?.blur();
    }
  }

  $: compact = size === 'sm';
</script>

<div class="group relative {compact ? 'h-9' : 'h-11'} {$$props.class || ''}">
  <span
    class="pointer-events-none absolute inset-y-0 left-0 z-10 flex items-center justify-center text-mute transition-colors duration-150 group-focus-within:text-ink {compact
      ? 'w-9'
      : 'w-11'}"
    aria-hidden="true"
  >
    <IconSearch size={compact ? 15 : 16} stroke={1.8} />
  </span>

  <input
    bind:this={input}
    type="text"
    enterkeyhint="search"
    spellcheck="false"
    {placeholder}
    aria-label={ariaLabel}
    aria-keyshortcuts={shortcut || undefined}
    autocomplete="off"
    class="w-full border border-transparent bg-[color-mix(in_oklab,var(--color-ink)_5%,transparent)] py-0 leading-none text-ink placeholder:text-mute transition-[background-color,border-color,box-shadow] duration-150 hover:bg-[color-mix(in_oklab,var(--color-ink)_8%,transparent)] focus:border-[color-mix(in_oklab,var(--color-accent)_60%,var(--color-line))] focus:bg-[var(--color-paper)] focus:shadow-[0_0_0_3px_color-mix(in_oklab,var(--color-accent)_16%,transparent)] focus:outline-none {compact
      ? 'h-9 rounded-[var(--radius-md)] pl-9 text-[13px]'
      : 'h-11 rounded-full pl-11 text-sm'} {value || !shortcut ? 'pr-9' : 'pr-10'}"
    bind:value
    on:input
    on:keydown={handleKeydown}
    on:keydown
  />

  {#if value}
    <button
      type="button"
      class="absolute right-1.5 top-1/2 z-10 flex h-6 w-6 -translate-y-1/2 items-center justify-center rounded-full text-mute transition-colors duration-150 hover:bg-[color-mix(in_oklab,var(--color-ink)_8%,transparent)] hover:text-ink"
      aria-label="Clear search"
      on:click={() => {
        value = '';
        input?.focus();
      }}
    >
      <IconX size={14} stroke={2} />
    </button>
  {:else if shortcut}
    <kbd
      class="pointer-events-none absolute right-2 top-1/2 flex h-5 min-w-5 -translate-y-1/2 items-center justify-center rounded-[5px] border border-[var(--color-line)] px-1 font-mono text-[11px] leading-none text-mute transition-opacity duration-150 group-focus-within:opacity-0"
      aria-hidden="true"
    >
      {shortcut}
    </kbd>
  {/if}
</div>
