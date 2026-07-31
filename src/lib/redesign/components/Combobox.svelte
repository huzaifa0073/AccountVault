<script>
  import { createEventDispatcher } from 'svelte';
  import { fly } from 'svelte/transition';
  import { cubicOut } from 'svelte/easing';
  import IconButton from './IconButton.svelte';
  import { IconSearch, IconX } from '../icons.js';

  /** @type {{ name: string, logo?: string, caption?: string }[]} */
  export let options = [];
  export let value = '';
  export let placeholder = 'Search games and platforms';
  export let ariaLabel = 'Choose a game or platform';
  /** Offer a "Use ..." row so custom platforms are still possible. */
  export let allowCustom = true;

  const dispatch = createEventDispatcher();

  let query = '';
  let open = false;
  /** @type {HTMLElement | undefined} */
  let root;

  $: matches = query
    ? options.filter((o) => o.name.toLowerCase().includes(query.toLowerCase()))
    : options.slice(0, 6);
  $: caption = query ? 'Matching results' : 'Popular platforms';
  $: exactMatch = options.some((o) => o.name.toLowerCase() === query.trim().toLowerCase());
  $: selected = options.find((o) => o.name === value);

  function pick(name) {
    value = name;
    query = '';
    open = false;
    dispatch('select', name);
  }

  function clear() {
    value = '';
    query = '';
    dispatch('select', '');
  }

  function onBlur(e) {
    if (root && !root.contains(e.relatedTarget)) open = false;
  }
</script>

<div class="relative {$$props.class || ''}" bind:this={root} on:focusout={onBlur}>
  {#if value}
    <div
      class="flex h-11 items-center justify-between gap-2 rounded-[var(--radius-md)] border border-[var(--color-line)] bg-[var(--color-paper)] px-3 text-sm"
    >
      <span class="flex min-w-0 items-center gap-2">
        {#if selected?.logo}
          <span
            class="flex h-6 w-6 shrink-0 items-center justify-center overflow-hidden rounded-[5px] bg-[var(--color-logo-tile)]"
          >
            <img src={selected.logo} alt="" class="h-4 w-4 object-contain" />
          </span>
        {/if}
        <span class="truncate text-ink">{value}</span>
      </span>
      <IconButton label="Clear platform" size="sm" on:click={clear}>
        <IconX size={15} stroke={1.7} />
      </IconButton>
    </div>
  {:else}
    <div class="relative">
      <span class="pointer-events-none absolute inset-y-0 left-0 z-10 flex w-10 items-center justify-center text-mute">
        <IconSearch size={16} stroke={1.7} />
      </span>
      <input
        type="text"
        bind:value={query}
        {placeholder}
        aria-label={ariaLabel}
        autocomplete="off"
        class="h-11 w-full rounded-[var(--radius-md)] border border-[var(--color-line)] bg-[var(--color-paper)] pl-10 pr-3.5 text-sm text-ink placeholder:text-mute-2 transition-colors duration-150 focus:border-[var(--color-ink)] focus:outline-none"
        on:focus={() => (open = true)}
        on:input={() => (open = true)}
      />
    </div>

    {#if open}
      <div
        class="absolute left-0 right-0 top-full z-40 mt-2 overflow-hidden rounded-[var(--radius-md)] border border-[var(--color-line)] bg-[var(--color-paper)] py-1"
        transition:fly={{ y: -6, duration: 160, easing: cubicOut }}
      >
        <p class="px-3 py-1.5 text-[11px] font-medium uppercase tracking-[0.08em] text-mute-2">{caption}</p>
        <div class="max-h-[240px] overflow-y-auto">
          {#each matches as option (option.name)}
            <button
              type="button"
              class="flex w-full items-center gap-2.5 px-3 py-2 text-left text-[13px] text-ink transition-colors duration-150 hover:bg-[var(--color-paper-3)]"
              on:click={() => pick(option.name)}
            >
              {#if option.logo}
                <span
                  class="flex h-6 w-6 shrink-0 items-center justify-center overflow-hidden rounded-[5px] bg-[var(--color-logo-tile)]"
                >
                  <img src={option.logo} alt="" class="h-4 w-4 object-contain" />
                </span>
              {:else}
                <span
                  class="flex h-5 w-5 shrink-0 items-center justify-center rounded-[4px] bg-[var(--color-paper-3)] text-[10px] font-semibold"
                >
                  {option.name.slice(0, 1)}
                </span>
              {/if}
              <span class="min-w-0 flex-1">
                <span class="block truncate">{option.name}</span>
                {#if option.caption}
                  <span class="block truncate text-[12px] text-mute">{option.caption}</span>
                {/if}
              </span>
            </button>
          {/each}

          {#if allowCustom && query.trim() && !exactMatch}
            <button
              type="button"
              class="flex w-full items-center gap-2.5 border-t border-[var(--color-line)] px-3 py-2 text-left text-[13px] text-ink transition-colors duration-150 hover:bg-[var(--color-paper-3)]"
              on:click={() => pick(query.trim())}
            >
              <span class="min-w-0 flex-1">
                <span class="block truncate">Use "{query.trim()}"</span>
                <span class="block truncate text-[12px] text-mute">Save as a custom platform</span>
              </span>
            </button>
          {/if}

          {#if !matches.length && !query.trim()}
            <p class="px-3 py-3 text-[13px] text-mute">Start typing to search platforms</p>
          {/if}
        </div>
      </div>
    {/if}
  {/if}
</div>
