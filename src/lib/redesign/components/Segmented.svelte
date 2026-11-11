<script>
  import { createEventDispatcher } from 'svelte';

  /** With an icon, the button shows only the icon and the label becomes its name and tooltip. */
  /** @type {{ id: string, label: string, icon?: any }[]} */
  export let options = [];
  export let value = '';
  /** @type {'sm' | 'md'} */
  export let size = 'md';

  const dispatch = createEventDispatcher();

  $: wrapH = size === 'md' ? 'h-11' : 'h-9';
  $: btnH = size === 'md' ? 'h-9' : 'h-7';
  $: iconBtnW = size === 'md' ? 'w-9' : 'w-7';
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
      aria-label={opt.icon ? opt.label : undefined}
      title={opt.icon ? opt.label : undefined}
      class="{btnH} {opt.icon
        ? `${iconBtnW} inline-flex items-center justify-center`
        : 'px-3'} rounded-[calc(var(--radius-md)-2px)] text-[13px] font-medium leading-none transition-colors duration-150 {value === opt.id
        ? 'bg-[var(--color-paper)] text-ink border border-[var(--color-line)]'
        : 'text-mute hover:text-ink border border-transparent'}"
      on:click={() => {
        value = opt.id;
        dispatch('change', opt.id);
      }}
    >
      {#if opt.icon}
        <svelte:component this={opt.icon} size={size === 'md' ? 17 : 15} stroke={1.8} />
      {:else}
        {opt.label}
      {/if}
    </button>
  {/each}
</div>
