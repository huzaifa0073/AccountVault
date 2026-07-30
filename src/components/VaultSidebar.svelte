<script>
  import {
    IconArchive,
    IconCategory,
    IconCrown,
    IconDeviceGamepad2,
    IconDownload,
    IconLayoutSidebar,
    IconLock,
    IconLogout,
    IconMail,
    IconSettings,
    IconStar,
    IconUpload,
    IconX
  } from '@tabler/icons-svelte';

  export let sidebarOpen = true;
  export let mobileSidebarOpen = false;
  export let activePage = 'vault';
  export let activeLibraryView = 'all';
  export let activeCategory = 'All';
  export let activePlatform = 'All';
  export let categories = [];
  export let platforms = [];
  export let favoriteCount = 0;
  export let accountCount = 0;
  export let theme = 'light';
  export let accessEmail = '';
  export let billingPlan = 'free';
  export let currentPlanName = 'Free';
  export let accountAllowanceLabel = '';
  export let accountLimit = Infinity;
  export let currentProfileName = '';
  export let currentProfileInitial = '';
  export let currentProfileAvatar = '';
  export let currentProfileIdentity = '';
  export let categoryCounts = {};
  export let platformCounts = {};

  export let onToggleSidebar = () => {};
  export let onCloseMobileSidebar = () => {};
  export let onOpenHome = () => {};
  export let onShowAllAccounts = () => {};
  export let onShowFavorites = () => {};
  export let onOpenTempMail = () => {};
  export let onOpenSettings = () => {};
  export let onSelectCategory = (_category) => {};
  export let onSelectPlatform = (_platform) => {};
  export let onToggleTheme = () => {};
  export let onExport = () => {};
  export let onImport = (_event) => {};
  export let onLock = () => {};
  export let onSignOut = () => {};
  export let onOpenUpgrade = () => {};

  let importInput;
</script>

<aside
  class="vault-sidebar"
  class:collapsed={!sidebarOpen}
  class:mobile-open={mobileSidebarOpen}
  aria-label="Vault navigation"
