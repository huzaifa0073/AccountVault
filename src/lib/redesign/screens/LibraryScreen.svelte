<script>
  import { browser } from '$app/environment';
  import { afterNavigate } from '$app/navigation';
  import { page } from '$app/stores';
  import { onDestroy, onMount, tick } from 'svelte';
  import { get } from 'svelte/store';
  import { flip } from 'svelte/animate';
  import { fade, fly } from 'svelte/transition';
  import { cubicOut } from 'svelte/easing';
  import { getVaultContext } from '$lib/vault-context.js';
  import AccountCard from '../components/AccountCard.svelte';
  import AppShell from '../components/AppShell.svelte';
  import Button from '../components/Button.svelte';
  import EmptyState from '../components/EmptyState.svelte';
  import FirstRunWelcome from '../components/FirstRunWelcome.svelte';
  import IconButton from '../components/IconButton.svelte';
  import Menu from '../components/Menu.svelte';
  import MenuItem from '../components/MenuItem.svelte';
  import SearchInput from '../components/SearchInput.svelte';
  import Segmented from '../components/Segmented.svelte';
  import Toast from '../components/Toast.svelte';
  import AccountDetailPanel from '../panels/AccountDetailPanel.svelte';
  import AccountFormPanel from '../panels/AccountFormPanel.svelte';
  import DeleteConfirm from '../panels/DeleteConfirm.svelte';
  import ImportVaultDialog from '../panels/ImportVaultDialog.svelte';
  import PaywallDialog from '../panels/PaywallDialog.svelte';
  import { toAddForm, toUiAccount, toVaultFields } from '../account-adapter.js';
  import { handoffFormFields, takeHandoff } from '../first-account-handoff.js';
  import { clearCheckoutIntent, readCheckoutIntent } from '../pricing.js';
  import { androidApp, isAndroidApp } from '../../../app/android-app-mode.js';
  import { replaceState } from '$app/navigation';
  import {
    accountNeedsBuiltinLogo,
    accountNeedsWebsiteLogo,
    builtinAccountLogo,
    requestWebsiteLogo,
    websiteUrlFromAccount
  } from '../../../app/website-logo-client.js';
  import { appNav, categoryGroups, platformGroups } from '../nav.js';
  import { displayPlatformLogo, platformLogoTileClass } from '../../../app/catalog.js';
  import { backLayer } from '../back-layers.js';
  import {
    IconArrowsSort,
    IconChevronDown,
    IconClock,
    IconLayoutGrid,
    IconList,
    IconPlus,
    IconSearch,
    IconSortAscendingLetters,
    IconSparkles,
    IconStar,
    IconX
  } from '../icons.js';
  import AccountAssistant from '../account-assistant/AccountAssistant.svelte';
  import RecentlyAdded from '../account-assistant/RecentlyAdded.svelte';
  import { COPY as ASSISTANT_COPY } from '../account-assistant/copy.js';
  import { justAddedIds, vaultFocusAccountId } from '../account-assistant/focus.js';
  import { accountsExcludingIds, recentlyAddedStrip } from '../account-assistant/recently-added.js';

  const vault = getVaultContext();
  const { state, search, libraryLayout, sortMode, form } = vault;

  const PANEL_WIDTH = 460;
  const PANEL_MS = 340;

  const NUDGE_KEY = 'loginscout.capacity-nudge-dismissed';

  let sidebarOpen = false;
  let sortMenuOpen = false;
  let mobileSortOpen = false;
  /** @type {string[]} */
  let dismissedNudges = readDismissedNudges();

  function readDismissedNudges() {
    try {
      return browser ? JSON.parse(sessionStorage.getItem(NUDGE_KEY) || '[]') : [];
    } catch {
      return [];
    }
  }

  /** @param {string} kind */
  function dismissNudge(kind) {
    dismissedNudges = [...dismissedNudges, kind];
    try {
      sessionStorage.setItem(NUDGE_KEY, JSON.stringify(dismissedNudges));
    } catch {
      /* private mode: dismissal lasts until reload */
    }
  }

  function openUpgradeFromNudge() {
    vault.openUpgrade();
    paywallOpen = true;
  }
  let detailAccount = null;
  let formMode = 'add';
  let formAccount = null;
  let formOpen = false;
  /** Starting values for a new card handed over from a free tool. */
  let formPrefill = null;
  let arrivalChecked = false;
  let deleteTarget = null;
  let paywallOpen = false;
  let importOpen = false;
  let assistantOpen = false;
  let assistantPrefill = '';
  let toast = '';
  /** @type {'ok' | 'info' | 'danger'} */
  let toastTone = 'ok';
  let checkoutError = '';
  let saveBusy = false;
  const logoHydrateIds = new Set();

  /** Keep panel content mounted while the desktop rail animates closed. */
  let railOpen = false;
  let shellDetail = null;
  let shellFormOpen = false;
  let shellFormMode = 'add';
  let shellFormAccount = null;
  let railCloseTimer = null;
  let isDesktop = browser ? window.matchMedia('(min-width: 1024px)').matches : false;
  let desktopMq = null;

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
  // Keep favorites filter in sync on query-only navigations.
  let librarySearch = $page.url.search;
  afterNavigate(({ to }) => {
    if (to?.url) librarySearch = to.url.search;
    // Library query-only navigations (Favorites, All Accounts, filters)
    // keep this page mounted. Drop the overlay so back/nav cannot trap.
    if (!isDesktop && panelOpen) closePanels();
  });
  $: librarySearch = $page.url.search;
  $: libraryParams = new URLSearchParams(librarySearch);
  $: favoritesView = libraryParams.get('view') === 'favorites';
  $: activeCategory = libraryParams.get('category') || '';
  $: activePlatform = libraryParams.get('platform') || '';
  $: query = String($search ?? '').trim();
  $: layout = $libraryLayout === 'list' ? 'list' : 'grid';
  $: sort = $sortMode === 'name' ? 'name' : 'recent';
  $: accountLimit = Number.isFinite(snap.accountLimit) ? snap.accountLimit : 100;
  $: planName = snap.currentPlan?.name || 'Free';
  $: userName = snap.currentProfileName || 'Vault';
  $: userAvatar = snap.currentProfileAvatar || '';
  $: atLimit = Boolean(snap.atAccountLimit);
  // Heads-up before the free limit surprises someone: at 1 spot left, then when full.
  // Premium holds 100, so only smaller plans get it. Dismissal lasts for the session.
  $: spotsLeft = accountLimit - vaultAccounts.length;
  $: capacityNudge =
    snap.billingReady && snap.billing?.plan === 'free' && accountLimit < 100
      ? atLimit || spotsLeft <= 0
        ? 'full'
        : spotsLeft === 1
          ? 'one'
          : ''
      : '';
  $: showCapacityNudge = Boolean(capacityNudge) && !dismissedNudges.includes(capacityNudge);
  $: scoped = accounts
    .filter((a) => (favoritesView ? a.favorite : true))
    .filter((a) => (activeCategory ? a.category === activeCategory : true))
    .filter((a) => (activePlatform ? a.platform === activePlatform : true));
  $: filtered = scoped.filter((a) => {
    if (!query) return true;
    const haystack = `${a.title} ${a.platform} ${a.email} ${a.username} ${a.displayName || ''} ${(a.tags || []).join(' ')}`.toLowerCase();
    return haystack.includes(query.toLowerCase());
  });
  // Only on the plain "All accounts" view: inside a filter or search it would list
  // accounts that don't match what was picked.
  $: showRecent = !favoritesView && !activeCategory && !activePlatform && !query;
  $: recentAccounts = showRecent
    ? recentlyAddedStrip(vaultAccounts, { visibleCount: filtered.length }).map(toUiAccount)
    : [];
  $: recentIds = new Set(recentAccounts.map((account) => account.id));
  $: gridAccounts = recentAccounts.length ? accountsExcludingIds(filtered, recentIds) : filtered;
  $: visible =
    sort === 'name' ? [...gridAccounts].sort((a, b) => a.title.localeCompare(b.title)) : gridAccounts;
  $: highlightIds = $justAddedIds;
  $: heading = favoritesView
    ? 'Favorites'
    : (activeCategory && categories.find((c) => c.id === activeCategory)?.label) ||
      (activePlatform && platforms.find((p) => p.id === activePlatform)?.label) ||
      'Saved accounts';
  // Phones swap the sidebar filters for one row of chips; one filter at a time.
  $: filterChips = [
    { key: 'all', label: 'All', href: '/app', count: vaultAccounts.length },
    { key: 'favorites', label: 'Favorites', href: '/app?view=favorites', icon: IconStar },
    ...categories.map((c) => ({ key: `category:${c.id}`, label: c.label, href: `/app?category=${encodeURIComponent(c.id)}` })),
    ...platforms.map((p) => ({ key: `platform:${p.id}`, label: p.label, href: `/app?platform=${encodeURIComponent(p.id)}`, logo: p.logo }))
  ];
  $: activeChip = favoritesView
    ? 'favorites'
    : activeCategory
      ? `category:${activeCategory}`
      : activePlatform
        ? `platform:${activePlatform}`
        : 'all';
  $: countLabel = `${filtered.length} ${filtered.length === 1 ? 'account' : 'accounts'}${
    query ? ` matching “${query}”` : ''
  }`;
  $: sortLabel = sortOptions.find((o) => o.id === sort)?.label || '';
  $: panelOpen = Boolean(detailAccount) || formOpen;
  // Phones: Back closes account details or the add/edit form.
  const panelLayer = backLayer(() => closePanels());
  $: panelLayer.sync(browser && !isDesktop && panelOpen);
  $: if (snap.upgradeOpen && !snap.accountLimitPromptOpen) paywallOpen = true;
  $: if (snap.accountLimitPromptOpen) paywallOpen = false;
  $: if (browser && vaultAccounts.length) {
    void hydrateMissingAccountLogos(vaultAccounts);
  }

  $: if (detailAccount) {
    const fresh = accounts.find((a) => a.id === detailAccount.id);
    if (fresh && fresh !== detailAccount) detailAccount = fresh;
  }

  $: if (browser && $vaultFocusAccountId) {
    const focused = accounts.find((item) => item.id === $vaultFocusAccountId);
    if (focused) {
      openDetail(focused);
      vaultFocusAccountId.set('');
    }
  }

  $: if (detailAccount || formOpen) {
    if (railCloseTimer) {
      clearTimeout(railCloseTimer);
      railCloseTimer = null;
    }
    railOpen = true;
    if (detailAccount) {
      shellDetail = detailAccount;
      shellFormOpen = false;
    }
    if (formOpen) {
      shellFormOpen = true;
      shellFormMode = formMode;
      shellFormAccount = formAccount;
      shellDetail = null;
    }
  } else if (railOpen) {
    railOpen = false;
    if (railCloseTimer) clearTimeout(railCloseTimer);
    railCloseTimer = setTimeout(() => {
      shellDetail = null;
      shellFormOpen = false;
      shellFormAccount = null;
      railCloseTimer = null;
    }, PANEL_MS);
  }

  // Runs once, when the vault first opens on this page. If a leftover Premium
  // intent is waiting, delay until billing has loaded so the default Free plan
  // cannot start a second checkout for someone who is already Premium.
  $: if (
    browser &&
    !arrivalChecked &&
    snap.isUnlocked &&
    (!readCheckoutIntent() || snap.billingReady)
  ) {
    arrivalChecked = true;
    void tick().then(handleArrival);
  }

  function handleArrival() {
    // Picked Premium or the free trial before signing up: continue straight to that checkout.
    // The Android app never continues to checkout (Google Play rules).
    const intent = isAndroidApp() ? null : readCheckoutIntent();
    if (intent) {
      const plan = snap.billing?.plan;
      if (plan !== 'premium' && plan !== 'pro') {
        void startIntentCheckout(intent);
        return; // a free-tool draft waits in its tab until the visitor comes back
      }
      clearCheckoutIntent();
    }
    // Arriving from a free tool, or from an "add your first account" link (?add=1 or #add-entry):
    // open the add form, filled with anything the visitor made before signing up.
    const url = new URL(window.location.href);
    const askedToAdd = url.searchParams.get('add') === '1' || url.hash === '#add-entry';
    const draft = handoffFormFields(takeHandoff());
    if (askedToAdd) {
      url.searchParams.delete('add');
      try {
        replaceState(`${url.pathname}${url.search}`, {});
      } catch {
        /* router not ready yet; the flag just stays in the address bar */
      }
    }
    if (draft || askedToAdd) openAdd(draft);
  }

  async function startIntentCheckout(intent) {
    const started = await vault.beginCheckout('premium', intent.interval);
    if (started) {
      clearCheckoutIntent();
      checkoutError = '';
      return true;
    }
    checkoutError = snap.billingMessage || 'Could not start Premium checkout. Try again.';
    flash(checkoutError, 'danger');
    return false;
  }

  function retryCheckout() {
    const intent = readCheckoutIntent();
    if (intent) void startIntentCheckout(intent);
  }

  function closePanels() {
    detailAccount = null;
    closeFormPanel();
  }

  function closeFormPanel() {
    formOpen = false;
    shellFormOpen = false;
    shellFormAccount = null;
    formPrefill = null;
  }

  function closeMobileOverlay() {
    closePanels();
  }

  onMount(() => {
    if (!browser) return;
    desktopMq = window.matchMedia('(min-width: 1024px)');
    const sync = () => {
      isDesktop = desktopMq.matches;
    };
    sync();
    desktopMq.addEventListener('change', sync);
    return () => {
      desktopMq.removeEventListener('change', sync);
    };
  });

  onDestroy(() => {
    if (railCloseTimer) clearTimeout(railCloseTimer);
  });

  async function hydrateMissingAccountLogos(list) {
    const credentials = snap.mailCredentials || {};
    const originCache = new Map();
    let changed = false;
    for (const account of list) {
      if (logoHydrateIds.has(account.id)) continue;
      if (accountNeedsBuiltinLogo(account)) {
        logoHydrateIds.add(account.id);
        vault.updateAccount(account.id, 'iconUrl', builtinAccountLogo(account.gameName));
        changed = true;
        continue;
      }
      if (!accountNeedsWebsiteLogo(account)) continue;
      logoHydrateIds.add(account.id);
      const url = websiteUrlFromAccount(account);
      const originKey = url.split('/').slice(0, 3).join('/');
      let logoUrl = originCache.get(originKey);
      if (logoUrl === undefined) {
        try {
          const result = await requestWebsiteLogo(url, credentials);
          logoUrl = result.ok ? result.logoUrl || '' : '';
        } catch {
          logoUrl = '';
        }
        originCache.set(originKey, logoUrl);
      }
      if (!logoUrl) continue;
      vault.updateAccount(account.id, 'iconUrl', logoUrl);
      if (!account.websiteUrl) vault.updateAccount(account.id, 'websiteUrl', url);
      changed = true;
    }
    if (changed) await vault.flushPendingAccountEdits?.();
  }

  function flash(message, tone = 'ok') {
    toastTone = tone;
    toast = message;
    setTimeout(() => {
      toast = '';
      toastTone = 'ok';
    }, tone === 'danger' ? 4200 : 2200);
  }

  function setLayout(value) {
    libraryLayout.set(value);
  }

  /** @type {{ focus: () => void } | undefined} */
  let desktopSearch;

  /** "/" jumps to search on desktop, like the hint inside the field says. */
  function handleShortcut(event) {
    if (event.key !== '/' || event.defaultPrevented) return;
    if (event.ctrlKey || event.metaKey || event.altKey) return;
    if (!isDesktop || assistantOpen || paywallOpen || importOpen || deleteTarget) return;
    const target = /** @type {HTMLElement | null} */ (event.target);
    if (target?.closest?.('input, textarea, select, [contenteditable=""], [contenteditable="true"]')) return;
    event.preventDefault();
    desktopSearch?.focus();
  }

  function chooseSort(id) {
    vault.chooseSortMode(id);
    sortMenuOpen = false;
    mobileSortOpen = false;
  }

  function openAdd(prefill = null) {
    if (atLimit) {
      vault.openUpgrade('account_limit');
      return;
    }
    formMode = 'add';
    formAccount = null;
    formPrefill = prefill && typeof prefill === 'object' && !(prefill instanceof Event) ? prefill : null;
    detailAccount = null;
    formOpen = true;
  }

  function openDetail(account) {
    formOpen = false;
    detailAccount = account;
  }

  function openLinkedAccount(id) {
    const target = accounts.find((item) => item.id === id);
    if (target) openDetail(target);
  }

  function openEdit(account) {
    detailAccount = null;
    formPrefill = null;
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
    const saved = event.detail || {};
    const complete = typeof saved.onComplete === 'function' ? saved.onComplete : () => {};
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
        complete(true);
        flash(`${saved.title || saved.platform} updated`);
      } else {
        form.set(toAddForm(saved));
        const savedOk = await vault.addAccount();
        const err = get(vault.accountCredentialError) || get(vault.platformFieldError);
        if (savedOk === false || err) {
          complete(false);
          if (get(vault.state)?.accountLimitPromptOpen || atLimit) {
            closeFormPanel();
            return;
          }
          flash(err || 'Could not save this account. Please try again.');
          return;
        }
        complete(true);
        flash(`${saved.title || saved.platform} added`);
      }
      closeFormPanel();
    } catch (err) {
      complete(false);
      flash(err?.message || 'Could not save this account. Please try again.');
    } finally {
      saveBusy = false;
    }
  }
