<script>
  import { createEventDispatcher } from 'svelte';

  export let checked = false;
  export let label = '';
  export let detail = '';
  export let disabled = false;

  const dispatch = createEventDispatcher();
</script>

<label class="flex cursor-pointer items-center justify-between gap-3 {$$props.class || ''} {disabled ? 'opacity-60' : ''}">
  <span class="min-w-0">
    {#if label}
      <span class="block text-[13px] font-medium text-ink">{label}</span>
    {/if}
    {#if detail}
      <span class="block text-[12px] text-mute">{detail}</span>
    {/if}
  </span>
  <button
    type="button"
    role="switch"
    aria-checked={checked}
    aria-label={label || 'Toggle'}
    {disabled}
    class="relative h-6 w-10 shrink-0 rounded-full border transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-focus)] {checked
      ? 'border-[var(--color-ink)] bg-[var(--color-ink)]'
      : 'border-[var(--color-line)] bg-[var(--color-paper-3)]'}"
    on:click={() => {
      if (disabled) return;
      checked = !checked;
      dispatch('change', checked);
    }}
  >
    <span
      class="absolute top-0.5 h-4.5 w-4.5 rounded-full transition-all duration-150 {checked
        ? 'left-[18px] bg-[var(--color-paper)]'
        : 'left-0.5 bg-[var(--color-mute)]'}"
      style="height:18px;width:18px"
    ></span>
  </button>
</label>