>
  <header class="vault-sidebar-brand">
    <div class="vault-brand-lockup">
      <button
        class="vault-brand-home"
        type="button"
        aria-label="Go to home"
        title="Go to home"
        on:click={onOpenHome}
      >
        <img class="vault-brand-icon" src="/vault-icon.svg" alt="" width="34" height="34" />
      </button>
      {#if sidebarOpen}
        <div class="vault-brand-copy">
          <span>Private library</span>
          <strong>Account Vault</strong>
        </div>
      {/if}
    </div>
    <button
      class="sidebar-toggle"
      type="button"
      aria-label={sidebarOpen ? 'Collapse sidebar' : 'Expand sidebar'}
      title={sidebarOpen ? 'Collapse sidebar' : 'Expand sidebar'}
      on:click={onToggleSidebar}
    >
      <IconLayoutSidebar size={18} stroke={1.8} />
    </button>
    <button
      class="sidebar-close"
      type="button"
      aria-label="Close navigation"
      title="Close navigation"
      on:click={onCloseMobileSidebar}
    >
      <IconX size={18} stroke={1.9} />
    </button>
  </header>

  {#if sidebarOpen}
    <p class="vault-sidebar-welcome">Welcome back, {currentProfileName}</p>
  {/if}

  <nav class="vault-sidebar-nav" aria-label="Account views">
    <button
      class:active={activePage === 'vault' && activeLibraryView === 'all' && activeCategory === 'All' && activePlatform === 'All'}
      class="vault-nav-button"
      type="button"
      title="All accounts"
      on:click={onShowAllAccounts}
    >
      <span class="vault-nav-icon" aria-hidden="true"><IconArchive size={18} stroke={1.8} /></span>
      <span class="vault-nav-label">All accounts</span>
      <strong>{accountCount}</strong>
    </button>
    <button
      class:active={activePage === 'vault' && activeLibraryView === 'favorites'}
      class="vault-nav-button"
      type="button"
      title="Favorites"
      on:click={onShowFavorites}
    >
      <span class="vault-nav-icon" aria-hidden="true"><IconStar size={18} stroke={1.8} /></span>
      <span class="vault-nav-label">Favorites</span>
      <strong>{favoriteCount}</strong>
    </button>
    <button
      class:active={activePage === 'temp-mail'}
      class="vault-nav-button"
      type="button"
      title="Temp mail"
      on:click={onOpenTempMail}
    >
      <span class="vault-nav-icon" aria-hidden="true"><IconMail size={18} stroke={1.8} /></span>
      <span class="vault-nav-label">Temp mail</span>
    </button>
    <button
      class:active={activePage === 'settings'}
      class="vault-nav-button"
      type="button"
      title="Settings"
      on:click={onOpenSettings}
    >
      <span class="vault-nav-icon" aria-hidden="true"><IconSettings size={18} stroke={1.8} /></span>
      <span class="vault-nav-label">Settings</span>
    </button>
  </nav>

  <section class="vault-filter-group">
    <p><IconCategory size={14} stroke={1.8} aria-hidden="true" /> <span>Categories</span></p>
    {#each categories.filter((category) => category !== 'All') as category}
      <button
        class:active={activePage === 'vault' && activeLibraryView === 'all' && activeCategory === category}
        class="vault-nav-button"
        type="button"
        title={category}
        on:click={() => onSelectCategory(category)}
      >
        <span class="vault-nav-label">{category}</span>
        <strong>{categoryCounts[category] ?? 0}</strong>
      </button>
    {/each}
  </section>

  <section class="vault-filter-group">
    <p><IconDeviceGamepad2 size={14} stroke={1.8} aria-hidden="true" /> <span>Platforms</span></p>
    {#each platforms.filter((platform) => platform !== 'All') as platform}
      <button
        class:active={activePage === 'vault' && activeLibraryView === 'all' && activePlatform === platform}
        class="vault-nav-button"
        type="button"
        title={platform}
        on:click={() => onSelectPlatform(platform)}
      >
        <span class="vault-nav-label">{platform}</span>
        <strong>{platformCounts[platform] ?? 0}</strong>
      </button>
    {/each}
  </section>

  <div class="vault-sidebar-spacer" aria-hidden="true"></div>

  <section class="vault-sidebar-controls" aria-label="Vault controls">
    <div class="vault-sidebar-meta">
      <button
        class="theme-toggle"
        type="button"
        aria-pressed={theme === 'dark'}
        aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
        on:click={onToggleTheme}
      >
        <span class="theme-state theme-state-light" aria-hidden="true">Light</span>
        <span class="theme-state theme-state-dark" aria-hidden="true">Dark</span>
        <span class="theme-orb" aria-hidden="true">
          <span class="theme-orb-halo"></span>
          <span class="theme-icon theme-icon-sun"></span>
          <span class="theme-icon theme-icon-moon"></span>
        </span>
      </button>

      <div
        class="vault-sidebar-count"
        aria-label={`${accountCount} ${accountCount === 1 ? 'saved account' : 'saved accounts'}`}
        title={`${accountCount} saved accounts`}
      >
        <strong>{accountCount}</strong>
        {#if sidebarOpen}
          <span>{accountCount === 1 ? 'Saved account' : 'Saved accounts'}</span>
        {/if}
      </div>
    </div>

    <div class="vault-sidebar-actions" class:has-sign-out={Boolean(accessEmail)} aria-label="Vault actions">
      <button class="vault-action" type="button" aria-label="Download encrypted backup" title="Export backup" on:click={onExport}>
        <span class="vault-action-icon"><IconDownload size={18} stroke={1.8} /></span>
        {#if sidebarOpen}<span class="vault-action-copy"><strong>Export</strong></span>{/if}
      </button>
      <button class="vault-action" type="button" aria-label="Restore encrypted backup" title="Import backup" on:click={() => importInput?.click()}>
        <span class="vault-action-icon"><IconUpload size={18} stroke={1.8} /></span>
        {#if sidebarOpen}<span class="vault-action-copy"><strong>Import</strong></span>{/if}
      </button>
      <input
        class="vault-action-file"
        bind:this={importInput}
        type="file"
        accept="application/json,.json"
        aria-label="Choose an encrypted backup to restore"
        on:change={onImport}
      />
      <button class="vault-action settings-shortcut" type="button" aria-label="Open account settings" title="Settings" on:click={onOpenSettings}>
        <span class="vault-action-icon"><IconSettings size={18} stroke={1.8} /></span>
        {#if sidebarOpen}<span class="vault-action-copy"><strong>Settings</strong></span>{/if}
      </button>
      <button class="vault-action hero-lock-action" type="button" title="Lock vault" on:click={onLock}>
        <span class="vault-action-icon"><IconLock size={18} stroke={1.8} /></span>
        {#if sidebarOpen}<span class="vault-action-copy"><strong>Lock</strong></span>{/if}
      </button>
      {#if accessEmail}
        <button class="vault-action sign-out-action" type="button" title="Sign out of Google" on:click={onSignOut}>
          <span class="vault-action-icon"><IconLogout size={18} stroke={1.8} /></span>
          {#if sidebarOpen}<span class="vault-action-copy"><strong>Sign out</strong></span>{/if}
        </button>
      {/if}
    </div>
  </section>

  {#if billingPlan === 'free'}
    <div class="vault-sidebar-upgrade">
      {#if sidebarOpen}
        <div class="vault-sidebar-upgrade-copy">
          <span>{currentPlanName} plan</span>
          <strong>{accountAllowanceLabel}</strong>
          {#if Number.isFinite(accountLimit)}
            <div
              class="billing-usage-track vault-upgrade-track"
              role="progressbar"
              aria-label="Account capacity used"
              aria-valuemin="0"
              aria-valuemax={accountLimit}
              aria-valuenow={Math.min(accountCount, accountLimit)}
            >
              <span style={`--usage: ${Math.min(100, (accountCount / accountLimit) * 100)}%`}></span>
            </div>
          {/if}
        </div>
        <button class="primary small vault-upgrade-button" type="button" on:click={onOpenUpgrade}>Upgrade</button>
      {:else}
        <button class="vault-upgrade-icon" type="button" aria-label="Upgrade plan" title="Upgrade plan" on:click={onOpenUpgrade}>
          <IconCrown size={18} stroke={1.8} />
        </button>
      {/if}
    </div>
  {/if}

  <footer class="vault-sidebar-profile">
    <button class="vault-profile-button" type="button" title="Account settings" on:click={onOpenSettings}>
      <span class="vault-profile-avatar" aria-hidden="true">
        {#if currentProfileAvatar}
          <img src={currentProfileAvatar} alt="" referrerpolicy="no-referrer" />
        {:else}
          {currentProfileInitial}
        {/if}
      </span>
      {#if sidebarOpen}
        <span class="vault-profile-copy">
          <strong>{currentProfileName}</strong>
          <span>{currentProfileIdentity || 'Local account'}</span>
        </span>
      {/if}
    </button>
  </footer>
</aside>
