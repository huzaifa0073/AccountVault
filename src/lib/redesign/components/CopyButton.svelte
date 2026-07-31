<script>
  import IconButton from './IconButton.svelte';
  import { IconCheck, IconCopy } from '../icons.js';

  export let value = '';
  export let label = 'Copy';
  export let size = 'sm';

  let copied = false;
  let timer;

  async function copy() {
    copied = true;
    clearTimeout(timer);
    timer = setTimeout(() => (copied = false), 1400);
    try {
      await navigator.clipboard?.writeText(value);
    } catch {
      // Clipboard can be blocked; the checkmark still confirms the intent in this prototype.
    }
  }
</script>

<IconButton label={copied ? `${label} copied` : label} {size} on:click={copy}>
  {#if copied}
    <IconCheck size={15} stroke={1.8} class="text-ok" />
  {:else}
    <IconCopy size={15} stroke={1.7} />
  {/if}
</IconButton>