</script>

<svelte:window on:keydown={handleShortcut} />

<AppShell
  {nav}
  {categories}
  {platforms}
  {activeCategory}
  {activePlatform}
  bind:sidebarOpen
  {userName}
  {userAvatar}
  {planName}
  accountCount={vaultAccounts.length}
  {accountLimit}
  on:upgrade={() => {
    vault.openUpgrade();
    paywallOpen = true;
  }}
  on:lock={() => vault.lockVault()}
  on:export={() => vault.exportEncryptedBackup()}
  on:import={() => (importOpen = true)}
  on:signout={() => vault.signOutAccount()}
>
  <!-- Phones: large title, round add button, full-width search and filter chips. -->
  <header class="rd-m-header lg:hidden">
    <div class="flex items-end justify-between gap-3 px-4 pt-4">
      <div class="min-w-0">
        <h1 class="truncate text-[28px] font-bold leading-[1.1] tracking-[-0.035em] text-ink">{favoritesView ? 'Favorites' : 'Accounts'}</h1>
        <p class="mt-0.5 truncate text-[13px] text-mute">{countLabel}</p>
      </div>
      <div class="flex shrink-0 items-center gap-2 pb-0.5">
        <Menu bind:open={mobileSortOpen} align="end" width="w-[210px]">
          <svelte:fragment slot="trigger">
            <button
              type="button"
              class="rd-m-round"
              aria-label="Sort: {sortLabel}"
              aria-haspopup="menu"
              aria-expanded={mobileSortOpen}
              on:click={() => (mobileSortOpen = !mobileSortOpen)}
            >
              <IconArrowsSort size={19} stroke={1.8} />
            </button>
          </svelte:fragment>
          {#each sortOptions as option (option.id)}
            <MenuItem label={option.label} selected={sort === option.id} on:click={() => chooseSort(option.id)}>
              <svelte:fragment slot="icon"><svelte:component this={option.icon} size={15} stroke={1.7} /></svelte:fragment>
            </MenuItem>
          {/each}
        </Menu>
        <button type="button" class="rd-m-round" aria-label={ASSISTANT_COPY.title} on:click={() => (assistantOpen = true)}>
          <IconSparkles size={19} stroke={1.8} />
        </button>
        <button type="button" class="rd-m-round rd-btn-primary" aria-label="Add account" disabled={saveBusy} on:click={() => openAdd()}>
          <IconPlus size={21} stroke={2.2} />
        </button>
      </div>
    </div>
    <div class="px-4 pt-3">
      <SearchInput bind:value={$search} />
    </div>
    {#if filterChips.length > 2}
      <nav class="rd-m-chips" aria-label="Filter accounts">
        {#each filterChips as chip (chip.key)}
          <a
            href={chip.href}
            class="rd-m-chip"
            class:rd-m-chip-active={activeChip === chip.key}
            aria-current={activeChip === chip.key ? 'page' : undefined}
            data-sveltekit-noscroll
            data-sveltekit-replacestate
          >
            {#if chip.logo}
              <span class="flex h-[18px] w-[18px] shrink-0 items-center justify-center overflow-hidden rounded-[5px] {platformLogoTileClass(chip.logo, chip.label)}">
                <img src={displayPlatformLogo(chip.logo, chip.label)} alt="" class="h-full w-full object-contain" />
              </span>
            {:else if chip.icon}
              <svelte:component this={chip.icon} size={14} stroke={2} />
            {/if}
            {chip.label}
          </a>
        {/each}
      </nav>
    {:else}
      <div class="h-3"></div>
    {/if}
  </header>

  <header
    class="relative z-30 flex max-lg:hidden items-center justify-between gap-4 border-b border-[var(--color-line)] bg-[color-mix(in_oklab,var(--color-paper)_35%,transparent)] px-5 py-4 backdrop-blur-md"
  >
    <!-- One row: the title truncates first, then the search field shrinks. -->
    <div class="flex min-w-[140px] shrink items-center gap-2 overflow-hidden">
      <div class="min-w-0 flex-1">
        <h1 class="truncate text-[20px] font-semibold tracking-[-0.03em] text-ink">{heading}</h1>
        <p class="truncate text-[13px] text-mute">{countLabel}</p>
      </div>
    </div>

    <div class="flex flex-auto items-center justify-end gap-2 [&>*:not(:first-child)]:shrink-0">
      <div class="min-w-[160px] max-w-[320px] flex-1">
        <SearchInput bind:this={desktopSearch} bind:value={$search} size="sm" shortcut="/" />
      </div>

      <Menu bind:open={sortMenuOpen} align="end" width="w-[210px]">
        <svelte:fragment slot="trigger">
          <button
            type="button"
            class="flex h-9 items-center gap-1.5 rounded-[var(--radius-md)] px-2.5 text-[13px] text-mute transition-colors duration-150 hover:bg-[var(--color-paper-3)] hover:text-ink aria-expanded:bg-[var(--color-paper-3)] aria-expanded:text-ink"
            aria-label="Sort: {sortLabel}"
            aria-haspopup="menu"
            aria-expanded={sortMenuOpen}
            on:click={() => (sortMenuOpen = !sortMenuOpen)}
          >
            <IconArrowsSort size={15} stroke={1.8} />
            <span class="max-[1359px]:sr-only">{sortLabel}</span>
            <IconChevronDown size={14} stroke={1.8} class="opacity-70" />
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
        size="sm"
        options={[
          { id: 'grid', label: 'Grid view', icon: IconLayoutGrid },
          { id: 'list', label: 'List view', icon: IconList }
        ]}
        on:change={(e) => setLayout(e.detail)}
      />

      <span class="mx-1 h-5 w-px bg-[var(--color-line)]" aria-hidden="true"></span>

      <Button variant="ghost" size="sm" on:click={() => (assistantOpen = true)}>
        <IconSparkles size={16} stroke={1.8} />
        <span class="max-[1359px]:sr-only">{ASSISTANT_COPY.title}</span>
      </Button>

      <Button on:click={openAdd} size="sm" disabled={saveBusy}>
        <IconPlus size={16} stroke={2} />
        Add account
      </Button>
    </div>
  </header>

  {#if snap.billingStatusError}
    <div
      class="mx-5 mt-4 flex flex-wrap items-center justify-between gap-3 rounded-[14px] border border-[color-mix(in_oklab,var(--color-danger)_35%,var(--color-line))] bg-[color-mix(in_oklab,var(--color-danger)_8%,var(--color-paper))] px-4 py-3"
      role="alert"
      data-billing-status-error
    >
      <p class="min-w-0 text-[13px] text-ink">{snap.billingStatusError}</p>
      <Button
        variant="secondary"
        size="sm"
        disabled={Boolean(snap.billingLoading)}
        on:click={() => vault.loadBillingStatus()}
      >
        Retry
      </Button>
    </div>
  {/if}

  {#if checkoutError}
    <div
      class="mx-5 mt-4 max-lg:mx-4 max-lg:mt-3 flex flex-wrap items-center justify-between gap-3 rounded-[14px] border border-[color-mix(in_oklab,var(--color-danger)_35%,var(--color-line))] bg-[color-mix(in_oklab,var(--color-danger)_8%,var(--color-paper))] px-4 py-3"
      role="alert"
    >
      <p class="min-w-0 text-[13px] text-ink">{checkoutError}</p>
      <Button variant="secondary" size="sm" disabled={Boolean(snap.billingBusy)} on:click={retryCheckout}>
        Retry checkout
      </Button>
    </div>
  {/if}

  {#if showCapacityNudge}
    <div
      class="mx-5 mt-4 max-lg:mx-4 max-lg:mt-3 flex flex-wrap items-center justify-between gap-3 rounded-[14px] border border-[color-mix(in_oklab,var(--color-ok)_35%,var(--color-line))] bg-[color-mix(in_oklab,var(--color-ok)_8%,var(--color-paper))] px-4 py-3"
      role="status"
      data-capacity-nudge={capacityNudge}
    >
      <p class="min-w-0 flex-1 text-[13px] text-ink">
        {#if $androidApp}
          <!-- Android app (Google Play): say it plainly, with no button to buy. -->
          <b>{capacityNudge === 'one' ? '1 spot left' : 'Your vault is full'}</b> ({vaultAccounts.length} of {accountLimit}).
          Room for 100 accounts is part of LoginScout Premium.
        {:else if capacityNudge === 'one'}
          <b>1 spot left</b> in your free vault. Premium holds 100, so your alts never run out of room.
        {:else}
          <b>Your vault is full</b> ({accountLimit} of {accountLimit}). Premium holds 100 accounts.
        {/if}
      </p>
      <div class="flex items-center gap-1">
        {#if !$androidApp}
          <Button size="sm" on:click={openUpgradeFromNudge}>
            {capacityNudge === 'one' ? 'See Premium' : 'Get more room'}
          </Button>
        {/if}
        <IconButton label="Dismiss" on:click={() => dismissNudge(capacityNudge)}>
          <IconX size={16} stroke={1.8} />
        </IconButton>
      </div>
    </div>
  {/if}

  <div class="flex min-h-0 flex-1">
    <div class="rd-m-scroll min-w-0 flex-1 overflow-y-auto px-5 py-5 max-lg:px-4 max-lg:pb-6 max-lg:pt-3">
      {#if recentAccounts.length}
        <RecentlyAdded
          accounts={recentAccounts}
          {highlightIds}
          selectedId={detailAccount?.id || ''}
          on:open={(e) => openDetail(e.detail)}
          on:favorite={(e) => toggleFavorite(e.detail)}
        />
      {/if}
      <div
        class={!isDesktop
          ? 'grid gap-2'
          : layout === 'grid'
            ? 'grid grid-cols-[repeat(auto-fill,minmax(260px,1fr))] gap-3'
            : 'grid gap-2'}
      >
        {#each visible as account (account.id)}
          <div
            class="min-w-0"
            class:just-added={highlightIds.includes(account.id)}
            animate:flip={{ duration: 300, easing: cubicOut }}
            in:fly|local={{ y: 12, duration: 240, easing: cubicOut, opacity: 0 }}
            out:fade|local={{ duration: 160 }}
          >
            <AccountCard
              {account}
              layout={isDesktop ? layout : 'compact'}
              selected={detailAccount?.id === account.id || shellDetail?.id === account.id}
              on:click={() => openDetail(account)}
              on:favorite={(e) => toggleFavorite(e.detail)}
              on:keydown={(e) => (e.key === 'Enter' || e.key === ' ') && openDetail(account)}
            />
          </div>
        {/each}
      </div>

      {#if !visible.length}
        <div class="pt-2" in:fade={{ duration: 180, delay: 80 }}>
          {#if query}
            <EmptyState title="No matches for “{query}”" body="Try a different platform, username, or tag.">
              <svelte:fragment slot="icon"><IconSearch size={20} stroke={1.6} /></svelte:fragment>
              <Button variant="secondary" on:click={() => search.set('')}>Clear search</Button>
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
            <FirstRunWelcome
              on:paste={(e) => {
                assistantPrefill = e.detail;
                assistantOpen = true;
              }}
              on:add={() => openAdd()}
              on:import={() => (importOpen = true)}
            />
          {/if}
        </div>
      {/if}
    </div>

    {#if isDesktop}
      <!-- Desktop: width-collapsing rail so the list expands smoothly -->
      <aside
        class="relative h-full shrink-0 overflow-hidden"
        style="width: {railOpen ? `${PANEL_WIDTH}px` : '0px'}; transition: width {PANEL_MS}ms cubic-bezier(0.22, 1, 0.36, 1);"
        aria-hidden={!railOpen}
      >
        <div class="h-full" style="width: {PANEL_WIDTH}px">
          {#if shellDetail}
            <AccountDetailPanel
              open
              account={shellDetail}
              {accounts}
              mode="docked"
              on:close={() => (detailAccount = null)}
              on:edit={(e) => openEdit(e.detail)}
              on:delete={(e) => (deleteTarget = e.detail)}
              on:favorite={(e) => toggleFavorite(e.detail)}
              on:openLinked={(e) => openLinkedAccount(e.detail)}
            />
          {:else if shellFormOpen}
            <AccountFormPanel
              open={formOpen || shellFormOpen}
              mode={shellFormMode}
              account={shellFormAccount}
              prefill={formPrefill}
              slideMode="docked"
              on:close={() => (formOpen = false)}
              on:save={onSaved}
              on:openLinked={(e) => openLinkedAccount(e.detail)}
            />
          {/if}
        </div>
      </aside>
    {/if}
  </div>

  {#if !isDesktop && panelOpen}
    <!-- Direct child of .rd-shell-main so it stacks above the library header. -->
    <div class="rd-mobile-overlay" transition:fade={{ duration: 180 }}>
      {#if detailAccount}
        <AccountDetailPanel
          open
          account={detailAccount}
          {accounts}
          backdrop
          mode="overlay"
          on:close={closeMobileOverlay}
          on:edit={(e) => openEdit(e.detail)}
          on:delete={(e) => (deleteTarget = e.detail)}
          on:favorite={(e) => toggleFavorite(e.detail)}
          on:openLinked={(e) => openLinkedAccount(e.detail)}
        />
      {:else if formOpen}
        <AccountFormPanel
          bind:open={formOpen}
          mode={formMode}
          account={formAccount}
          prefill={formPrefill}
          backdrop
          slideMode="overlay"
          on:close={closeMobileOverlay}
          on:save={onSaved}
          on:openLinked={(e) => openLinkedAccount(e.detail)}
        />
      {/if}
    </div>
  {/if}
</AppShell>

<DeleteConfirm
  open={Boolean(deleteTarget)}
  name={deleteTarget?.title || 'this account'}
  oncancel={() => (deleteTarget = null)}
  onconfirm={confirmDelete}
  on:cancel={() => (deleteTarget = null)}
  on:confirm={confirmDelete}
/>

<PaywallDialog
  bind:open={paywallOpen}
  title={atLimit ? 'Your vault is full' : 'Upgrade to Premium'}
  reason={atLimit
    ? `The ${planName} plan holds ${accountLimit} accounts. Premium holds 100, so every alt gets a spot.`
    : 'Room for 100 accounts, plus a private inbox and burner numbers.'}
  note={atLimit ? `The ${accountLimit} accounts you already saved stay right where they are.` : ''}
  busy={snap.billingBusy}
  message={snap.billingMessage}
  on:close={() => {
    paywallOpen = false;
    vault.closeUpgrade();
  }}
  on:checkout={(e) => vault.beginCheckout('premium', e.detail)}
/>

<ImportVaultDialog
  bind:open={importOpen}
  on:limit={() => {
    vault.openUpgrade('account_limit');
  }}
  on:imported={(e) => {
    if (e.detail?.kind === 'accounts' && e.detail.added) {
      toast = `Imported ${e.detail.added} account${e.detail.added === 1 ? '' : 's'}.`;
    } else if (e.detail?.kind === 'vault-backup') {
      toast = 'Backup imported. Unlock with that backup’s PIN.';
    }
  }}
/>

<AccountAssistant bind:open={assistantOpen} bind:prefill={assistantPrefill} />

<Toast message={toast} tone={toastTone} />

<style>
  :global(.just-added) {
    animation: aa-library-highlight 2.4s ease-out;
    border-radius: 18px;
  }
  @keyframes aa-library-highlight {
    0% { box-shadow: 0 0 0 0 color-mix(in oklab, var(--color-ok) 55%, transparent); }
    100% { box-shadow: 0 0 0 10px transparent; }
  }
  @media (prefers-reduced-motion: reduce) {
    :global(.just-added) {
      animation: none;
      outline: 2px solid var(--color-ok);
      outline-offset: 2px;
    }
  }

  .rd-m-header {
    position: relative;
    z-index: 30;
    border-bottom: 1px solid color-mix(in oklab, var(--color-line) 70%, transparent);
    background: color-mix(in oklab, var(--color-paper) 55%, transparent);
    backdrop-filter: blur(16px);
    -webkit-backdrop-filter: blur(16px);
  }

  .rd-m-chips {
    display: flex;
    gap: 8px;
    overflow-x: auto;
    padding: 12px 16px 12px;
    scrollbar-width: none;
    -webkit-overflow-scrolling: touch;
  }

  .rd-m-chips::-webkit-scrollbar {
    display: none;
  }

  .rd-m-chip {
    display: inline-flex;
    flex-shrink: 0;
    align-items: center;
    gap: 6px;
    height: 34px;
    padding: 0 14px;
    border-radius: 999px;
    border: 1px solid var(--color-line);
    background: var(--color-paper);
    color: var(--color-ink-2);
    font-size: 13px;
    font-weight: 500;
    white-space: nowrap;
    -webkit-tap-highlight-color: transparent;
    transition:
      background-color 160ms ease,
      border-color 160ms ease,
      color 160ms ease,
      transform 120ms ease;
  }

  .rd-m-chip:active {
    transform: scale(0.95);
  }

  .rd-m-chip-active {
    border-color: transparent;
    background: var(--color-ink);
    color: var(--color-paper);
  }
</style>
