<script>
  import { IconCheck } from '../icons.js';

  export let href = '';
  export let label = '';
  export let detail = '';
  export let danger = false;
  export let selected = false;
  export let disabled = false;

  $: className = [
    'flex w-full items-center gap-2.5 px-3 py-2 text-left text-[13px] transition-colors duration-150',
    'focus-visible:outline-none focus-visible:bg-[var(--color-paper-3)]',
    danger
      ? 'text-danger hover:bg-[color-mix(in_oklab,var(--color-danger)_10%,transparent)]'
      : selected
        ? 'bg-[var(--color-paper-3)] font-medium text-ink'
        : 'text-ink hover:bg-[var(--color-paper-3)]',
    disabled ? 'pointer-events-none opacity-40' : '',
    $$props.class || ''
  ]
    .filter(Boolean)
    .join(' ');
</script>

{#if href}
  <a {href} role="menuitem" aria-selected={selected} class={className} on:click>
    <slot name="icon" />
    <span class="min-w-0 flex-1">
      <span class="block truncate">{label}<slot /></span>
      {#if detail}
        <span class="block truncate text-[12px] text-mute">{detail}</span>
      {/if}
    </span>
    {#if selected}
      <IconCheck size={15} stroke={1.8} class="shrink-0 text-ink" />
    {/if}
  </a>
{:else}
  <button type="button" role="menuitem" aria-selected={selected} class={className} {disabled} on:click>
    <slot name="icon" />
    <span class="min-w-0 flex-1">
      <span class="block truncate">{label}<slot /></span>
      {#if detail}
        <span class="block truncate text-[12px] text-mute">{detail}</span>
      {/if}
    </span>
    {#if selected}
      <IconCheck size={15} stroke={1.8} class="shrink-0 text-ink" />
    {/if}
  </button>
{/if}
