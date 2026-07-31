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
