<script>
  import { browser } from '$app/environment';
  import { page } from '$app/stores';
  import { get } from 'svelte/store';
  import { getVaultContext } from '$lib/vault-context.js';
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
  import { toAddForm, toUiAccount, toVaultFields } from '../account-adapter.js';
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

  const vault = getVaultContext();
  const { state, search, libraryLayout, sortMode, form } = vault;

  let sidebarOpen = false;
  let activeCategory = '';
  let activePlatform = '';
  let sortMenuOpen = false;
  let detailAccount = null;
  let formMode = 'add';
  let formAccount = null;
  let formOpen = false;
  let deleteTarget = null;
  let paywallOpen = false;
  let toast = '';
  let saveBusy = false;

  const sortOptions = [
    { id: 'recent', label: 'Recently updated', icon: IconClock },
    { id: 'name', label: 'Name A–Z', icon: IconSortAscendingLetters }
  ];

  $: snap = $state ?? {};
  $: vaultAccounts = snap.accounts ?? [];
  $: accounts = vaultAccounts.map(toUiAccount);
  $: nav = appNav(vaultAccounts);
  $: categories = categoryGroups(vaultAccounts);
  $: platforms = platformGroups(vaultAccounts);
  $: favoritesView = browser && $page.url.searchParams.get('view') === 'favorites';
  let query = '';
  $: storeQuery = $search ?? '';
  $: if (storeQuery !== query) query = storeQuery;
  $: if (query !== storeQuery) search.set(query);
  $: layout = $libraryLayout === 'list' ? 'list' : 'grid';
  $: sort = $sortMode === 'name' ? 'name' : 'recent';
  $: accountLimit = Number.isFinite(snap.accountLimit) ? snap.accountLimit : 100;
  $: planName = snap.currentPlan?.name || 'Free';
  $: userName = snap.currentProfileName || 'Vault';
  $: atLimit = Boolean(snap.atAccountLimit);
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
  $: panelOpen = Boolean(detailAccount) || formOpen;
  $: if (snap.upgradeOpen) paywallOpen = true;
  $: if (detailAccount) {
    const fresh = accounts.find((a) => a.id === detailAccount.id);
    if (fresh && fresh !== detailAccount) detailAccount = fresh;
  }

  function flash(message) {
    toast = message;
    setTimeout(() => (toast = ''), 2200);
  }

  function setLayout(value) {
    libraryLayout.set(value);
  }

  function chooseSort(id) {
    vault.chooseSortMode(id);
    sortMenuOpen = false;
  }

  function openAdd() {
    if (atLimit) {
      vault.openUpgrade();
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
    vault.toggleFavorite(account.id);
  }

  function confirmDelete() {
    if (!deleteTarget) return;
    const name = deleteTarget.title;
    vault.deleteAccount(deleteTarget.id, { confirmDelete: false });
    deleteTarget = null;
    detailAccount = null;
    flash(`${name} deleted`);
  }

  async function onSaved(event) {
    const saved = event.detail;
    saveBusy = true;
    try {
      if (formMode === 'edit' && formAccount) {
        const fields = toVaultFields(saved);
        for (const [key, value] of Object.entries(fields)) {
          if (key === 'gameName') {
            vault.updateEditorPlatform(formAccount.id, value);
          } else if (key === 'loginEmail' || key === 'email') {
            vault.updateAccount(formAccount.id, 'loginEmail', fields.loginEmail);
          } else if (key === 'service') {
            vault.updateAccount(formAccount.id, 'service', value);
          } else {
            vault.updateAccount(formAccount.id, key, value);
          }
        }
        await vault.flushPendingAccountEdits?.();
        flash(`${saved.title || saved.platform} updated`);
      } else {
        form.set(toAddForm(saved));
        await vault.addAccount();
        const err = get(vault.accountCredentialError) || get(vault.platformFieldError);
        if (err) {
          flash(err);
          return;
        }
        flash(`${saved.title || saved.platform} added`);
      }
      formOpen = false;
    } finally {
      saveBusy = false;
    }
  }
</script>

<AppShell
  {nav}
  {categories}
  {platforms}
  bind:activeCategory
  bind:activePlatform
  bind:sidebarOpen
  {userName}
  {planName}
  accountCount={vaultAccounts.length}
  {accountLimit}
  on:upgrade={() => {
    vault.openUpgrade();
    paywallOpen = true;
  }}
  on:lock={() => vault.lockVault()}
  on:export={() => vault.exportEncryptedBackup()}
  on:import={() => vault.importEncryptedBackup()}
  on:signout={() => vault.signOutAccount()}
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
      <div class="w-[220px]">
        <SearchInput bind:value={query} shortcut="/" />
      </div>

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
            on:click={() => chooseSort(option.id)}
          >
            <svelte:fragment slot="icon"><svelte:component this={option.icon} size={15} stroke={1.7} /></svelte:fragment>
          </MenuItem>
        {/each}
      </Menu>

      <Segmented
        value={layout}
        options={[
          { id: 'grid', label: 'Grid' },
          { id: 'list', label: 'List' }
        ]}
        on:change={(e) => setLayout(e.detail)}
      />

      <Button on:click={openAdd} disabled={saveBusy}>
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
              on:favorite={(e) => toggleFavorite(e.detail)}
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
          <Button variant="secondary" href="/app">Back to all accounts</Button>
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
  reason="You have reached the {accountLimit} account limit on the {planName} plan."
  busy={snap.billingBusy}
  on:close={() => {
    paywallOpen = false;
    vault.closeUpgrade();
  }}
  on:checkout={(e) => vault.beginCheckout(e.detail)}
/>

<Toast message={toast} />
