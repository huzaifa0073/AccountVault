<script>
  import {
    LibraryView,
    AccountDetailPanel,
    AddAccountPanel
  } from '../../components/index.js';
  import { getVaultContext } from '$lib/vault-context.js';

  const vault = getVaultContext();
  const {
    state,
    search,
    libraryLayout,
    sortMode,
    sortMenuOpen,
    activeLibraryView,
    showAccountEditor,
    showAddPanel,
    accountPanelMenuOpen,
    accountCreateBusy,
    addAccountMode,
    form,
    platformQuery,
    gamePickerOpen,
    platformSuggestIndex,
    platformFieldError,
    showFormPassword,
    accountCredentialError,
    formSections,
    showSelectedPassword,
    detailSections,
    cloudUsername
  } = vault;

  $: snap = $state ?? {};

  let sortPicker;
  let accountPanelMenu;
  let addPanelElement;

  $: vault.setSortPicker(sortPicker);
  $: vault.setAccountPanelMenu(accountPanelMenu);
  $: vault.setAddPanelElement(addPanelElement);
</script>

<svelte:head>
  <title>Library · Account Vault</title>
</svelte:head>

<LibraryView
  filteredAccounts={snap.filteredAccounts}
  bind:search={$search}
  bind:libraryLayout={$libraryLayout}
  bind:sortMenuOpen={$sortMenuOpen}
  bind:sortPicker
  sortMode={$sortMode}
  libraryTitle={snap.libraryTitle}
  showAccountEditor={$showAccountEditor}
  selectedId={snap.selectedId}
  activeLibraryView={$activeLibraryView}
  accountCount={snap.accounts?.length ?? 0}
  toggleMobileSidebar={vault.toggleMobileSidebar}
  openAddAccountPanel={vault.openAddAccountPanel}
  handleSortMenuKeydown={vault.handleSortMenuKeydown}
  chooseSortMode={vault.chooseSortMode}
  openAccountEditor={vault.openAccountEditor}
  toggleFavorite={vault.toggleFavorite}
  hideBrokenCardIcon={vault.hideBrokenCardIcon}
/>

<aside
  class="vault-panel-slot"
  class:open={snap.sidePanelActive}
  aria-hidden={!snap.sidePanelActive}
