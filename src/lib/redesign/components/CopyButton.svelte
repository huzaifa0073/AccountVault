<script>
  import IconButton from './IconButton.svelte';
  import { IconCheck, IconCopy, IconX } from '../icons.js';
  import { copyText } from './copy-text.js';

  export let value = '';
  export let label = 'Copy';
  export let size = 'sm';
  /** @type {'ghost' | 'tile'} */
  export let variant = 'ghost';

  /** @type {'idle' | 'copied' | 'failed'} */
  let state = 'idle';
  let timer;

  export async function copy() {
    const ok = await copyText(value);
    state = ok ? 'copied' : 'failed';
    clearTimeout(timer);
    timer = setTimeout(() => (state = 'idle'), ok ? 1400 : 2600);
  }

  $: ariaLabel =
    state === 'copied' ? `${label} copied` : state === 'failed' ? `${label} failed. Select the text to copy it` : label;
  $: iconSize = variant === 'tile' ? 19 : 15;
  $: tileTone =
    state === 'copied'
      ? 'border-[color-mix(in_oklab,var(--color-ok)_45%,transparent)] bg-[color-mix(in_oklab,var(--color-ok)_16%,transparent)]'
      : state === 'failed'
        ? 'border-[color-mix(in_oklab,var(--color-danger)_45%,transparent)] bg-[color-mix(in_oklab,var(--color-danger)_12%,transparent)]'
        : 'border-[var(--color-line)] bg-[var(--color-paper-2)] hover:bg-[var(--color-paper-3)] hover:border-[var(--color-mute-2)]';
</script>

<span class="relative inline-flex">
  {#if variant === 'tile'}
    <button
      type="button"
      aria-label={ariaLabel}
      class="inline-flex h-10 w-10 items-center justify-center rounded-[12px] border text-ink transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-focus)] {tileTone}"
      on:click|stopPropagation={copy}
    >
      {#if state === 'copied'}
        <IconCheck size={iconSize} stroke={1.9} class="text-ok" />
      {:else if state === 'failed'}
        <IconX size={iconSize} stroke={1.9} class="text-danger" />
      {:else}
        <IconCopy size={iconSize} stroke={1.8} />
      {/if}
    </button>
  {:else}
    <IconButton label={ariaLabel} {size} on:click={copy}>
      {#if state === 'copied'}
        <IconCheck size={iconSize} stroke={1.8} class="text-ok" />
      {:else if state === 'failed'}
        <IconX size={iconSize} stroke={1.8} class="text-danger" />
      {:else}
        <IconCopy size={iconSize} stroke={1.7} />
      {/if}
    </IconButton>
  {/if}
  {#if state !== 'idle'}
    <span
      role="status"
      class="pointer-events-none absolute left-1/2 top-full z-10 mt-1 -translate-x-1/2 whitespace-nowrap rounded-full bg-[var(--color-ink)] px-2 py-0.5 text-[11px] font-medium text-[var(--color-paper)]"
    >
      {state === 'copied' ? 'Copied' : 'Copy blocked, select it'}
    </span>
  {/if}
</span>
