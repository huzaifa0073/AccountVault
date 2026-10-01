<script>
  import { createEventDispatcher } from 'svelte';
  import { fly } from 'svelte/transition';
  import { cubicOut } from 'svelte/easing';
  import IconButton from './IconButton.svelte';
  import { IconSearch, IconX } from '../icons.js';
  import { displayPlatformLogo, platformLogoTileClass } from '../../../app/catalog.js';

  /** @type {{ name: string, logo?: string, caption?: string, aliases?: string[] }[]} */
  export let options = [];
  export let value = '';
  export let placeholder = 'Search games and platforms';
  export let ariaLabel = 'Choose a game or platform';
  /** Offer a "Use ..." row so custom platforms are still possible. */
  export let allowCustom = true;
  /** Max rows when the query is empty (popular / default). */
  export let emptyLimit = 8;
  /** Max rows while searching. */
  export let searchLimit = 14;

  const dispatch = createEventDispatcher();

  let query = '';
  let open = false;
  /** @type {HTMLElement | undefined} */
  let root;
  /** @type {HTMLInputElement | undefined} */
  let inputEl;

  /** Selected chip overlays the input until search opens again. */
  $: showChip = Boolean(value) && !open;
  $: selected = options.find((o) => o.name === value) || (value ? { name: value, logo: '' } : null);

  function normalize(text) {
    return String(text ?? '')
      .toLowerCase()
      .replace(/&/g, ' and ')
      .replace(/[^a-z0-9]+/g, ' ')
      .trim();
  }

  function scoreOption(rawQuery, option) {
    const q = normalize(rawQuery);
    if (!q) return 1;

    const name = normalize(option.name);
    const aliases = [name, ...(option.aliases || []).map(normalize)].filter(Boolean);
    const compactQ = q.replace(/\s+/g, '');
    let best = 0;

    for (const alias of aliases) {
      const compactAlias = alias.replace(/\s+/g, '');
      if (alias === q || compactAlias === compactQ) best = Math.max(best, 100);
      else if (alias.startsWith(q) || compactAlias.startsWith(compactQ)) best = Math.max(best, 90);
      else if (alias.includes(` ${q}`) || alias.includes(q)) best = Math.max(best, 70);
      else if (q.length >= 3 && alias.split(' ').some((part) => part.startsWith(q))) best = Math.max(best, 65);
      // No "anywhere in the squashed alias" rule: it matched across words ("ms teams" → "steam").
    }

    return best;
  }

  $: matches = (() => {
    const trimmed = query.trim();
    if (!trimmed) return options.slice(0, emptyLimit);

    return options
      .map((option) => ({ option, score: scoreOption(trimmed, option) }))
      .filter((entry) => entry.score >= 55)
      .sort(
        (left, right) =>
          right.score - left.score || left.option.name.localeCompare(right.option.name)
      )
      .slice(0, searchLimit)
      .map((entry) => entry.option);
  })();
  $: caption = query.trim() ? 'Matching results' : 'Popular platforms';
  $: exactMatch = options.some((o) => normalize(o.name) === normalize(query));
  $: showCustom = allowCustom && Boolean(query.trim()) && !exactMatch;
  /** Every pickable row, in display order (for arrow keys / Enter). */
  $: rows = [...matches.map((option) => option.name), ...(showCustom ? [query.trim()] : [])];
  let activeIndex = 0;
  // New results: highlight the top row again.
  $: query, open, (activeIndex = 0);
  $: activeName = open ? rows[Math.min(activeIndex, rows.length - 1)] : undefined;

  const listId = `rd-combobox-${Math.random().toString(36).slice(2, 8)}`;

  function onKeydown(event) {
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      open = true;
      if (!rows.length) return;
      const step = event.key === 'ArrowDown' ? 1 : -1;
      activeIndex = (activeIndex + step + rows.length) % rows.length;
      document.getElementById(`${listId}-${activeIndex}`)?.scrollIntoView({ block: 'nearest' });
    } else if (event.key === 'Enter') {
      // Never submit the surrounding form from the search box.
      event.preventDefault();
      if (open && activeName) pick(activeName);
    } else if (event.key === 'Escape' && open) {
      event.preventDefault();
      event.stopPropagation();
      open = false;
      query = '';
    }
  }

  function pick(name) {
    value = name;
    query = '';
    open = false;
    dispatch('select', name);
  }

  function clear() {
    value = '';
    query = '';
    open = false;
    dispatch('select', '');
  }

  function openSearch(event) {
    event?.preventDefault?.();
    open = true;
    query = '';
    // Focus on the next frame so the overlay can hide first.
    requestAnimationFrame(() => inputEl?.focus());
  }

  function onBlur(e) {
    const next = e.relatedTarget;
    if (next instanceof Node && root?.contains(next)) return;

    setTimeout(() => {
      if (!root || root.contains(document.activeElement)) return;
      open = false;
      query = '';
    }, 0);
  }
</script>

