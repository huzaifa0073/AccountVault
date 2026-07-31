<script>
  import { flip } from 'svelte/animate';
  import { fade, fly, scale } from 'svelte/transition';
  import { cubicOut, quintOut } from 'svelte/easing';
  import {
    IconArrowsSort,
    IconCheck,
    IconChevronDown,
    IconClock,
    IconMenu2,
    IconPlus,
    IconSearch,
    IconSortAscendingLetters,
    IconX
  } from '@tabler/icons-svelte';
  import AccountCard from './AccountCard.svelte';
  import { accountIconFor, effectiveStatus, formatDate } from '../app/catalog.js';

  export let filteredAccounts = [];
  export let search = '';
  export let libraryLayout = 'grid';
  export let sortMode = 'recent';
  export let sortMenuOpen = false;
  export let sortPicker = undefined;
  export let libraryTitle = 'All accounts';
  export let showAccountEditor = false;
  export let selectedId = null;
  export let activeLibraryView = 'all';
  export let accountCount = 0;

  export let toggleMobileSidebar = () => {};
  export let openAddAccountPanel = () => {};
  export let handleSortMenuKeydown = () => {};
  export let chooseSortMode = () => {};
  export let openAccountEditor = () => {};
  export let toggleFavorite = () => {};
  export let hideBrokenCardIcon = () => {};

  let searchInput;
  let searchDraft = search;
  let searchTimer = null;
  let isFiltering = false;

  $: if (search !== searchDraft && document.activeElement !== searchInput) {
    searchDraft = search;
    isFiltering = false;
  }

  function commitSearch(nextValue) {
    const value = String(nextValue ?? '');
    searchDraft = value;
    search = value;
    isFiltering = false;
    if (searchTimer) {
      clearTimeout(searchTimer);
      searchTimer = null;
    }
  }

  function handleSearchInput(event) {
    const value = event.currentTarget.value;
    searchDraft = value;
    isFiltering = true;
    if (searchTimer) clearTimeout(searchTimer);
    searchTimer = setTimeout(() => {
      search = value;
      isFiltering = false;
      searchTimer = null;
    }, 140);
  }

  function clearSearch() {
    commitSearch('');
    searchInput?.focus();
  }
</script>

