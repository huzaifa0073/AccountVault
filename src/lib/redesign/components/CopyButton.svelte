<script>
  import IconButton from './IconButton.svelte';
  import { IconCheck, IconCopy, IconX } from '../icons.js';
  import { copyText } from './copy-text.js';

  export let value = '';
  export let label = 'Copy';
  export let size = 'sm';

  /** @type {'idle' | 'copied' | 'failed'} */
  let state = 'idle';
  let timer;

  async function copy() {
    const ok = await copyText(value);
    state = ok ? 'copied' : 'failed';
    clearTimeout(timer);
    timer = setTimeout(() => (state = 'idle'), ok ? 1400 : 2600);
  }

  $: ariaLabel =
    state === 'copied' ? `${label} copied` : state === 'failed' ? `${label} failed. Select the text to copy it` : label;
</script>

<span class="relative inline-flex">
  <IconButton label={ariaLabel} {size} on:click={copy}>
    {#if state === 'copied'}
      <IconCheck size={15} stroke={1.8} class="text-ok" />
    {:else if state === 'failed'}
      <IconX size={15} stroke={1.8} class="text-danger" />
    {:else}
      <IconCopy size={15} stroke={1.7} />
    {/if}
  </IconButton>
  {#if state !== 'idle'}
    <span
      role="status"
      class="pointer-events-none absolute left-1/2 top-full z-10 mt-1 -translate-x-1/2 whitespace-nowrap rounded-full bg-[var(--color-ink)] px-2 py-0.5 text-[11px] font-medium text-[var(--color-paper)]"
    >
      {state === 'copied' ? 'Copied' : 'Copy blocked, select it'}
    </span>
  {/if}
</span>
