<script>
  import { IconCheck, IconCopy } from '@tabler/icons-svelte';

  export let copied = false;
  export let disabled = false;
  export let ariaLabel = 'Copy';
  export let title = 'Copy';
  export let className = 'read-copy-button field-copy-button';
</script>

<button
  class={className}
  class:copied
  type="button"
  {disabled}
  aria-label={ariaLabel}
  {title}
  on:click
>
  {#if copied}
    <IconCheck size={16} stroke={2.2} />
  {:else}
    <IconCopy size={16} stroke={1.9} />
  {/if}
</button>

<style>
  :global {
    .field-copy-button {
      display: grid;
      width: 44px;
      height: 46px;
      place-items: center;
      border: 1px solid var(--border);
      border-radius: 13px;
      background: var(--panel-strong);
      color: var(--muted);
      transition:
        border-color 150ms ease,
        background-color 150ms ease,
        color 150ms ease,
        transform 150ms ease;
    }

    .field-copy-button:hover {
      border-color: color-mix(in srgb, var(--accent) 46%, var(--border));
      background: var(--accent-soft);
      color: var(--accent);
    }

    .field-copy-button:active {
      transform: scale(0.96);
    }

    .field-copy-button:focus-visible {
      outline: 2px solid color-mix(in srgb, var(--accent) 58%, transparent);
      outline-offset: 2px;
    }

    .field-copy-button.copied {
      border-color: color-mix(in srgb, var(--active) 54%, var(--border));
      background: color-mix(in srgb, var(--active) 12%, var(--panel-strong));
      color: var(--active);
    }
  }
</style>
