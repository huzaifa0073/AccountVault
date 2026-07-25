<script>
  import { fade, scale } from 'svelte/transition';
  import { cubicOut } from 'svelte/easing';
  import {
    IconArrowsSort,
    IconCheck,
    IconChevronDown,
    IconClock,
    IconMenu2,
    IconSortAscendingLetters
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
      <label class="library-search">
        <span aria-hidden="true">⌕</span>
        <input bind:value={search} placeholder="Search by account, game, email, username, or notes..." />
      </label>
      <button class="primary library-add-button" type="button" on:click={openAddAccountPanel}>
        <span aria-hidden="true">+</span>
        <span>Add account</span>
      </button>
    </header>

    <div class="library-heading-row">
      <div>
        <h2>{libraryTitle}</h2>
        <span>{filteredAccounts.length} {filteredAccounts.length === 1 ? 'account' : 'accounts'}</span>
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

    <div class:list-layout={libraryLayout === 'list'} class="library-account-grid">
      {#each filteredAccounts as account}
        {@const cardIcon = accountIconFor(account)}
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
