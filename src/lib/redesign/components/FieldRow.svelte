<script>
  import IconButton from './IconButton.svelte';
  import CopyButton from './CopyButton.svelte';
  import { IconEye, IconEyeOff } from '../icons.js';

  export let label = '';
  export let value = '';
  export let mono = false;
  export let masked = false;
  export let revealable = false;
  export let revealed = false;
  export let copyable = true;
  export let placeholder = 'Not set';

  /** @type {any} */
  let copyButton;

  $: display = masked && !revealed ? '••••••••••••' : value || placeholder;
  $: rowCopies = copyable && Boolean(value);

  function copyFromRow() {
    // Dragging to select part of the value should not overwrite the clipboard.
    if (!rowCopies || window.getSelection()?.toString()) return;
    copyButton?.copy();
  }
</script>

<!-- Mouse shortcut only; keyboard and screen-reader users have the copy button itself. -->
<!-- svelte-ignore a11y_click_events_have_key_events a11y_no_static_element_interactions -->
<div
  class="-mx-2 flex items-center justify-between gap-3 border-b border-[var(--color-line)] px-2 py-3 last:border-b-0 {rowCopies
    ? 'cursor-pointer rounded-[var(--radius-md)] transition-colors duration-150 hover:bg-[var(--color-paper-2)]'
    : ''} {$$props.class || ''}"
  title={rowCopies ? `Click to copy ${label.toLowerCase()}` : undefined}
  on:click={copyFromRow}
>
  <div class="min-w-0 flex-1">
    <p class="flex items-center gap-1.5 text-[12px] font-medium text-mute">
      <slot name="icon" />
      {label}
    </p>
    <p
      class="mt-0.5 truncate text-sm max-lg:whitespace-normal max-lg:[overflow-wrap:anywhere] {value ? 'text-ink' : 'text-mute-2'} {mono ? 'font-mono tracking-tight' : ''}"
    >
      {display}
    </p>
  </div>
  <div class="flex shrink-0 items-center gap-1" on:click|stopPropagation>
    <slot name="actions" />
    {#if revealable}
      <IconButton
        size="md"
        label={revealed ? 'Hide value' : 'Reveal value'}
        on:click={() => {
          revealed = !revealed;
        }}
      >
        {#if revealed}
          <IconEyeOff size={18} stroke={1.7} />
        {:else}
          <IconEye size={18} stroke={1.7} />
        {/if}
      </IconButton>
    {/if}
    {#if rowCopies}
      <CopyButton bind:this={copyButton} {value} label="Copy {label.toLowerCase()}" variant="tile" />
    {/if}
  </div>
</div>
