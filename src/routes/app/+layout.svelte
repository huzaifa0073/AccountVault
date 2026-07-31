<script>
  import { page } from '$app/stores';
  import { goto } from '$app/navigation';
  import { browser } from '$app/environment';
  import Paywall from '../../Paywall.svelte';
  import { VaultSidebar } from '../../components/index.js';
  import { getVaultContext } from '$lib/vault-context.js';

  const vault = getVaultContext();
  const {
    state,
    sidebarOpen,
    mobileSidebarOpen,
    activeLibraryView,
    activeCategory,
    activePlatform,
    theme
  } = vault;

  $: snap = $state ?? {};
  $: activePage = $page.url.pathname.startsWith('/app/settings')
    ? 'settings'
    : $page.url.pathname.startsWith('/app/temp-mail')
      ? 'temp-mail'
      : 'vault';

  $: if (browser && snap && !snap.appBooting && snap.isUnlocked === false) {
    void goto('/login', { replaceState: true });
  }
</script>

{#if snap?.isUnlocked}
  <main
    class="shell"
    class:side-panel-open={snap.sidePanelActive}
    class:vault-layout={true}
    class:sidebar-collapsed={!$sidebarOpen}
  >
    {#if $mobileSidebarOpen || (activePage === 'vault' && snap.sidePanelActive)}
      <button
        class="sidebar-backdrop"
        type="button"
        aria-label="Close panel"
        on:click={vault.closeMobileOverlays}
      ></button>
    {/if}

    <VaultSidebar
      bind:sidebarOpen={$sidebarOpen}
      bind:mobileSidebarOpen={$mobileSidebarOpen}
      bind:activeLibraryView={$activeLibraryView}
      bind:activeCategory={$activeCategory}
      bind:activePlatform={$activePlatform}
      {activePage}
      categories={snap.categories}
      platforms={snap.platforms}
      favoriteCount={snap.favoriteCount}
      accountCount={snap.accounts?.length ?? 0}
      theme={$theme}
      accessEmail={snap.accessEmail}
      billingPlan={snap.billing?.plan}
      currentPlanName={snap.currentPlan?.name}
      accountAllowanceLabel={snap.accountAllowanceLabel}
      accountLimit={snap.accountLimit}
      currentProfileName={snap.currentProfileName}
      currentProfileInitial={snap.currentProfileInitial}
      currentProfileAvatar={snap.currentProfileAvatar}
      currentProfileIdentity={snap.currentProfileIdentity}
      categoryCounts={snap.categoryCounts}
      platformCounts={snap.platformCounts}
      onToggleSidebar={vault.toggleSidebar}
      onCloseMobileSidebar={vault.closeMobileSidebar}
      onOpenHome={() => {
        vault.openVault();
        vault.showAllAccounts();
        vault.closeMobileSidebar();
      }}
      onShowAllAccounts={() => {
        vault.openVault();
        vault.showAllAccounts();
        vault.closeMobileSidebar();
      }}
      onShowFavorites={() => {
        vault.openVault();
        vault.showFavoriteAccounts();
        vault.closeMobileSidebar();
      }}
      onOpenTempMail={() => vault.openTempMail()}
      onOpenSettings={() => vault.openSettings()}
      onSelectCategory={(category) => {
        vault.openVault();
        activeLibraryView.set('all');
        activeCategory.set(category);
        activePlatform.set('All');
        vault.closeMobileSidebar();
      }}
      onSelectPlatform={(platform) => {
        vault.openVault();
        activeLibraryView.set('all');
        activePlatform.set(platform);
        activeCategory.set('All');
        vault.closeMobileSidebar();
      }}
      onToggleTheme={vault.toggleTheme}
      onExport={vault.exportEncryptedBackup}
      onImport={vault.importEncryptedBackup}
      onLock={vault.lockVault}
      onSignOut={vault.signOutGoogle}
      onOpenUpgrade={vault.openUpgrade}
    />

    <div class="shell-content">
      <slot />
    </div>

    {#if snap.upgradeOpen}
      <div
        class="upgrade-backdrop"
        role="presentation"
        tabindex="-1"
        on:click={(event) => event.target === event.currentTarget && vault.closeUpgrade()}
        on:keydown={(event) => event.key === 'Escape' && vault.closeUpgrade()}
      >
        <div class="upgrade-dialog" role="dialog" aria-modal="true" aria-labelledby="paywall-title">
          <Paywall
            billing={snap.billing}
            busy={snap.billingBusy}
            message={snap.billingMessage}
            onClose={vault.closeUpgrade}
            onCheckout={vault.beginCheckout}
          />
        </div>
      </div>
    {/if}
  </main>
{/if}

<style>
  :global {
    .shell-content {
      flex: 1 1 auto;
      min-width: 0;
      width: 100%;
    }

    .shell.vault-layout {
      display: flex;
      align-items: stretch;
      gap: 0;
      width: min(100% - 48px, 1760px);
      margin-inline: auto;
      padding: 12px 0 18px;
      transition: none;
    }

    .shell.vault-layout .shell-content {
      flex: 1 1 auto;
      min-width: 0;
    }

    .sidebar-backdrop {
      display: none;
    }

    .upgrade-backdrop {
      position: fixed;
      z-index: 100;
      inset: 0;
      display: grid;
      place-items: center;
      overflow-y: auto;
      padding: 28px;
      background: color-mix(in srgb, #050a12 72%, transparent);
      -webkit-backdrop-filter: blur(14px) saturate(110%);
      backdrop-filter: blur(14px) saturate(110%);
      animation: upgrade-backdrop-in 180ms ease-out both;
    }

    .upgrade-dialog {
      width: min(520px, 100%);
      max-height: calc(100dvh - 56px);
      overflow-y: auto;
      border: 0;
      border-radius: 26px;
      padding: 0;
      background: transparent;
      color: var(--text);
      box-shadow: none;
      animation: upgrade-dialog-in 260ms cubic-bezier(0.16, 1, 0.3, 1) both;
    }

    .shell.vault-layout.side-panel-open {
      width: min(100% - 48px, 1760px);
      min-height: 0;
      margin-inline: auto;
      padding: 12px 0 18px;
    }

    .shell.side-panel-open .shell-content {
      padding: 32px clamp(14px, 2vw, 28px);
    }

    .shell.vault-layout.side-panel-open .shell-content {
      padding: 0 16px 0 0;
    }

    @media (min-width: 2400px) {
      .shell.vault-layout,
      .shell.vault-layout.side-panel-open {
        width: min(100% - 96px, 2040px);
      }
    }

    @media (max-width: 560px) {
      .upgrade-backdrop {
        place-items: end center;
        padding: 0;
      }

      .upgrade-dialog {
        max-height: 94dvh;
        border-radius: 22px 22px 0 0;
        padding: 0;
      }
    }

    @media (prefers-reduced-motion: reduce) {
      .upgrade-backdrop,
      .upgrade-dialog {
        animation: none;
      }
    }
  }
</style>
