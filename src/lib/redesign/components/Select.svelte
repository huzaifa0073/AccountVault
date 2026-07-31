<script>
  import { tick } from 'svelte';
  import Menu from './Menu.svelte';
  import MenuItem from './MenuItem.svelte';
  import { IconSearch, IconSelector } from '../icons.js';

  /** @type {string[] | { value: string, label?: string, detail?: string }[]} */
  export let options = [];
  export let value = '';
  export let placeholder = 'Select an option';
  export let searchable = false;
  export let searchPlaceholder = 'Search';
  export let ariaLabel = 'Select an option';

  let open = false;
  let query = '';
  /** @type {HTMLInputElement | undefined} */
  let searchEl;

  $: normalized = options.map((opt) =>
    typeof opt === 'string' ? { value: opt, label: opt, detail: '' } : { detail: '', label: opt.value, ...opt }
  );
  $: visible = query
    ? normalized.filter((o) => `${o.label} ${o.detail}`.toLowerCase().includes(query.toLowerCase()))
    : normalized;
  $: current = normalized.find((o) => o.value === value);

  async function toggle() {
    open = !open;
    if (open && searchable) {
      await tick();
      searchEl?.focus();
    }
  }

  function pick(option) {
    value = option.value;
    open = false;
    query = '';
  }
</script>

<Menu bind:open placement="down" width="min-w-full w-full" class={$$props.class || ''}>
  <svelte:fragment slot="trigger">
    <button
      type="button"
      class="flex h-11 w-full items-center justify-between gap-2 rounded-[var(--radius-md)] border border-[var(--color-line)] bg-[var(--color-paper-2)] px-3.5 text-left text-sm transition-colors duration-150 hover:border-[var(--color-mute-2)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-focus)]"
      aria-haspopup="menu"
      aria-expanded={open}
      aria-label={ariaLabel}
      on:click={toggle}
    >
      <span class="truncate {current ? 'text-ink' : 'text-mute-2'}">{current?.label || placeholder}</span>
      <IconSelector size={16} stroke={1.6} class="shrink-0 text-mute" />
    </button>
  </svelte:fragment>

  {#if searchable}
    <div class="border-b border-[var(--color-line)] px-2 pb-2 pt-1">
      <div class="relative">
        <span class="pointer-events-none absolute inset-y-0 left-0 flex w-8 items-center justify-center text-mute">
          <IconSearch size={14} stroke={1.7} />
        </span>
        <input
          bind:this={searchEl}
          bind:value={query}
          type="text"
          placeholder={searchPlaceholder}
          class="h-9 w-full rounded-[var(--radius-sm)] border border-[var(--color-line)] bg-[var(--color-paper-2)] pl-8 pr-2.5 text-[13px] text-ink placeholder:text-mute-2 focus:border-[var(--color-ink)] focus:outline-none"
        />
      </div>
    </div>
  {/if}

  <div class="max-h-[260px] overflow-y-auto">
    {#each visible as option (option.value)}
      <MenuItem
        label={option.label}
        detail={option.detail}
        selected={option.value === value}
        on:click={() => pick(option)}
      />
    {:else}
      <p class="px-3 py-3 text-[13px] text-mute">No matches</p>
    {/each}
  </div>
</Menu>
