<script>
  import { createEventDispatcher } from 'svelte';

  /** @type {{ id: string, label: string }[]} */
  export let options = [];
  export let value = '';
  /** @type {'sm' | 'md'} */
  export let size = 'md';

  const dispatch = createEventDispatcher();

  $: wrapH = size === 'md' ? 'h-11' : 'h-9';
  $: btnH = size === 'md' ? 'h-9' : 'h-7';
</script>

<div
  class="inline-flex items-center {wrapH} rounded-[var(--radius-md)] border border-[var(--color-line)] bg-[var(--color-paper-2)] p-1 {$$props.class || ''}"
  role="tablist"
>
  {#each options as opt}
    <button
      type="button"
      role="tab"
      aria-selected={value === opt.id}
      class="{btnH} rounded-[calc(var(--radius-md)-2px)] px-3 text-[13px] font-medium leading-none transition-colors duration-150 {value === opt.id
        ? 'bg-[var(--color-paper)] text-ink border border-[var(--color-line)]'
        : 'text-mute hover:text-ink border border-transparent'}"
      on:click={() => {
        value = opt.id;
        dispatch('change', opt.id);
      }}
    >
      {opt.label}
    </button>
  {/each}
</div>