<section class="workspace library-shell">
  <main class="library-main">
    <header class="library-toolbar">
      <button
        class="mobile-sidebar-toggle"
        type="button"
        aria-label="Open navigation"
        title="Open navigation"
        on:click={toggleMobileSidebar}
      >
        <IconMenu2 size={20} stroke={1.9} />
      </button>
      <label class="library-search" class:has-value={Boolean(searchDraft)} class:is-filtering={isFiltering}>
        <span class="library-search-icon" aria-hidden="true">
          <IconSearch size={17} stroke={1.9} />
        </span>
        <input
          bind:this={searchInput}
          value={searchDraft}
          type="search"
          enterkeyhint="search"
          autocomplete="off"
          spellcheck="false"
          aria-label="Search accounts"
          placeholder="Search accounts, games, email, username, or notes..."
          on:input={handleSearchInput}
          on:keydown={(event) => {
            if (event.key === 'Escape' && searchDraft) {
              event.preventDefault();
              clearSearch();
            }
          }}
        />
        {#if searchDraft}
          <button
            class="library-search-clear"
            type="button"
            aria-label="Clear search"
            title="Clear search"
            on:click={clearSearch}
          >
            <IconX size={14} stroke={2.2} aria-hidden="true" />
          </button>
        {:else}
          <kbd class="library-search-shortcut" aria-hidden="true" title="Press Control or Command K to search">⌘K</kbd>
        {/if}
      </label>
      <button
        class="primary library-add-button"
        type="button"
        aria-label="Add account"
        on:click={openAddAccountPanel}
      >
        <IconPlus size={18} stroke={2.2} aria-hidden="true" />
        <span>Add account</span>
      </button>
    </header>

    <div class="library-heading-row">
      <div>
        <h2>{libraryTitle}</h2>
        <span class="library-account-count" class:is-filtering={isFiltering}>
          {filteredAccounts.length} {filteredAccounts.length === 1 ? 'account' : 'accounts'}
        </span>
      </div>
      <div class="library-view-controls">
        <div
          class:open={sortMenuOpen}
          class="sort-picker"
          bind:this={sortPicker}
        >
          <button
            class:open={sortMenuOpen}
            class="sort-trigger"
            type="button"
            aria-haspopup="menu"
            aria-expanded={sortMenuOpen}
            aria-controls="account-sort-menu"
            on:click={() => (sortMenuOpen = !sortMenuOpen)}
            on:keydown={handleSortMenuKeydown}
          >
            <span class="sort-trigger-icon" aria-hidden="true"><IconArrowsSort size={17} stroke={1.9} /></span>
            <span class="sort-trigger-copy">
              <small>Sort by</small>
              <strong>{sortMode === 'alphabetical' ? 'Name A-Z' : 'Recently updated'}</strong>
            </span>
            <IconChevronDown class="sort-chevron" size={16} stroke={2} aria-hidden="true" />
          </button>

          {#if sortMenuOpen}
            <div
              id="account-sort-menu"
              class="sort-menu"
              role="menu"
              aria-label="Sort accounts"
              tabindex="-1"
              on:keydown={handleSortMenuKeydown}
              on:focusout={(event) => {
                if (!event.currentTarget.contains(event.relatedTarget)) sortMenuOpen = false;
              }}
            >
              <button
                class:selected={sortMode === 'recent'}
                type="button"
                role="menuitemradio"
                aria-checked={sortMode === 'recent'}
                on:click={() => chooseSortMode('recent')}
              >
                <span class="sort-option-icon" aria-hidden="true"><IconClock size={17} stroke={1.9} /></span>
                <span class="sort-option-copy">
                  <strong>Recently updated</strong>
                  <small>Newest changes first</small>
                </span>
                <span class="sort-option-check" aria-hidden="true">
                  {#if sortMode === 'recent'}<IconCheck size={16} stroke={2.2} />{/if}
                </span>
              </button>
              <button
                class:selected={sortMode === 'alphabetical'}
                type="button"
                role="menuitemradio"
                aria-checked={sortMode === 'alphabetical'}
                on:click={() => chooseSortMode('alphabetical')}
              >
                <span class="sort-option-icon" aria-hidden="true"><IconSortAscendingLetters size={17} stroke={1.9} /></span>
                <span class="sort-option-copy">
                  <strong>Name A-Z</strong>
                  <small>Alphabetical order</small>
                </span>
                <span class="sort-option-check" aria-hidden="true">
                  {#if sortMode === 'alphabetical'}<IconCheck size={16} stroke={2.2} />{/if}
                </span>
              </button>
            </div>
          {/if}
        </div>
        <div class="layout-toggle" aria-label="Account layout">
          <button class:active={libraryLayout === 'grid'} type="button" on:click={() => (libraryLayout = 'grid')}>Grid</button>
          <button class:active={libraryLayout === 'list'} type="button" on:click={() => (libraryLayout = 'list')}>List</button>
        </div>
      </div>
    </div>

    <div
      class:list-layout={libraryLayout === 'list'}
      class:is-filtering={isFiltering}
      class="library-account-grid"
    >
      {#each filteredAccounts as account (account.id)}
        {@const cardIcon = accountIconFor(account)}
        <div
          class="library-card-motion"
          animate:flip={{ duration: 280, easing: quintOut }}
          in:fly={{ y: 10, duration: 220, opacity: 0, easing: cubicOut }}
          out:fade={{ duration: 140 }}
        >
          <AccountCard
            {account}
            layout={libraryLayout}
            selected={showAccountEditor && selectedId === account.id}
            icon={cardIcon}
            status={effectiveStatus(account)}
            updatedLabel={formatDate(account.updatedAt)}
            on:select={(event) => openAccountEditor(event.detail.id)}
            on:toggleFavorite={(event) => toggleFavorite(event.detail.id, event.detail.event)}
            onIconError={hideBrokenCardIcon}
          />
        </div>
      {:else}
        <div
          class="library-empty"
          in:scale={{ duration: 340, start: 0.975, opacity: 0, easing: cubicOut }}
          out:fade={{ duration: 180 }}
        >
          <p class="eyebrow">Nothing here yet</p>
          <h3>{activeLibraryView === 'favorites' ? 'No favorite accounts' : accountCount ? 'No matching accounts' : 'Your vault is empty'}</h3>
          <p>{activeLibraryView === 'favorites' ? 'Star an account to keep it one click away.' : accountCount ? 'Try another search or filter.' : 'Add your first account to start building your library.'}</p>
          {#if !accountCount}
            <button class="primary library-add-button" type="button" on:click={openAddAccountPanel}>
              <span aria-hidden="true">+</span>
              <span>Add account</span>
            </button>
          {/if}
        </div>
      {/each}
    </div>

  </main>
</section>

<style>
  :global {
    .workspace {
      display: grid;
      grid-template-columns: 320px minmax(0, 1fr) 340px;
      gap: 20px;
      margin-top: 20px;
    }

    .workspace {
      grid-template-columns: minmax(250px, 290px) minmax(0, 1fr) minmax(290px, 330px);
      gap: 16px;
    }

    .hero-main,
    .hero-command-center,
    .hero-command-top,
    .hero-brand,
    .hero-context {
      position: relative;
      z-index: 1;
      min-width: 0;
    }

    .hero-command-center {
      display: grid;
      grid-template-columns: minmax(0, 1fr) auto;
      grid-template-rows: auto 1fr;
      min-height: 94px;
      gap: 6px 12px;
      border-left: 1px solid var(--border);
      padding: 9px 12px;
      background:
        repeating-linear-gradient(
          100deg,
          transparent 0 58px,
          color-mix(in srgb, var(--text) 3%, transparent) 59px 60px
        ),
        color-mix(in srgb, var(--panel-strong) 76%, transparent);
    }

    .hero-command-top {
      grid-row: 1;
      grid-column: 2;
      display: flex;
      justify-content: flex-end;
    }

    .hero-command-center .theme-toggle.theme-toggle {
      width: 100px;
      height: 30px;
    }

    .hero-command-center .theme-orb {
      top: 3px;
      left: 3px;
      width: 24px;
      height: 24px;
      transform: translateX(70px);
    }

    .hero-command-center .theme-state {
      font-size: 0.55rem;
    }

    .hero-command-center .theme-state-light {
      left: 11px;
    }

    .hero-command-center .theme-state-dark {
      right: 10px;
    }

    .hero-command-center .theme-icon-sun::before {
      width: 8px;
      height: 8px;
    }

    .hero-command-center .theme-icon-sun::after {
      box-shadow:
        0 -7px 0 var(--gold),
        0 7px 0 var(--gold),
        7px 0 0 var(--gold),
        -7px 0 0 var(--gold),
        5px 5px 0 var(--gold),
        -5px -5px 0 var(--gold),
        5px -5px 0 var(--gold),
        -5px 5px 0 var(--gold);
    }

    .hero-command-center .theme-icon-moon::before,
    .hero-command-center .theme-icon-moon::after {
      width: 13px;
      height: 13px;
    }

    :root[data-theme="dark"] .hero-command-center .theme-toggle.theme-toggle {
      background:
        radial-gradient(circle at 22% 50%, rgba(103, 139, 204, 0.16), transparent 36%),
        linear-gradient(135deg, #111620, #1b2230);
      box-shadow:
        inset 0 1px 0 rgba(255, 255, 255, 0.08),
        0 8px 22px rgba(0, 0, 0, 0.24);
    }

    :root[data-theme="dark"] .hero-command-center .theme-orb {
      background: linear-gradient(145deg, #202a3a, #101722);
      transform: translateX(0);
    }

    .hero-command-center .theme-toggle.theme-toggle:active .theme-orb {
      transform: translateX(70px) scale(0.94);
    }

    :root[data-theme="dark"] .hero-command-center .theme-toggle.theme-toggle:active .theme-orb {
      transform: translateX(0) scale(0.94);
    }

    .workspace.library-shell {
      grid-template-columns: minmax(0, 1fr);
      align-items: start;
      gap: 14px;
      margin-top: 0;
    }

    .library-main {
      display: flex;
      min-width: 0;
      flex-direction: column;
      gap: 14px;
    }

    .library-toolbar {
      display: flex;
      align-items: center;
      gap: 10px;
      border: 1px solid color-mix(in srgb, var(--border) 90%, transparent);
      border-radius: 18px;
      padding: 10px;
      background:
        linear-gradient(180deg, color-mix(in srgb, var(--panel) 94%, white 6%), var(--panel));
      box-shadow: var(--shadow);
    }

    .library-search {
      position: relative;
      display: grid;
      min-width: 0;
      flex: 1;
      grid-template-columns: auto minmax(0, 1fr) auto;
      align-items: center;
      gap: 10px;
      border: 1px solid color-mix(in srgb, var(--border) 88%, #64748b 12%);
      border-radius: 14px;
      padding: 0 10px 0 12px;
      background:
        linear-gradient(180deg, color-mix(in srgb, var(--panel-strong) 94%, white 6%), var(--panel-strong));
      color: var(--muted);
      box-shadow: inset 0 1px 0 color-mix(in srgb, white 5%, transparent);
      transition:
        border-color 180ms ease,
        background-color 180ms ease,
        box-shadow 220ms ease,
        transform 180ms ease;
    }

    .library-search:hover {
      border-color: color-mix(in srgb, var(--accent) 34%, var(--border));
      background:
        linear-gradient(180deg, color-mix(in srgb, var(--panel-strong) 90%, var(--accent) 10%), var(--panel-strong));
    }

    .library-search-icon {
      display: grid;
      width: 18px;
      height: 18px;
      place-items: center;
      color: color-mix(in srgb, var(--muted) 86%, var(--text));
      transition:
        color 180ms ease,
        transform 220ms cubic-bezier(0.16, 1, 0.3, 1);
    }

    .library-search:hover .library-search-icon,
    .library-search:focus-within .library-search-icon {
      color: color-mix(in srgb, var(--accent) 82%, var(--text));
      transform: scale(1.06);
    }

    .library-search.is-filtering .library-search-icon {
      animation: library-search-pulse 900ms ease-in-out infinite;
    }

    .library-search:focus-within,
    .library-search.has-value:focus-within {
      border-color: color-mix(in srgb, var(--accent) 68%, var(--border));
      background:
        linear-gradient(180deg, color-mix(in srgb, var(--panel-strong) 88%, var(--accent) 12%), var(--panel-strong));
      box-shadow:
        0 0 0 3px color-mix(in srgb, var(--accent) 14%, transparent),
        0 10px 24px color-mix(in srgb, var(--accent) 10%, transparent),
        inset 0 1px 0 color-mix(in srgb, white 8%, transparent);
    }

    .library-search input {
      width: 100%;
      min-height: 42px;
      border: 0;
      padding: 0;
      background: transparent;
      color: var(--text);
      font-size: 0.88rem;
      font-weight: 560;
      letter-spacing: -0.01em;
      box-shadow: none;
    }

    .library-search input::placeholder {
      color: color-mix(in srgb, var(--muted) 88%, transparent);
      font-weight: 500;
      transition: color 160ms ease, opacity 160ms ease;
    }

    .library-search:focus-within input::placeholder {
      color: color-mix(in srgb, var(--muted) 68%, transparent);
    }

    .library-search input:focus {
      border: 0;
      background: transparent;
      box-shadow: none;
      outline: none;
      transform: none;
    }

    .library-search input[type='search']::-webkit-search-decoration,
    .library-search input[type='search']::-webkit-search-cancel-button,
    .library-search input[type='search']::-webkit-search-results-button,
    .library-search input[type='search']::-webkit-search-results-decoration {
      display: none;
    }

    .library-search-clear {
      display: inline-grid;
      width: 28px;
      height: 28px;
      place-items: center;
      border: 1px solid transparent;
      border-radius: 999px;
      padding: 0;
      background: color-mix(in srgb, var(--panel-soft) 82%, transparent);
      color: color-mix(in srgb, var(--muted) 90%, var(--text));
      cursor: pointer;
      opacity: 0.86;
      transition:
        opacity 160ms ease,
        background-color 160ms ease,
        border-color 160ms ease,
        color 160ms ease,
        transform 160ms ease;
    }

    .library-search-clear:hover,
    .library-search-clear:focus-visible {
      opacity: 1;
      border-color: color-mix(in srgb, var(--accent) 28%, var(--border));
      background: color-mix(in srgb, var(--accent) 14%, var(--panel-soft));
      color: var(--text);
      outline: none;
      transform: scale(1.04);
    }

    .library-search-shortcut {
      display: inline-flex;
      min-width: 36px;
      height: 28px;
      align-items: center;
      justify-content: center;
      border: 1px solid color-mix(in srgb, var(--border) 82%, #64748b 18%);
      border-radius: 8px;
      padding: 0 7px;
      background: color-mix(in srgb, var(--panel-soft) 78%, transparent);
      color: color-mix(in srgb, var(--muted) 88%, var(--text));
      font-family: inherit;
      font-size: 0.72rem;
      font-weight: 720;
      line-height: 1;
      pointer-events: none;
      box-shadow: inset 0 1px color-mix(in srgb, white 5%, transparent);
    }

    .library-card-motion {
      min-width: 0;
      height: 100%;
    }

    .library-account-grid.is-filtering {
      opacity: 0.78;
      filter: saturate(0.92);
    }

    @media (prefers-reduced-motion: reduce) {
      .library-search,
      .library-search-icon,
      .library-search-clear,
      .library-account-count,
      .library-account-grid {
        transition-duration: 0.01ms !important;
        animation: none !important;
      }

      .library-search.is-filtering .library-search-icon,
      .library-account-grid.is-filtering {
        opacity: 1;
        filter: none;
        transform: none;
      }
    }

    .sort-trigger {
      display: grid;
      min-width: 205px;
      min-height: 42px;
      grid-template-columns: 30px minmax(0, 1fr) auto;
      align-items: center;
      gap: 9px;
      border: 1px solid var(--border);
      border-radius: 12px;
      padding: 5px 9px 5px 6px;
      background: color-mix(in srgb, var(--panel-strong) 88%, transparent);
      color: var(--text);
      box-shadow: 0 8px 20px color-mix(in srgb, var(--page) 72%, transparent);
      text-align: left;
      transition:
        border-color 160ms ease,
        background 160ms ease,
        transform 160ms ease;
    }

    .sort-trigger:hover {
      border-color: color-mix(in srgb, var(--accent) 42%, var(--border));
      background: var(--panel-strong);
      transform: translateY(-1px);
    }

    .sort-trigger.open {
      border-color: color-mix(in srgb, var(--accent) 64%, var(--border));
      background: color-mix(in srgb, var(--accent-soft) 54%, var(--panel-strong));
    }

    .sort-trigger:focus-visible,
    .sort-menu button:focus-visible {
      outline: 2px solid var(--accent);
      outline-offset: 2px;
    }

    .sort-trigger-icon,
    .sort-option-icon {
      display: grid;
      place-items: center;
      border: 1px solid color-mix(in srgb, var(--accent) 22%, var(--border));
      background: var(--accent-soft);
      color: var(--accent);
    }

    .sort-trigger-icon {
      width: 30px;
      height: 30px;
      border-radius: 9px;
    }

    .sort-trigger-copy,
    .sort-option-copy {
      display: grid;
      min-width: 0;
    }

    .sort-trigger-copy small {
      color: var(--muted);
      font-size: 0.58rem;
      font-weight: 750;
      line-height: 1.05;
    }

    .sort-trigger-copy strong {
      overflow: hidden;
      color: var(--text);
      font-size: 0.73rem;
      line-height: 1.25;
      text-overflow: ellipsis;
      white-space: nowrap;
    }

    .sort-trigger.open .sort-chevron {
      transform: rotate(180deg);
    }

    .sort-menu {
      position: absolute;
      top: calc(100% + 8px);
      right: 0;
      z-index: 1;
      display: grid;
      width: 276px;
      gap: 4px;
      border: 1px solid color-mix(in srgb, var(--accent) 22%, var(--border));
      border-radius: 15px;
      padding: 6px;
      background: color-mix(in srgb, var(--panel-strong) 96%, transparent);
      box-shadow: 0 18px 48px color-mix(in srgb, var(--page) 58%, transparent);
      transform-origin: top right;
      animation: sortMenuEnter 150ms cubic-bezier(0.16, 1, 0.3, 1);
    }

    .sort-menu button {
      display: grid;
      width: 100%;
      min-height: 56px;
      grid-template-columns: 34px minmax(0, 1fr) 24px;
      align-items: center;
      gap: 10px;
      border: 1px solid transparent;
      border-radius: 11px;
      padding: 7px 8px;
      background: transparent;
      color: var(--text);
      text-align: left;
      transition:
        background 150ms ease,
        border-color 150ms ease,
        transform 150ms ease;
    }

    .sort-menu button:hover {
      border-color: var(--border);
      background: var(--panel-soft);
      transform: translateX(2px);
    }

    .sort-menu button.selected {
      border-color: color-mix(in srgb, var(--accent) 28%, var(--border));
      background: var(--accent-soft);
    }

    .sort-option-icon {
      width: 34px;
      height: 34px;
      border-radius: 10px;
    }

    .sort-option-copy strong {
      font-size: 0.76rem;
      line-height: 1.25;
    }

    .sort-option-copy small {
      margin-top: 2px;
      color: var(--muted);
      font-size: 0.64rem;
      line-height: 1.25;
    }

    .sort-option-check {
      display: grid;
      width: 24px;
      height: 24px;
      place-items: center;
      border-radius: 8px;
      color: var(--accent);
    }

    .layout-toggle {
      display: grid;
      grid-template-columns: repeat(2, auto);
      gap: 3px;
      border: 1px solid var(--border);
      border-radius: 11px;
      padding: 3px;
      background: var(--panel);
    }

    .layout-toggle button {
      min-height: 30px;
      border: 0;
      border-radius: 7px;
      padding: 0 9px;
      background: transparent;
      color: var(--muted);
      font-size: 0.68rem;
      font-weight: 850;
    }

    .layout-toggle button.active {
      background: var(--accent-soft);
      color: var(--accent);
    }

    .library-account-grid {
      order: 2;
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(260px, 320px));
      justify-content: start;
      gap: 12px;
      transition: opacity 160ms ease, filter 180ms ease;
    }

    .library-account-grid.list-layout {
      grid-template-columns: 1fr;
      gap: 8px;
      max-width: 980px;
    }

    .library-empty {
      grid-column: 1 / -1;
      display: grid;
      width: min(100%, 360px);
      min-height: 240px;
      justify-self: center;
      place-content: center;
      justify-items: center;
      border: 1px dashed var(--border);
      border-radius: 18px;
      padding: 30px;
      background: color-mix(in srgb, var(--panel) 72%, transparent);
      text-align: center;
      transform-origin: center center;
      transition:
        width 320ms cubic-bezier(0.22, 1, 0.36, 1),
        opacity 280ms ease,
        border-color 240ms ease,
        background-color 240ms ease;
      will-change: transform, opacity;
    }

    .library-empty h3,
    .library-empty p {
      margin-bottom: 8px;
    }

    .library-empty > p:not(.eyebrow) {
      max-width: 420px;
      color: var(--muted);
    }

    .library-empty .primary {
      margin-top: 10px;
    }

    @media (prefers-reduced-motion: reduce) {
      .library-empty {
        transition: none;
        will-change: auto;
      }
    }

    .library-search input:focus,
    .library-search input:not(:placeholder-shown) {
      border-color: transparent;
      outline-color: transparent;
      box-shadow: none;
      transform: none;
    }
  

    @media (min-width: 1800px) {
      .shell.vault-layout,
      .shell.vault-layout.side-panel-open {
        width: min(100% - 72px, 1880px);
      }

      .library-account-grid:not(.list-layout) {
        grid-template-columns: repeat(auto-fill, minmax(280px, 320px));
        gap: 14px;
      }

      .library-heading-row h2 {
        letter-spacing: -0.02em;
      }
    }

    .sidebar-toggle,
    .sidebar-close,
    .mobile-sidebar-toggle {
      display: grid;
      width: 34px;
      height: 34px;
      flex: 0 0 auto;
      place-items: center;
      border: 1px solid var(--border);
      border-radius: 10px;
      background: color-mix(in srgb, var(--panel-strong) 84%, transparent);
      color: var(--muted);
    }

    .sidebar-toggle:hover,
    .sidebar-close:hover,
    .mobile-sidebar-toggle:hover {
      border-color: color-mix(in srgb, var(--accent) 34%, var(--border));
      color: var(--text);
    }

    .mobile-sidebar-toggle,
    .sidebar-close {
      display: none;
    }

    .shell.vault-layout.side-panel-open .library-empty {
      width: min(100%, 320px);
      opacity: 0.94;
    }

    @media (max-width: 1120px) {
      .auth-security-icon-fingerprint,
      .auth-security-icon-key {
        display: none;
      }

      .hero {
        grid-template-columns: minmax(0, 1fr) minmax(390px, 0.76fr);
      }

      .workspace {
        grid-template-columns: 300px 1fr;
      }

      .library-account-grid:not(.list-layout) {
        grid-template-columns: repeat(auto-fill, minmax(240px, 300px));
      }

      .add-card:not(.library-add-panel) {
        grid-column: 1 / -1;
      }

      .settings-layout {
        grid-template-columns: 230px minmax(0, 1fr);
      }

      .settings-content {
        padding: 0 24px;
      }

      .pin-change-grid {
        grid-template-columns: minmax(6.5rem, 8rem);
      }
    }
  
  }
</style>