>
  {#if $showAccountEditor && snap.selectedAccount}
    <AccountDetailPanel
      selectedAccount={snap.selectedAccount}
      bind:accountPanelMenuOpen={$accountPanelMenuOpen}
      bind:accountPanelMenu
      bind:showSelectedPassword={$showSelectedPassword}
      bind:detailSections={$detailSections}
      accountPanelEditing={snap.accountPanelEditing}
      accountEditDirty={snap.accountEditDirty}
      editorSaveStatus={snap.editorSaveStatus}
      copiedEditorField={snap.copiedEditorField}
      editorCredentialError={snap.editorCredentialError}
      linkedSectionError={snap.linkedSectionError}
      linksSectionError={snap.linksSectionError}
      hideBrokenCardIcon={vault.hideBrokenCardIcon}
      toggleFavorite={vault.toggleFavorite}
      setAccountPanelEditing={vault.setAccountPanelEditing}
      closeAccountEditor={vault.closeAccountEditor}
      deleteAccount={vault.deleteAccount}
      cancelAccountPanelEdits={vault.cancelAccountPanelEdits}
      saveAccountPanelEdits={vault.saveAccountPanelEdits}
      editorPlatformOptions={vault.editorPlatformOptions}
      updateEditorPlatform={vault.updateEditorPlatform}
      updateAccount={vault.updateAccount}
      updateAccountStatus={vault.updateAccountStatus}
      handleCredentialKeydown={vault.handleCredentialKeydown}
      copyEditorValue={vault.copyEditorValue}
      filledLinkedAccounts={vault.filledLinkedAccounts}
      manageLinkedAccounts={vault.manageLinkedAccounts}
      addLinkedAccount={vault.addLinkedAccount}
      linkedAccountIsComplete={vault.linkedAccountIsComplete}
      updateLinkedAccount={vault.updateLinkedAccount}
      removeLinkedAccount={vault.removeLinkedAccount}
      filledQuickLinks={vault.filledQuickLinks}
      manageQuickLinks={vault.manageQuickLinks}
      addFortniteTrackerLink={vault.addFortniteTrackerLink}
      addAccountLink={vault.addAccountLink}
      quickLinkIsComplete={vault.quickLinkIsComplete}
      updateAccountLink={vault.updateAccountLink}
      openExternalLink={vault.openExternalLink}
      removeAccountLink={vault.removeAccountLink}
      toggleDetailSection={vault.toggleDetailSection}
      vaultUsername={snap.accessEmail || $cloudUsername}
      onOpenTempMail={vault.openTempMail}
    />
  {/if}

  {#if $showAddPanel}
    <AddAccountPanel
      bind:addPanelElement
      bind:addAccountMode={$addAccountMode}
      bind:form={$form}
      bind:platformQuery={$platformQuery}
      bind:gamePickerOpen={$gamePickerOpen}
      bind:platformSuggestIndex={$platformSuggestIndex}
      bind:platformFieldError={$platformFieldError}
      bind:showFormPassword={$showFormPassword}
      bind:accountCredentialError={$accountCredentialError}
      bind:formSections={$formSections}
      platformPreview={snap.platformPreview}
      platformMatches={snap.platformMatches}
      platformMenuCaption={snap.platformMenuCaption}
      accountCreateBusy={$accountCreateBusy}
      vaultUsername={snap.accessEmail || $cloudUsername}
      mailCredentials={snap.mailCredentials}
      onOpenTempMail={vault.openTempMail}
      closeAddAccountPanel={vault.closeAddAccountPanel}
      setAddAccountMode={vault.setAddAccountMode}
      platformInitial={vault.platformInitial}
      hideBrokenPlatformLogo={vault.hideBrokenPlatformLogo}
      openPlatformPicker={vault.openPlatformPicker}
      onPlatformQueryInput={vault.onPlatformQueryInput}
      onPlatformQueryKeydown={vault.onPlatformQueryKeydown}
      onPlatformQueryBlur={vault.onPlatformQueryBlur}
      clearPlatformSelection={vault.clearPlatformSelection}
      choosePlatformSuggestion={vault.choosePlatformSuggestion}
      platformSuggestionDescription={vault.platformSuggestionDescription}
      updateFormStatus={vault.updateFormStatus}
      toggleFormSection={vault.toggleFormSection}
      formSectionActionLabel={vault.formSectionActionLabel}
      removeLinkedFromForm={vault.removeLinkedFromForm}
      addLinkedToForm={vault.addLinkedToForm}
      removeLinkFromForm={vault.removeLinkFromForm}
      addLinkToForm={vault.addLinkToForm}
      addAccount={vault.addAccount}
    />
  {/if}
</aside>

<style>
  :global {
    .vault-panel-slot {
      position: fixed;
      z-index: 90;
      top: 12px;
      right: 12px;
      bottom: 12px;
      display: flex;
      width: min(420px, calc(100vw - 24px));
      min-width: 0;
      height: auto;
      max-height: calc(100dvh - 24px);
      overflow: hidden;
      border-radius: 24px;
      opacity: 0;
      pointer-events: none;
      visibility: hidden;
      transform: translate3d(calc(100% + 28px), 0, 0);
      backface-visibility: hidden;
      contain: layout paint style;
      transition:
        transform 240ms cubic-bezier(0.16, 1, 0.3, 1),
        opacity 160ms ease,
        visibility 0s linear 240ms;
    }

    .vault-panel-slot.open {
      opacity: 1;
      pointer-events: auto;
      visibility: visible;
      transform: translate3d(0, 0, 0);
      transition:
        transform 240ms cubic-bezier(0.16, 1, 0.3, 1),
        opacity 160ms ease,
        visibility 0s linear 0s;
      will-change: transform, opacity;
    }
  }
</style>
