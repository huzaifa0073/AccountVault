<script>
  import { browser } from '$app/environment';
  import { page } from '$app/stores';
  import AccountCard from '../components/AccountCard.svelte';
  import AppShell from '../components/AppShell.svelte';
  import Button from '../components/Button.svelte';
  import EmptyState from '../components/EmptyState.svelte';
  import IconButton from '../components/IconButton.svelte';
  import Menu from '../components/Menu.svelte';
  import MenuItem from '../components/MenuItem.svelte';
  import SearchInput from '../components/SearchInput.svelte';
  import Segmented from '../components/Segmented.svelte';
  import Toast from '../components/Toast.svelte';
  import AccountDetailPanel from '../panels/AccountDetailPanel.svelte';
  import AccountFormPanel from '../panels/AccountFormPanel.svelte';
  import DeleteConfirm from '../panels/DeleteConfirm.svelte';
  import PaywallDialog from '../panels/PaywallDialog.svelte';
  import { demoAccounts, demoProfile } from '../demo-data.js';
  import { appNav, categoryGroups, platformGroups } from '../nav.js';
  import {
    IconArchive,
    IconArrowsSort,
    IconClock,
    IconMenu2,
    IconPlus,
    IconSearch,
    IconSortAscendingLetters,
    IconStar
  } from '../icons.js';

  let accounts = demoAccounts.map((a) => ({ ...a }));
  let query = '';
  let layout = 'grid';
  let sort = 'recent';
  let sortMenuOpen = false;
  let sidebarOpen = false;
  let activeCategory = '';
  let activePlatform = '';

  let detailAccount = null;
  let formMode = 'add';
  let formAccount = null;
  let formOpen = false;
  let deleteTarget = null;
  let paywallOpen = false;
  let toast = '';

  const sortOptions = [
    { id: 'recent', label: 'Recently updated', icon: IconClock },
    { id: 'name', label: 'Name A–Z', icon: IconSortAscendingLetters }
  ];

  $: nav = appNav(accounts);
  $: categories = categoryGroups(accounts);
  $: platforms = platformGroups(accounts);
  // searchParams is unavailable while prerendering, so the view flag is client-only.
  $: favoritesView = browser && $page.url.searchParams.get('view') === 'favorites';
  $: scoped = accounts
    .filter((a) => (favoritesView ? a.favorite : true))
    .filter((a) => (activeCategory ? a.category === activeCategory : true))
    .filter((a) => (activePlatform ? a.platform === activePlatform : true));
  $: filtered = scoped.filter((a) =>
    query
      ? `${a.title} ${a.platform} ${a.email} ${a.username} ${(a.tags || []).join(' ')}`
          .toLowerCase()
          .includes(query.toLowerCase())
      : true
  );
  $: visible =
    sort === 'name' ? [...filtered].sort((a, b) => a.title.localeCompare(b.title)) : filtered;
  $: heading = favoritesView ? 'Favorites' : 'Saved accounts';
  $: countLabel = `${visible.length} ${visible.length === 1 ? 'account' : 'accounts'}${
    query ? ` matching “${query}”` : ''
  }`;
  $: sortLabel = sortOptions.find((o) => o.id === sort)?.label || '';
  $: atLimit = accounts.length >= demoProfile.accountLimit;
  $: panelOpen = Boolean(detailAccount) || formOpen;

  function openAdd() {
    if (atLimit) {
      paywallOpen = true;
      return;
    }
    formMode = 'add';
    formAccount = null;
    detailAccount = null;
    formOpen = true;
  }

  function openDetail(account) {
    formOpen = false;
    detailAccount = account;
  }

  function openEdit(account) {
    detailAccount = null;
    formMode = 'edit';
    formAccount = account;
    formOpen = true;
  }

  function toggleFavorite(account) {
    accounts = accounts.map((a) => (a.id === account.id ? { ...a, favorite: !a.favorite } : a));
    if (detailAccount?.id === account.id) detailAccount = accounts.find((a) => a.id === account.id);
  }

  function confirmDelete() {
    accounts = accounts.filter((a) => a.id !== deleteTarget.id);
    toast = `${deleteTarget.title} deleted`;
    deleteTarget = null;
    detailAccount = null;
    setTimeout(() => (toast = ''), 2200);
  }

  function onSaved(event) {
    const saved = event.detail;
    if (formMode === 'edit' && formAccount) {
      accounts = accounts.map((a) => (a.id === formAccount.id ? { ...a, ...saved } : a));
      toast = `${saved.title} updated`;
    } else {
      accounts = [{ ...saved, id: `new-${accounts.length + 1}`, updatedAt: 'just now' }, ...accounts];
      toast = `${saved.title} added`;
    }
    setTimeout(() => (formOpen = false), 700);
    setTimeout(() => (toast = ''), 2200);
  }
</script>

<AppShell
  {nav}
  {categories}
  {platforms}
  bind:activeCategory
  bind:activePlatform
  bind:sidebarOpen
  userName={demoProfile.name}
  planName={demoProfile.planName}
  accountCount={accounts.length}
  accountLimit={demoProfile.accountLimit}
  on:upgrade={() => (paywallOpen = true)}
  on:lock={() => (toast = 'Vault locked')}
  on:export={() => (toast = 'Vault exported')}
  on:import={() => (toast = 'Import ready')}