<div class="relative {$$props.class || ''}" bind:this={root} on:focusout={onBlur}>
  <div class="relative">
    <span
      class="pointer-events-none absolute inset-y-0 left-0 z-10 flex w-10 items-center justify-center text-mute"
      class:invisible={showChip}
    >
      <IconSearch size={16} stroke={1.7} />
    </span>
    <input
      bind:this={inputEl}
      type="text"
      bind:value={query}
      {placeholder}
      aria-label={ariaLabel}
      role="combobox"
      aria-expanded={open}
      aria-controls={listId}
      aria-autocomplete="list"
      aria-activedescendant={open && rows.length ? `${listId}-${Math.min(activeIndex, rows.length - 1)}` : undefined}
      autocomplete="off"
      class="h-11 w-full rounded-[var(--radius-md)] border border-[var(--color-line)] bg-[var(--color-paper-2)] pl-10 pr-10 text-sm text-ink placeholder:text-mute-2 transition-colors duration-150 focus:border-[var(--color-ink)] focus:outline-none"
      class:invisible={showChip}
      on:focus={() => (open = true)}
      on:input={() => (open = true)}
      on:keydown={onKeydown}
    />
    {#if value && !showChip}
      <span class="absolute inset-y-0 right-0 z-10 flex items-center pr-1.5">
        <IconButton label="Clear platform" size="sm" on:click={clear}>
          <IconX size={15} stroke={1.7} />
        </IconButton>
      </span>
    {/if}

    {#if showChip}
      <div
        class="absolute inset-0 z-20 flex items-center justify-between gap-2 rounded-[var(--radius-md)] border border-[var(--color-line)] bg-[var(--color-paper-2)] px-1.5 pl-3 text-sm transition-colors duration-150 hover:border-[var(--color-mute-2)]"
      >
        <button
          type="button"
          class="flex min-w-0 flex-1 items-center gap-2 py-1 text-left"
          aria-label="Change game or platform"
          on:mousedown={openSearch}
          on:click={openSearch}
        >
          {#if selected?.logo}
            <span
              class="flex h-6 w-6 shrink-0 items-center justify-center overflow-hidden rounded-[5px] {platformLogoTileClass(selected.logo, selected.name || value)}"
            >
              <img
                src={displayPlatformLogo(selected.logo, selected.name || value)}
                alt=""
                class="h-full w-full object-contain"
              />
            </span>
          {/if}
          <span class="truncate text-ink">{value}</span>
        </button>
        <IconButton label="Clear platform" size="sm" on:click={clear}>
          <IconX size={15} stroke={1.7} />
        </IconButton>
      </div>
    {/if}
  </div>

  {#if open}
    <div
      class="absolute left-0 right-0 top-full z-40 mt-2 overflow-hidden rounded-[var(--radius-md)] border border-[var(--color-line)] bg-[var(--color-paper)] py-1"
      data-floating
      transition:fly={{ y: -6, duration: 160, easing: cubicOut }}
    >
      <p class="px-3 py-1.5 text-[11px] font-medium uppercase tracking-[0.08em] text-mute-2">{caption}</p>
      <div class="max-h-[280px] overflow-y-auto" id={listId} role="listbox" aria-label={ariaLabel}>
        {#each matches as option, i (option.name)}
          <!-- mousedown only keeps focus in the input; click (mouse or keyboard) picks. -->
          <button
            type="button"
            id="{listId}-{i}"
            role="option"
            aria-selected={activeName === option.name}
            class="flex w-full items-center gap-2.5 px-3 py-2 text-left text-[13px] text-ink transition-colors duration-150 hover:bg-[var(--color-paper-3)]"
            class:bg-[var(--color-paper-3)]={option.name === value || activeName === option.name}
            on:mousedown={(event) => event.preventDefault()}
            on:mouseenter={() => (activeIndex = i)}
            on:click={() => pick(option.name)}
          >
            {#if option.logo}
              <span
                class="flex h-6 w-6 shrink-0 items-center justify-center overflow-hidden rounded-[5px] {platformLogoTileClass(option.logo, option.name)}"
              >
                <img
                  src={displayPlatformLogo(option.logo, option.name)}
                  alt=""
                  class="h-full w-full object-contain"
                />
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

        {#if showCustom}
          <button
            type="button"
            id="{listId}-{matches.length}"
            role="option"
            aria-selected={activeName === query.trim() && activeIndex === matches.length}
            class="flex w-full items-center gap-2.5 border-t border-[var(--color-line)] px-3 py-2 text-left text-[13px] text-ink transition-colors duration-150 hover:bg-[var(--color-paper-3)]"
            class:bg-[var(--color-paper-3)]={activeIndex === matches.length}
            on:mousedown={(event) => event.preventDefault()}
            on:mouseenter={() => (activeIndex = matches.length)}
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

        {#if !matches.length && query.trim() && !showCustom}
          <p class="px-3 py-3 text-[13px] text-mute">No matching platforms</p>
        {/if}
      </div>
    </div>
  {/if}
</div>
