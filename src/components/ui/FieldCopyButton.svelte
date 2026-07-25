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
