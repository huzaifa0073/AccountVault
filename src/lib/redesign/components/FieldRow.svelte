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

  $: display = masked && !revealed ? '••••••••••••' : value || placeholder;
</script>

<div
  class="flex items-center justify-between gap-3 border-b border-[var(--color-line)] py-3 last:border-b-0 {$$props.class ||
    ''}"
>
  <div class="min-w-0 flex-1">
    <p class="flex items-center gap-1.5 text-[12px] font-medium text-mute">
      <slot name="icon" />
      {label}
    </p>
    <p
      class="mt-0.5 truncate text-sm {value ? 'text-ink' : 'text-mute-2'} {mono ? 'font-mono tracking-tight' : ''}"
    >
      {display}
    </p>
  </div>
  <div class="flex shrink-0 items-center gap-0.5">
    <slot name="actions" />
    {#if revealable}
      <IconButton
        size="sm"
        label={revealed ? 'Hide value' : 'Reveal value'}
        on:click={() => {
          revealed = !revealed;
        }}
      >
        {#if revealed}
          <IconEyeOff size={15} stroke={1.7} />
        {:else}
          <IconEye size={15} stroke={1.7} />
        {/if}
      </IconButton>
    {/if}
    {#if copyable && value}
      <CopyButton {value} label="Copy {label.toLowerCase()}" />
    {/if}
  </div>
</div>
