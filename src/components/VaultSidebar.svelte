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

<style>
  :global {
    .cloud-user,
    .sync-status {
      max-width: 160px;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
      font-size: 0.72rem;
    }

    .sync-status {
      color: #93c5fd !important;
    }

    .lock-button {
      margin-top: 18px;
      border: 1px solid rgba(255, 255, 255, 0.18);
      border-radius: 999px;
      padding: 10px 14px;
      background: rgba(255, 255, 255, 0.1);
      color: white;
      font-weight: 850;
    }

    .vault-actions {
      display: grid;
      gap: 8px;
      margin-top: 18px;
    }

    .vault-actions .lock-button {
      margin-top: 0;
    }

    .import-button {
      display: grid;
      min-height: 40px;
      place-items: center;
      border: 1px solid rgba(255, 255, 255, 0.18);
      border-radius: 999px;
      padding: 10px 14px;
      background: rgba(255, 255, 255, 0.1);
      color: white;
      font-size: 0.86rem;
      font-weight: 850;
    }

    .import-button input {
      display: none;
    }

    .profile-card {
      display: grid;
      gap: 12px;
      border: 1px solid var(--border);
      border-radius: 24px;
      padding: 16px;
      margin-bottom: 16px;
      background:
        radial-gradient(circle at 12% 0%, rgba(47, 140, 255, 0.16), transparent 34%),
        var(--panel-strong);
    }

    .profile-card-header {
      display: grid;
      grid-template-columns: auto minmax(0, 1fr);
      gap: 12px;
      align-items: center;
      min-width: 0;
    }

    .profile-card h3,
    .profile-card p {
      margin: 0;
    }

    .profile-card h3 {
      color: var(--text);
      font-size: 1rem;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }

    .security-copy,
    .profile-message {
      color: var(--muted);
      font-size: 0.82rem;
      line-height: 1.45;
    }

    .profile-avatar {
      display: grid;
      width: 58px;
      height: 58px;
      place-items: center;
      overflow: hidden;
      border: 1px solid rgba(47, 140, 255, 0.32);
      border-radius: 20px;
      background:
        radial-gradient(circle at 30% 20%, rgba(255, 255, 255, 0.92), transparent 28%),
        linear-gradient(135deg, var(--accent), var(--accent-2));
      color: white;
      font-size: 1.4rem;
      font-weight: 950;
      box-shadow: 0 14px 28px rgba(47, 140, 255, 0.16);
    }

    .profile-avatar img {
      width: 100%;
      height: 100%;
      object-fit: cover;
    }

    .profile-actions {
      display: grid;
      grid-template-columns: 1fr auto;
      gap: 8px;
      align-items: center;
    }

    .profile-actions.compact {
      grid-template-columns: 1fr;
    }

    .profile-upload-button {
      min-height: 38px;
      padding: 0 12px;
    }

    :root[data-theme="dark"] .import-button,
    :root[data-theme="dark"] .lock-button {
      border-color: rgba(255, 255, 255, 0.12);
      background: rgba(255, 255, 255, 0.08);
    }

    .vault-action {
      position: relative;
      display: flex;
      min-width: 0;
      min-height: 38px;
      align-items: center;
      justify-content: center;
      gap: 6px;
      margin: 0;
      border: 1px solid color-mix(in srgb, var(--text) 14%, var(--border));
      border-radius: 10px;
      padding: 5px 8px;
      background:
        linear-gradient(180deg, color-mix(in srgb, var(--text) 4%, transparent), transparent),
        color-mix(in srgb, var(--panel-soft) 78%, transparent);
      color: var(--muted);
      box-shadow: inset 0 1px 0 color-mix(in srgb, #ffffff 8%, transparent);
      text-align: left;
      text-decoration: none;
      transform: translateY(0);
      transition:
        border-color 180ms ease,
        background 180ms ease,
        box-shadow 180ms ease,
        color 180ms ease,
        transform 180ms ease;
    }

    .vault-action:hover {
      border-color: color-mix(in srgb, var(--gold) 38%, var(--border));
      background:
        linear-gradient(180deg, color-mix(in srgb, var(--gold) 8%, transparent), transparent),
        color-mix(in srgb, var(--panel-soft) 94%, transparent);
      color: var(--text);
      box-shadow:
        inset 0 1px 0 color-mix(in srgb, #ffffff 12%, transparent),
        0 8px 18px color-mix(in srgb, var(--page) 24%, transparent);
      transform: translateY(-1px);
    }

    .vault-action:active {
      box-shadow: inset 0 1px 4px color-mix(in srgb, var(--page) 30%, transparent);
      transform: translateY(1px) scale(0.985);
    }

    .vault-action:focus-visible {
      border-color: var(--gold);
      outline: 2px solid color-mix(in srgb, var(--gold) 74%, transparent);
      outline-offset: 2px;
    }

    .vault-action-icon {
      display: grid;
      width: 22px;
      height: 22px;
      place-items: center;
      border: 1px solid color-mix(in srgb, currentColor 18%, transparent);
      border-radius: 7px;
      background: color-mix(in srgb, currentColor 7%, transparent);
      color: color-mix(in srgb, var(--text) 78%, var(--muted));
      transition:
        background 180ms ease,
        color 180ms ease;
    }

    .vault-action-copy {
      display: grid;
      min-width: 0;
      gap: 1px;
      line-height: 1;
      white-space: nowrap;
    }

    .vault-action-copy strong {
      color: var(--text);
      font-size: 0.6rem;
      font-weight: 850;
    }

    .vault-action:hover .vault-action-icon {
      background: color-mix(in srgb, var(--gold) 10%, transparent);
      color: var(--gold);
    }

    .vault-action-file {
      position: absolute;
      width: 1px;
      height: 1px;
      overflow: hidden;
      clip: rect(0 0 0 0);
      clip-path: inset(50%);
      white-space: nowrap;
    }

    .hero-lock-action .vault-action-icon {
      border-color: color-mix(in srgb, var(--gold) 34%, transparent);
      background: color-mix(in srgb, var(--gold) 9%, transparent);
      color: var(--gold);
    }

    .vault-sidebar {
      position: sticky;
      top: 12px;
      display: flex;
      width: 268px;
      height: calc(100dvh - 24px);
      flex: 0 0 268px;
      flex-direction: column;
      gap: 10px;
      overflow-x: hidden;
      overflow-y: auto;
      scrollbar-width: thin;
      border: 1px solid color-mix(in srgb, var(--border) 88%, #d8cbb8 12%);
      border-radius: 24px;
      padding: 14px 12px;
      background:
        linear-gradient(180deg, color-mix(in srgb, #f8f3ea 72%, var(--panel-strong) 28%), color-mix(in srgb, #efe6d8 48%, var(--panel) 52%));
      box-shadow:
        inset 0 1px 0 color-mix(in srgb, #ffffff 72%, transparent),
        0 18px 44px color-mix(in srgb, var(--page) 70%, transparent);
      transition:
        width 260ms cubic-bezier(0.16, 1, 0.3, 1),
        flex-basis 260ms cubic-bezier(0.16, 1, 0.3, 1),
        padding 260ms cubic-bezier(0.16, 1, 0.3, 1);
    }

    :root[data-theme="dark"] .vault-sidebar {
      border-color: color-mix(in srgb, var(--border) 90%, #3a342c 10%);
      background:
        linear-gradient(180deg, color-mix(in srgb, #1a1814 58%, var(--panel-strong) 42%), color-mix(in srgb, #12100d 42%, var(--panel) 58%));
      box-shadow:
        inset 0 1px 0 color-mix(in srgb, #ffffff 6%, transparent),
        0 18px 44px rgba(0, 0, 0, 0.34);
    }

    .vault-sidebar.collapsed {
      width: 78px;
      flex-basis: 78px;
      padding-inline: 10px;
    }

    .vault-sidebar-brand {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      padding: 2px 4px 8px;
    }

    .vault-brand-lockup {
      display: flex;
      min-width: 0;
      align-items: center;
      gap: 10px;
    }

    .vault-brand-home {
      display: grid;
      flex: 0 0 auto;
      place-items: center;
      padding: 0;
      border: 0;
      border-radius: 11px;
      background: transparent;
      cursor: pointer;
      transition: transform 160ms ease, box-shadow 160ms ease;
    }

    .vault-brand-home:hover {
      transform: translateY(-1px);
      box-shadow: 0 8px 18px rgba(46, 93, 255, 0.24);
    }

    .vault-brand-home:focus-visible {
      outline: 2px solid var(--primary);
      outline-offset: 3px;
    }

    .vault-brand-icon {
      flex: 0 0 auto;
      border-radius: 11px;
    }

    .vault-brand-copy {
      display: grid;
      min-width: 0;
      gap: 1px;
    }

    .vault-brand-copy span {
      color: var(--muted);
      font-size: 0.62rem;
      font-weight: 800;
      letter-spacing: 0.08em;
      text-transform: uppercase;
    }

    .vault-brand-copy strong {
      overflow: hidden;
      color: var(--text);
      font-size: 1rem;
      font-weight: 850;
      letter-spacing: -0.03em;
      text-overflow: ellipsis;
      white-space: nowrap;
    }

    .vault-sidebar-welcome {
      margin: 0 6px 2px;
      color: var(--muted);
      font-size: 0.74rem;
      line-height: 1.35;
    }

    .vault-sidebar-nav,
    .vault-filter-group {
      display: grid;
      gap: 4px;
    }

    .vault-sidebar-nav {
      border-bottom: 1px solid color-mix(in srgb, var(--border) 88%, transparent);
      padding-bottom: 10px;
    }

    .vault-filter-group > p {
      display: flex;
      align-items: center;
      gap: 6px;
      margin: 8px 8px 4px;
      color: var(--muted);
      font-size: 0.64rem;
      font-weight: 900;
      letter-spacing: 0.1em;
      text-transform: uppercase;
    }

    .vault-filter-group > p span {
      min-width: 0;
    }

    .vault-nav-button {
      display: grid;
      grid-template-columns: auto minmax(0, 1fr) auto;
      align-items: center;
      gap: 8px;
      width: 100%;
      min-height: 38px;
      border: 1px solid transparent;
      border-radius: 12px;
      padding: 8px 10px;
      background: transparent;
      color: var(--muted);
      text-align: left;
    }

    .vault-filter-group .vault-nav-button {
      grid-template-columns: minmax(0, 1fr) auto;
    }

    .vault-nav-button:hover {
      background: color-mix(in srgb, var(--panel-strong) 72%, transparent);
      color: var(--text);
    }

    .vault-nav-button.active {
      border-color: color-mix(in srgb, var(--accent) 24%, var(--border));
      background: color-mix(in srgb, var(--accent-soft) 82%, var(--panel-strong) 18%);
      color: var(--accent);
    }

    .vault-nav-icon {
      display: grid;
      place-items: center;
    }

    .vault-nav-label {
      overflow: hidden;
      font-size: 0.8rem;
      font-weight: 800;
      text-overflow: ellipsis;
      white-space: nowrap;
    }

    .vault-nav-button strong {
      min-width: 24px;
      border-radius: 8px;
      padding: 3px 6px;
      background: color-mix(in srgb, var(--text) 7%, transparent);
      font-size: 0.66rem;
      text-align: center;
    }

    .vault-sidebar-spacer {
      flex: 1 1 auto;
      min-height: 8px;
    }

    .vault-sidebar-controls {
      display: grid;
      gap: 8px;
      border-top: 1px solid color-mix(in srgb, var(--border) 88%, transparent);
      padding-top: 10px;
    }

    .vault-sidebar-meta {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
    }

    .vault-sidebar-count {
      display: flex;
      min-width: 0;
      align-items: center;
      gap: 6px;
      color: var(--muted);
    }

    .vault-sidebar-count strong {
      color: var(--gold);
      font-size: 1.05rem;
      line-height: 1;
    }

    .vault-sidebar-count span {
      overflow: hidden;
      font-size: 0.58rem;
      font-weight: 800;
      letter-spacing: 0.1em;
      text-overflow: ellipsis;
      text-transform: uppercase;
      white-space: nowrap;
    }

    .vault-sidebar-actions {
      display: grid;
      grid-template-columns: repeat(4, minmax(0, 1fr));
      gap: 6px;
    }

    .vault-sidebar-actions.has-sign-out {
      grid-template-columns: repeat(5, minmax(0, 1fr));
    }

    .vault-sidebar-actions .vault-action {
      min-height: 36px;
      padding-inline: 6px;
    }

    .vault-sidebar-actions .vault-action-copy {
      display: none;
    }

    .vault-sidebar-controls .theme-toggle.theme-toggle {
      width: 74px;
      min-width: 74px;
      height: 34px;
    }

    .vault-sidebar-controls .theme-orb {
      top: 3px;
      left: 3px;
      width: 28px;
      height: 28px;
      transform: translateX(40px);
    }

    .vault-sidebar-controls .theme-state {
      font-size: 0.55rem;
    }

    .vault-sidebar-controls .theme-state-light {
      left: 8px;
    }

    .vault-sidebar-controls .theme-state-dark {
      right: 7px;
    }

    :root[data-theme="dark"] .vault-sidebar-controls .theme-orb {
      transform: translateX(0);
    }

    .vault-sidebar-controls .theme-toggle.theme-toggle:active .theme-orb {
      transform: translateX(40px) scale(0.94);
    }

    :root[data-theme="dark"] .vault-sidebar-controls .theme-toggle.theme-toggle:active .theme-orb {
      transform: translateX(0) scale(0.94);
    }

    .vault-sidebar-upgrade {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
      border: 1px solid color-mix(in srgb, var(--accent) 18%, var(--border));
      border-radius: 16px;
      padding: 10px;
      background: color-mix(in srgb, var(--panel-strong) 88%, transparent);
    }

    .vault-sidebar-upgrade-copy {
      display: grid;
      min-width: 0;
      gap: 4px;
    }

    .vault-sidebar-upgrade-copy span {
      color: var(--muted);
      font-size: 0.66rem;
      font-weight: 800;
      letter-spacing: 0.08em;
      text-transform: uppercase;
    }

    .vault-sidebar-upgrade-copy strong {
      color: var(--text);
      font-size: 0.86rem;
    }

    .vault-upgrade-track {
      margin-top: 2px;
    }

    .vault-upgrade-button {
      flex: 0 0 auto;
    }

    .vault-upgrade-icon {
      display: grid;
      width: 100%;
      min-height: 38px;
      place-items: center;
      border: 1px solid color-mix(in srgb, var(--gold) 34%, var(--border));
      border-radius: 12px;
      background: color-mix(in srgb, var(--gold-soft) 72%, transparent);
      color: var(--gold);
    }

    .vault-sidebar-profile {
      border-top: 1px solid color-mix(in srgb, var(--border) 88%, transparent);
      padding-top: 10px;
    }

    .vault-profile-button {
      display: flex;
      width: 100%;
      align-items: center;
      gap: 10px;
      border: 1px solid transparent;
      border-radius: 14px;
      padding: 8px;
      background: transparent;
      color: inherit;
      text-align: left;
      text-decoration: none;
      cursor: pointer;
      font: inherit;
    }

    .vault-profile-button:hover {
      border-color: color-mix(in srgb, var(--accent) 20%, var(--border));
      background: color-mix(in srgb, var(--panel-strong) 72%, transparent);
    }

    .vault-profile-avatar {
      display: grid;
      width: 36px;
      height: 36px;
      flex: 0 0 auto;
      place-items: center;
      overflow: hidden;
      border-radius: 999px;
      background: linear-gradient(135deg, var(--accent), var(--accent-2));
      color: #ffffff;
      font-size: 0.9rem;
      font-weight: 800;
    }

    .vault-profile-avatar img {
      width: 100%;
      height: 100%;
      object-fit: cover;
    }

    .vault-profile-copy {
      display: grid;
      min-width: 0;
      gap: 2px;
    }

    .vault-profile-copy strong {
      overflow: hidden;
      color: var(--text);
      font-size: 0.84rem;
      text-overflow: ellipsis;
      white-space: nowrap;
    }

    .vault-profile-copy span {
      overflow: hidden;
      color: var(--muted);
      font-size: 0.68rem;
      text-overflow: ellipsis;
      white-space: nowrap;
    }

    .vault-sidebar.collapsed .vault-sidebar-brand {
      flex-direction: column;
      align-items: center;
      justify-content: flex-start;
      gap: 8px;
      padding-inline: 0;
    }

    .vault-sidebar.collapsed .vault-brand-lockup {
      justify-content: center;
    }

    .vault-sidebar.collapsed .sidebar-toggle {
      width: 34px;
      height: 34px;
    }

    .vault-sidebar.collapsed .vault-sidebar-welcome,
    .vault-sidebar.collapsed .vault-brand-copy,
    .vault-sidebar.collapsed .vault-nav-label,
    .vault-sidebar.collapsed .vault-filter-group,
    .vault-sidebar.collapsed .vault-sidebar-count span,
    .vault-sidebar.collapsed .vault-profile-copy,
    .vault-sidebar.collapsed .vault-sidebar-upgrade-copy {
      display: none;
    }

    .vault-sidebar.collapsed .vault-nav-button {
      grid-template-columns: 1fr;
      justify-items: center;
      padding-inline: 8px;
    }

    .vault-sidebar.collapsed .vault-nav-button strong {
      position: absolute;
      top: 4px;
      right: 4px;
      min-width: 18px;
      padding: 2px 4px;
      font-size: 0.58rem;
    }

    .vault-sidebar.collapsed .vault-nav-button {
      position: relative;
    }

    .vault-sidebar.collapsed .vault-sidebar-actions {
      grid-template-columns: 1fr;
    }

    .vault-sidebar.collapsed .vault-sidebar-meta {
      flex-direction: column;
    }

    .vault-sidebar.collapsed .vault-sidebar-controls .theme-toggle.theme-toggle {
      width: 42px;
      min-width: 42px;
    }

    .vault-sidebar.collapsed .vault-sidebar-controls .theme-state {
      display: none;
    }
  

    .shell.vault-layout .vault-sidebar {
      flex: 0 0 auto;
      margin-right: 16px;
    }
  
  }
</style>