>
  <header
    class="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--color-line)] bg-[var(--color-paper)] px-5 py-4"
  >
    <div class="flex min-w-0 items-center gap-2">
      <IconButton label="Open menu" class="lg:hidden" on:click={() => (sidebarOpen = true)}>
        <IconMenu2 size={18} stroke={1.7} />
      </IconButton>
      <div class="min-w-0">
        <h1 class="truncate text-[20px] font-semibold tracking-[-0.03em] text-ink">{heading}</h1>
        <p class="truncate text-[13px] text-mute">{countLabel}</p>
      </div>
    </div>

    <div class="flex flex-wrap items-center gap-2">
      <SearchInput bind:value={query} class="w-[220px]" shortcut="/" />

      <Menu bind:open={sortMenuOpen} align="end" width="w-[210px]">
        <svelte:fragment slot="trigger">
          <button
            type="button"
            class="flex h-11 items-center gap-2 rounded-[var(--radius-md)] border border-[var(--color-line)] bg-[var(--color-paper)] px-3.5 text-[13px] text-ink transition-colors duration-150 hover:bg-[var(--color-paper-3)]"
            aria-haspopup="menu"
            aria-expanded={sortMenuOpen}
            on:click={() => (sortMenuOpen = !sortMenuOpen)}
          >
            <IconArrowsSort size={16} stroke={1.7} />
            <span class="max-sm:hidden">{sortLabel}</span>
          </button>
        </svelte:fragment>

        {#each sortOptions as option (option.id)}
          <MenuItem
            label={option.label}
            selected={sort === option.id}
            on:click={() => {
              sort = option.id;
              sortMenuOpen = false;
            }}
          >
            <svelte:fragment slot="icon"><svelte:component this={option.icon} size={15} stroke={1.7} /></svelte:fragment>
          </MenuItem>
        {/each}
      </Menu>

      <Segmented
        bind:value={layout}
        options={[
          { id: 'grid', label: 'Grid' },
          { id: 'list', label: 'List' }
        ]}
      />

      <Button on:click={openAdd}>
        <IconPlus size={16} stroke={1.9} />
        Add account
      </Button>
    </div>
  </header>

  <div class="flex min-h-0 flex-1">
    <div class="min-w-0 flex-1 overflow-y-auto px-5 py-5">
      {#if visible.length}
        <div
          class={layout === 'grid'
            ? 'grid grid-cols-[repeat(auto-fill,minmax(260px,1fr))] gap-3'
            : 'grid gap-2'}
        >
          {#each visible as account (account.id)}
            <AccountCard
              {account}
              {layout}
              selected={detailAccount?.id === account.id}
              on:click={() => openDetail(account)}
              on:keydown={(e) => (e.key === 'Enter' || e.key === ' ') && openDetail(account)}
            />
          {/each}
        </div>
      {:else if query}
        <EmptyState title="No matches for “{query}”" body="Try a different platform, username, or tag.">
          <svelte:fragment slot="icon"><IconSearch size={20} stroke={1.6} /></svelte:fragment>
          <Button variant="secondary" on:click={() => (query = '')}>Clear search</Button>
        </EmptyState>
      {:else if favoritesView}
        <EmptyState
          title="No favorites yet"
          body="Star the accounts you open most and they will show up here first."
        >
          <svelte:fragment slot="icon"><IconStar size={20} stroke={1.6} /></svelte:fragment>
          <Button variant="secondary" href="/redesign/app">Back to all accounts</Button>
        </EmptyState>
      {:else}
        <EmptyState
          title="Your vault is empty"
          body="Add your first login and keep the username, password, recovery notes, and linked profiles together."
        >
          <svelte:fragment slot="icon"><IconArchive size={20} stroke={1.6} /></svelte:fragment>
          <Button on:click={openAdd}>
            <IconPlus size={16} stroke={1.9} />
            Add your first account
          </Button>
        </EmptyState>
      {/if}
    </div>

    <!-- Below lg the panels float over the list instead of squeezing it. -->
    <div
      class={panelOpen
        ? 'max-lg:fixed max-lg:inset-0 max-lg:z-40 max-lg:flex max-lg:justify-end lg:contents'
        : 'contents'}
    >
      <AccountDetailPanel
        open={Boolean(detailAccount)}
        account={detailAccount || {}}
        backdrop
        backdropClass="lg:hidden"
        on:close={() => (detailAccount = null)}
        on:edit={(e) => openEdit(e.detail)}
        on:delete={(e) => (deleteTarget = e.detail)}
        on:favorite={(e) => toggleFavorite(e.detail)}
      />

      <AccountFormPanel
        bind:open={formOpen}
        mode={formMode}
        account={formAccount}
        backdrop
        backdropClass="lg:hidden"
        on:close={() => (formOpen = false)}
        on:save={onSaved}
      />
    </div>
  </div>
</AppShell>

<DeleteConfirm
  open={Boolean(deleteTarget)}
  name={deleteTarget?.title || 'this account'}
  on:cancel={() => (deleteTarget = null)}
  on:confirm={confirmDelete}
/>

<PaywallDialog
  bind:open={paywallOpen}
  reason="You have reached the {demoProfile.accountLimit} account limit on the Free plan."
  on:close={() => (paywallOpen = false)}
/>

<Toast message={toast} />
