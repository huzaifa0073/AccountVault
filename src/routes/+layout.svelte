<script>
  import { onMount, tick } from 'svelte';
  import { get } from 'svelte/store';
  import { page } from '$app/stores';
  import { goto } from '$app/navigation';
  import { browser } from '$app/environment';
  import '../styles.css';
  import LogRocket from 'logrocket';
  import LandingPage from '$lib/LandingPage.svelte';
  import Onboarding from '../Onboarding.svelte';
  import Paywall from '../Paywall.svelte';
  import {
    AuthScreen,
    VaultSidebar,
    SettingsPage,
    TempMailPage,
    LibraryView,
    AccountDetailPanel,
    AddAccountPanel
  } from '../components/index.js';
  import { identifyVaultUser, resetLogRocketSession } from '../lib/logrocket.js';
  import { vaultApi } from '../app/vault-service.ts';
  import {
    GOOGLE_LOGO_URL,
    PLAN_DETAILS,
    PANEL_TRANSITION_MS,
    encryptVault,
    blankForm,
    accountEditableSnapshot,
    isValidEmail,
    cleanPin,
    summarizeCloudBackup,
    displayNameFromIdentity,
    platformOptions,
    defaultGameIcon,
    buildCustomGameCatalog,
    matchPlatformSuggestions,
    createVaultSession,
    createBillingController,
    billingCredentialsFromSession,
    createAccountsManager,
    linkedAccountIsComplete,
    quickLinkIsComplete,
    filledLinkedAccounts,
    filledQuickLinks,
    filterAccounts,
    libraryTitleFor,
    accountCountForCategory,
    accountCountForPlatform,
    editorPlatformOptions as editorPlatformOptionsFor,
    platformInitial,
    buildEditorPlatformPatch,
    openOnboarding as openOnboardingRoute,
    createVaultFromOnboarding as createVaultFromOnboardingRoute,
    finishOnboarding as finishOnboardingRoute,
    resumeOnboardingIfNeeded,
    readOnboardingLocation,
    createPanelShell,
    toggleSidebarOpen,
    persistTheme,
    openExternalLink,
    hideBrokenCardIcon,
    hideBrokenPlatformLogo,
    createAccountEditorController,
    createAddAccountFormController,
    profileImageFileToDataUrl,
    animateFavoriteButton,
    prepareAppLaunch,
    bootVaultIdentity,
    attachAppRuntimeListeners
  } from '../app/index.js';
  import { generateStrongPassword } from '../app/credentials.js';

  let search = '';
  let activeCategory = 'All';
  let activePlatform = 'All';
  let activeLibraryView = 'all';
  let libraryLayout = 'grid';
  let sortMode = 'recent';
  let sortMenuOpen = false;
  let sortPicker;
  let accountPanelMenuOpen = false;
  let accountPanelMenu;
  let showAccountEditor = false;
  let showAddPanel = false;
  let addPanelElement;
  let addPanelTrigger;
  let form = blankForm();
  let showProfileLink = false;
  $: path = browser ? $page.url.pathname : '/';
  /** @type {'vault' | 'settings' | 'temp-mail'} */
  $: activePage = path.startsWith('/app/settings')
    ? 'settings'
    : path.startsWith('/app/temp-mail')
      ? 'temp-mail'
      : 'vault';
  let tempMailPreferredAddress = '';
  let showCurrentPin = false;
  let pinRevealTimer = null;
  let sidebarOpen = true;
  let mobileSidebarOpen = false;
  let gamePickerOpen = false;
  let platformQuery = '';
  let platformSuggestIndex = 0;
  let platformFieldError = '';
  let accountCredentialError = '';
  let addAccountMode = 'simple';
  let showFormPassword = false;
  let currentPinCode = '';
  let newPinCode = '';
  let confirmNewPinCode = '';
  let pinChangeMessage = '';
  let pinChangeBusy = false;
  let accountCreateBusy = false;
  let onboardingRoute = false;
  let onboardingStartStep = 0;
  let formSections = {
    linked: false,
    links: false,
    recovery: false
  };
  let theme = 'light';
  let accounts = [];
  let profile;
  let selectedId = null;
  let selectedAccount = null;

  let billingController;
  let accountEditor;
  let accountsManager;

  const vaultSession = createVaultSession({
    onUnlocked: () => billingController.loadBillingStatus(),
    onResumeOnboarding: () => resumeOnboardingIfNeeded(openOnboarding),
    onLocked: () => resetUiAfterLock(),
    hasPendingEdits: () => accountEditor.getPendingEdits().size > 0
  });

  const {
    accounts: accountsStore,
    profile: profileStore,
    selectedId: selectedIdStore,
    session: sessionStore,
    vaultMode,
    pinCode,
    confirmPinCode,
    authError,
    cloudUsername: cloudUsernameStore,
    getGoogleVaultKey,
    setupVault,
    unlockVault,
    migrateGoogleVault,
    openGoogleVault,
    signInWithGoogle,
    signOutGoogle,
    loadCloudIdentity,
    saveAccounts,
    saveProfile,
    clearProfilePicture: clearProfilePictureSession,
    changePin: changePinSession,
    flushPendingAccountSave,
    refreshVaultFromCloud,
    exportEncryptedBackup,
    importEncryptedBackup,
    syncAuthLogRocketUser,
    initFromStorage,
    setAppBooting,
    setAuthError,
    setSyncStatus,
    setVaultMode,
    setForceCloudUnlock,
    currentSessionPin,
    normalizedCloudUsername
  } = vaultSession;

  const cloudUsername = cloudUsernameStore;

  const {
    sidePanelActive: sidePanelActiveStore,
    beginPanelOpen,
    beginPanelClose,
    isSidePanelActive
  } = createPanelShell({ transitionMs: PANEL_TRANSITION_MS });

  billingController = createBillingController({
    getCredentials: () =>
      billingCredentialsFromSession({
        username: normalizedCloudUsername(),
        cloudAuthHash: get(sessionStore).cloudAuthHash
      }),
    getReturnTo: () => (onboardingRoute ? 'onboarding' : 'settings')
  });

  const {
    billing: billingStore,
    billingLoading: billingLoadingStore,
    billingBusy: billingBusyStore,
    billingMessage: billingMessageStore,
    upgradeOpen: upgradeOpenStore,
    loadBillingStatus,
    openUpgrade,
    closeUpgrade,
    beginCheckout,
    openBillingPortal,
    setBillingMessage
  } = billingController;

  accountEditor = createAccountEditorController({
    getSelectedAccount: () => selectedAccount,
    getAccounts: () => accounts,
    setAccounts: (next) => accountsStore.set(next),
    saveAccounts,
    getSelectedId: () => selectedId,
    tick,
    getAccountEditDirty: () => accountEditDirty,
    getAddLinkedAccount: () => accountsManager?.addLinkedAccount,
    getAddAccountLink: () => accountsManager?.addAccountLink
  });

  const {
    accountPanelEditing: accountPanelEditingStore,
    accountEditBaseline: accountEditBaselineStore,
    editorCredentialError: editorCredentialErrorStore,
    editorSaveStatus: editorSaveStatusStore,
    linkedSectionError: linkedSectionErrorStore,
    linksSectionError: linksSectionErrorStore,
    detailSections,
    showSelectedPassword,
    copiedEditorField: copiedEditorFieldStore,
    flushPendingAccountEdits,
    markEditorSaveStatus,
    saveAccountPanelEdits,
    cancelAccountPanelEdits,
    setAccountPanelEditing,
    handleCredentialKeydown,
    copyEditorValue,
    manageLinkedAccounts,
    manageQuickLinks,
    toggleDetailSection,
    collapseDetailSections,
    openAccountEditor: openAccountEditorControlled
  } = accountEditor;

  accountsManager = createAccountsManager({
    getAccounts: () => accounts,
    setAccounts: (next) => accountsStore.set(next),
    getSelectedId: () => selectedId,
    setSelectedId: (id) => selectedIdStore.set(id),
    saveAccounts,
    getAccountPanelEditing: () => get(accountPanelEditingStore),
    getPendingAccountEdits: () => accountEditor.getPendingEdits(),
    onEditorCredentialError: (value) => editorCredentialErrorStore.set(value),
    onLinkedSectionError: (value) => linkedSectionErrorStore.set(value),
    onLinksSectionError: (value) => linksSectionErrorStore.set(value),
    onMarkEditorSaveStatus: markEditorSaveStatus,
    scheduleFlushPendingEdits: accountEditor.scheduleFlushPendingEdits,
    flushPendingAccountEdits
  });

  const {
    updateAccount,
    updateAccountStatus,
    updateLinkedAccount,
    addLinkedAccount,
    removeLinkedAccount,
    updateAccountLink,
    addAccountLink,
    addFortniteTrackerLink,
    removeAccountLink,
    pruneIncompleteLinkedAccounts,
    pruneIncompleteQuickLinks,
    deleteAccount: deleteAccountManaged,
    toggleFavorite: toggleFavoriteManaged,
    applyEditorPlatformPatch
  } = accountsManager;

  const addAccountForm = createAddAccountFormController({
    getForm: () => form,
    setForm: (next) => {
      form = next;
    },
    getFormSections: () => formSections,
    setFormSections: (next) => {
      formSections = next;
    },
    getAddAccountMode: () => addAccountMode,
    setAddAccountModeValue: (mode) => {
      addAccountMode = mode;
    },
    getPlatformQuery: () => platformQuery,
    setPlatformQuery: (value) => {
      platformQuery = value;
    },
    getGamePickerOpen: () => gamePickerOpen,
    setGamePickerOpen: (open) => {
      gamePickerOpen = open;
    },
    getPlatformSuggestIndex: () => platformSuggestIndex,
    setPlatformSuggestIndex: (index) => {
      platformSuggestIndex = index;
    },
    setPlatformFieldError: (value) => {
      platformFieldError = value;
    },
    setAccountCredentialError: (value) => {
      accountCredentialError = value;
    },
    getPlatformMatches: () => platformMatches,
    getCustomGameCatalog: () => customGameCatalog,
    getAccounts: () => accounts,
    saveAccounts,
    setAccounts: (next) => accountsStore.set(next),
    setSelectedId: (id) => selectedIdStore.set(id),
    setSyncStatus,
    getAtAccountLimit: () => atAccountLimit,
    openUpgrade,
    tick,
    getAddPanelElement: () => addPanelElement,
    getShowAddPanel: () => showAddPanel,
    getAccountCreateBusy: () => accountCreateBusy,
    setAccountCreateBusy: (busy) => {
      accountCreateBusy = busy;
    },
    setShowFormPassword: (show) => {
      showFormPassword = show;
    },
    beginPanelOpen,
    beginPanelClose,
    getAddPanelTrigger: () => addPanelTrigger,
    setAddPanelTrigger: (el) => {
      addPanelTrigger = el;
    },
    setMobileSidebarOpen: (open) => {
      mobileSidebarOpen = open;
    },
    onAccountCreated: () => {
      showAddPanel = false;
      showAccountEditor = true;
    },
    onTempMailKeep: async (address, label = '') => {
      const credentials = billingCredentialsFromSession({
        username: normalizedCloudUsername(),
        cloudAuthHash: get(sessionStore).cloudAuthHash
      });
      try {
        let response = await fetch('/api/mail/temp', {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ action: 'keep', address, label, ...credentials })
        });
        if (response.status === 404) {
          response = await fetch('/api/mail/temp', {
            method: 'POST',
            headers: { 'content-type': 'application/json' },
            body: JSON.stringify({ action: 'claim', address, ...credentials })
          });
          if (response.ok) {
            await fetch('/api/mail/temp', {
              method: 'POST',
              headers: { 'content-type': 'application/json' },
              body: JSON.stringify({ action: 'keep', address, label, ...credentials })
            });
          }
        }
      } catch {
        // Keeping the inbox is best-effort; account creation already succeeded.
      }
    },
    onOpenAddPanel: () => {
      showAddPanel = true;
      showAccountEditor = false;
      if (!form.password) {
        form = { ...form, password: generateStrongPassword() };
      }
    },
    onCloseAddPanel: () => {
      showAddPanel = false;
    }
  });

  const {
    openPlatformPicker,
    closePlatformPicker,
    platformSuggestionDescription,
    choosePlatformSuggestion,
    clearPlatformSelection,
    onPlatformQueryInput,
    onPlatformQueryKeydown,
    onPlatformQueryBlur,
    addAccount,
    updateFormStatus,
    toggleFormSection,
    collapseFormSections,
    setAddAccountMode,
    formSectionActionLabel,
    addLinkedToForm,
    addLinkToForm,
    removeLinkFromForm,
    removeLinkedFromForm,
    openAddAccountPanel,
    closeAddAccountPanel,
    handleAddPanelKeydown
  } = addAccountForm;

  $: accounts = $accountsStore;
  $: profile = $profileStore;
  $: selectedId = $selectedIdStore;
  $: sidePanelActive = $sidePanelActiveStore;
  $: billing = $billingStore;
  $: billingLoading = $billingLoadingStore;
  $: billingBusy = $billingBusyStore;
  $: billingMessage = $billingMessageStore;
  $: upgradeOpen = $upgradeOpenStore;
  $: accountPanelEditing = $accountPanelEditingStore;
  $: accountEditBaseline = $accountEditBaselineStore;
  $: editorCredentialError = $editorCredentialErrorStore;
  $: editorSaveStatus = $editorSaveStatusStore;
  $: linkedSectionError = $linkedSectionErrorStore;
  $: linksSectionError = $linksSectionErrorStore;
  $: copiedEditorField = $copiedEditorFieldStore;
  $: ({
    authBusy,
    googleLoginBusy,
    identityLoading,
    appBooting,
    isUnlocked,
    hasLegacyData,
    accessEmail,
    accessProfileName,
    accessAvatarUrl,
    syncStatus,
    profileMessage,
    profileSaving
  } = $sessionStore);

  function resetUiAfterLock() {
    form = blankForm();
    platformQuery = '';
    platformFieldError = '';
    showSelectedPassword.set(false);
    showFormPassword = false;
    hideCurrentPin();
    tempMailPreferredAddress = '';
    if (browser && $page.url.pathname.startsWith('/app')) {
      void goto('/login', { replaceState: true });
    }
  }

  function lockVault() {
    vaultSession.lockVault();
  }

  onMount(() => {
    try {
      LogRocket.init('dafmhu/accountvalut');
    } catch (_) {
      /* already initialized in HMR */
    }

    const syncActivePage = () => {
      if ($page.url.hash === '#add-entry' || $page.url.searchParams.get('add') === '1') {
        showAddPanel = true;
        showAccountEditor = false;
        addAccountMode = 'simple';
        if (!form.password) form = { ...form, password: generateStrongPassword() };
        collapseFormSections();
        tick().then(() => beginPanelOpen());
      }
      if (!$page.url.pathname.startsWith('/app/settings')) hideCurrentPin();
    };

    const launch = prepareAppLaunch({
      initFromStorage,
      setAuthError,
      setBillingMessage,
      setSyncStatus
    });
    theme = launch.theme;
    sidebarOpen = launch.sidebarOpen;
    onboardingRoute = launch.onboardingRoute || $page.url.pathname === '/onboarding';
    onboardingStartStep = launch.onboardingStartStep;

    void bootVaultIdentity({
      rememberedPin: launch.rememberedPin,
      loadCloudIdentity,
      loadBillingStatus,
      normalizedCloudUsername,
      sessionStore,
      setupGoogleVault: () => vaultSession.setupGoogleVault(),
      openGoogleVault,
      unlockVault,
      setAppBooting
    }).then(() => {
      // Route guards after boot
      const p = $page.url.pathname;
      if (get(sessionStore).isUnlocked) {
        if (p === '/' || p === '/login' || p === '/signup') void goto('/app', { replaceState: true });
      } else if (p.startsWith('/app')) {
        void goto('/login', { replaceState: true });
      }
    });

    syncActivePage();
    return attachAppRuntimeListeners({
      syncActivePage,
      syncPath: () => {
        ({ onboardingRoute, onboardingStartStep } = readOnboardingLocation());
        if ($page.url.pathname === '/onboarding') onboardingRoute = true;
      },
      closeSortMenuOutside: (event) => {
        if (sortMenuOpen && sortPicker && !sortPicker.contains(event.target)) sortMenuOpen = false;
        if (accountPanelMenuOpen && accountPanelMenu && !accountPanelMenu.contains(event.target)) {
          accountPanelMenuOpen = false;
        }
      },
      flushEditedAccount: (event) => {
        if (accountEditor.getPendingEdits().size && event.target.closest('.library-editor')) {
          flushPendingAccountEdits({ saveImmediately: true });
        }
        if (event.target.closest('.library-editor')) flushPendingAccountSave();
      },
      flushBeforeLeave: () => {
        flushPendingAccountEdits({ saveImmediately: true });
        flushPendingAccountSave();
      },
      refreshWhenActive: () => {
        if (document.visibilityState === 'visible') refreshVaultFromCloud();
      },
      getPinRevealTimer: () => pinRevealTimer
    });
  });

  $: categories = ['All', ...new Set(accounts.map((account) => account.category).filter(Boolean))];
  $: platforms = ['All', ...new Set(accounts.map((account) => account.gameName).filter(Boolean))].sort((a, b) =>
    a === 'All' ? -1 : b === 'All' ? 1 : a.localeCompare(b)
  );
  $: favoriteCount = accounts.filter((account) => account.favorite).length;
  $: categoryCounts = Object.fromEntries(
    categories
      .filter((category) => category !== 'All')
      .map((category) => [category, accountCountForCategory(accounts, category)])
  );
  $: platformCounts = Object.fromEntries(
    platforms
      .filter((platform) => platform !== 'All')
      .map((platform) => [platform, accountCountForPlatform(accounts, platform)])
  );
  $: currentProfileName =
    profile.displayName?.trim() ||
    accessProfileName.trim() ||
    displayNameFromIdentity(accessEmail || $cloudUsername);
  $: currentProfileInitial = currentProfileName.trim().slice(0, 1).toUpperCase();
  $: currentProfileAvatar = profile.avatarUrl?.trim() || accessAvatarUrl;
  $: currentProfileIdentity = (accessEmail || $cloudUsername).trim().toLowerCase();
  $: mailCredentials = billingCredentialsFromSession({
    username: normalizedCloudUsername(),
    cloudAuthHash: $sessionStore.cloudAuthHash
  });
  $: cloudBackupSummary = summarizeCloudBackup(syncStatus);

  $: if (isUnlocked && normalizedCloudUsername()) {
    identifyVaultUser(normalizedCloudUsername(), {
      name: currentProfileName,
      email: accessEmail || undefined,
      accountType: accessEmail ? 'google' : 'username'
    });
  }
  $: filteredAccounts = filterAccounts({
    accounts,
    search,
    activeCategory,
    activePlatform,
    activeLibraryView,
    sortMode
  });
  $: libraryTitle = libraryTitleFor({ activeLibraryView, activePlatform, activeCategory });
  $: selectedAccount = accounts.find((account) => account.id === selectedId) ?? filteredAccounts[0] ?? null;
  $: accountEditDirty =
    accountPanelEditing &&
    selectedAccount &&
    accountEditBaseline &&
    accountEditableSnapshot(selectedAccount) !== accountEditableSnapshot(accountEditBaseline);
  $: selectedPlatformOption =
    form.gameChoice === 'Other / Custom'
      ? {
          name: form.customGameName || '',
          logoUrl: form.iconUrl || defaultGameIcon(form.customGameName || platformQuery),
          brandColor: '#64748b'
        }
      : form.gameChoice
        ? platformOptions.find((platform) => platform.name === form.gameChoice) ?? {
            name: form.gameChoice,
            logoUrl: form.iconUrl || defaultGameIcon(form.gameChoice),
            brandColor: '#64748b'
          }
        : { name: '', logoUrl: '', brandColor: '#64748b' };
  $: customGameCatalog = buildCustomGameCatalog(accounts);
  $: platformMatches = gamePickerOpen ? matchPlatformSuggestions(platformQuery, customGameCatalog) : [];
  $: if (platformSuggestIndex >= platformMatches.length) platformSuggestIndex = 0;
  $: platformPreview =
    (gamePickerOpen && platformQuery.trim() && platformMatches[platformSuggestIndex]) || selectedPlatformOption;
  $: platformMenuCaption = platformQuery.trim() ? 'Matching results' : 'Popular platforms';
  $: currentPlan = PLAN_DETAILS[billing.plan] ?? PLAN_DETAILS.free;
  $: accountLimit = billing.limit === null ? Infinity : Number(billing.limit ?? currentPlan.limit ?? 5);
  $: atAccountLimit = Number.isFinite(accountLimit) && accounts.length >= accountLimit;
  $: accountAllowanceLabel = Number.isFinite(accountLimit)
    ? `${accounts.length} of ${accountLimit}`
    : `${accounts.length} unlimited`;

  function chooseSortMode(mode) {
    sortMode = mode;
    sortMenuOpen = false;
  }

  function handleSortMenuKeydown(event) {
    if (event.key !== 'Escape') return;
    sortMenuOpen = false;
    sortPicker?.querySelector('.sort-trigger')?.focus();
  }

  function closeAccountEditor() {
    accountPanelMenuOpen = false;
    if (accountPanelEditing) setAccountPanelEditing(false);
    beginPanelClose(() => {
      showAccountEditor = false;
    });
  }

  function toggleSidebar() {
    sidebarOpen = toggleSidebarOpen(sidebarOpen);
  }

  function toggleMobileSidebar() {
    mobileSidebarOpen = !mobileSidebarOpen;
    if (mobileSidebarOpen) {
      sidebarOpen = true;
      if (isSidePanelActive()) {
        beginPanelClose(() => {
          showAddPanel = false;
          showAccountEditor = false;
        });
      }
    }
  }

  function closeMobileSidebar() {
    mobileSidebarOpen = false;
  }

  function closeMobileOverlays() {
    mobileSidebarOpen = false;
    if (showAddPanel) closeAddAccountPanel();
    else if (showAccountEditor) closeAccountEditor();
  }

  function openVault() {
    tempMailPreferredAddress = '';
    hideCurrentPin();
    if (browser) void goto('/app');
  }

  function closeSidePanelsForPage() {
    closeMobileSidebar();
    if (isSidePanelActive()) {
      beginPanelClose(() => {
        showAddPanel = false;
        showAccountEditor = false;
      });
    }
  }

  function openTempMail(preferredAddress = '') {
    tempMailPreferredAddress = String(preferredAddress || '').trim().toLowerCase();
    closeSidePanelsForPage();
    if (browser) void goto('/app/temp-mail');
  }

  function openSettings() {
    closeSidePanelsForPage();
    if (browser) void goto('/app/settings');
  }

  function revealCurrentPin() {
    showCurrentPin = true;
    if (pinRevealTimer) window.clearTimeout(pinRevealTimer);
    pinRevealTimer = window.setTimeout(() => {
      showCurrentPin = false;
      pinRevealTimer = null;
    }, 10000);
  }

  function hideCurrentPin() {
    showCurrentPin = false;
    if (pinRevealTimer) {
      window.clearTimeout(pinRevealTimer);
      pinRevealTimer = null;
    }
  }

  function openOnboarding(step = 0) {
    openOnboardingRoute(step, {
      setOnboardingRoute: (value) => {
        onboardingRoute = value;
      },
      setOnboardingStartStep: (value) => {
        onboardingStartStep = value;
      }
    });
    if (browser) void goto(`/onboarding?step=${step}`);
  }

  function createVaultFromOnboarding(resumeStep = 5) {
    createVaultFromOnboardingRoute(resumeStep, {
      setOnboardingRoute: (value) => {
        onboardingRoute = value;
      },
      setVaultMode,
      setAuthError
    });
    if (browser) void goto('/signup');
  }

  function finishOnboarding(addFirstAccount = false) {
    finishOnboardingRoute(addFirstAccount, {
      isUnlocked,
      setOnboardingRoute: (value) => {
        onboardingRoute = value;
      },
      onAddFirstAccount: () => {
        showAddPanel = true;
        showAccountEditor = false;
        addAccountMode = 'simple';
        collapseFormSections();
        if (browser) void goto('/app');
        tick().then(() => beginPanelOpen());
      }
    });
    if (browser && !addFirstAccount) void goto('/app');
  }

  async function signOutAccount() {
    if (accessEmail) {
      await signOutGoogle();
      return;
    }
    resetLogRocketSession();
    lockVault();
  }

  async function uploadProfilePicture(event) {
    const file = event.currentTarget.files?.[0];
    if (!file) return;

    try {
      vaultSession.setProfileMessage('Preparing image...');
      const dataUrl = await profileImageFileToDataUrl(file);
      await saveProfile({ ...profile, avatarUrl: dataUrl }, 'Profile picture saved.');
    } catch {
      vaultSession.setProfileMessage('Could not upload that image. Try a PNG or JPG.');
    } finally {
      event.currentTarget.value = '';
    }
  }

  function clearProfilePicture() {
    clearProfilePictureSession();
  }

  async function changePin() {
    pinChangeMessage = '';
    pinChangeBusy = true;
    try {
      const result = await changePinSession({ currentPinCode, newPinCode, confirmNewPinCode });
      pinChangeMessage = result.message;
      if (result.ok) {
        currentPinCode = '';
        newPinCode = '';
        confirmNewPinCode = '';
      }
    } finally {
      pinChangeBusy = false;
    }
  }

  function toggleFavorite(id, event) {
    event?.stopPropagation();
    const toFavorite = toggleFavoriteManaged(id);
    if (toFavorite === null) return;
    try {
      animateFavoriteButton(event?.currentTarget, toFavorite);
    } catch {
      // The visual effect is optional; the favorite state is already saved.
    }
  }

  function openAccountEditor(id) {
    openAccountEditorControlled(id, {
      getShowAccountEditor: () => showAccountEditor,
      closeAccountEditor,
      isValidEmail,
      beginPanelOpen,
      pruneIncompleteLinkedAccounts,
      pruneIncompleteQuickLinks,
      setSelectedId: (nextId) => selectedIdStore.set(nextId),
      setShowAccountEditor: (value) => {
        showAccountEditor = value;
      },
      setShowAddPanel: (value) => {
        showAddPanel = value;
      },
      setMobileSidebarOpen: (value) => {
        mobileSidebarOpen = value;
      }
    });
  }

  function showAllAccounts() {
    activeLibraryView = 'all';
    activeCategory = 'All';
    activePlatform = 'All';
  }

  function showFavoriteAccounts() {
    activeLibraryView = 'favorites';
    activeCategory = 'All';
    activePlatform = 'All';
  }

  function editorPlatformOptions(account) {
    return editorPlatformOptionsFor(account, customGameCatalog);
  }

  function updateEditorPlatform(id, gameName) {
    applyEditorPlatformPatch(
      id,
      buildEditorPlatformPatch(accounts, customGameCatalog, id, gameName)
    );
  }

  function setTheme(nextTheme) {
    theme = persistTheme(nextTheme);
  }

  function toggleTheme() {
    setTheme(theme === 'dark' ? 'light' : 'dark');
  }

  function deleteAccount(id) {
    if (!deleteAccountManaged(id)) return;
    beginPanelClose(() => {
      showAccountEditor = false;
    });
  }


  $: if (browser && !isUnlocked && !appBooting) {
    if (path === '/signup' && $vaultMode !== 'migrate' && $vaultMode !== 'setup') {
      setVaultMode('setup');
    } else if (path === '/login' && $vaultMode !== 'migrate' && $vaultMode !== 'unlock') {
      setVaultMode('unlock');
    }
  }

  $: if (browser && isUnlocked && (path === '/' || path === '/login' || path === '/signup')) {
    void goto('/app', { replaceState: true });
  }

</script>
<svelte:window on:keydown={handleAddPanelKeydown} />

{#if appBooting}
  <AuthScreen appBooting {theme} />
{:else if onboardingRoute || path === '/onboarding'}
  <Onboarding
    initialStep={onboardingStartStep}
    {isUnlocked}
    accountCount={accounts.length}
    {billing}
    {billingBusy}
    {billingMessage}
    onCreateVault={createVaultFromOnboarding}
    onCheckout={beginCheckout}
    onFinish={finishOnboarding}
  />
{:else if !isUnlocked && path === '/'}
  <LandingPage
    {theme}
    onToggleTheme={toggleTheme}
    onLogin={() => { setVaultMode('unlock'); void goto('/login'); }}
    onSignup={() => { setVaultMode('setup'); void goto('/signup'); }}
    onOpenOnboarding={() => openOnboarding(0)}
  />
{:else if !isUnlocked}
  <AuthScreen
    {theme}
    bind:vaultMode={$vaultMode}
    bind:pinCode={$pinCode}
    bind:confirmPinCode={$confirmPinCode}
    bind:authError={$authError}
    bind:cloudUsername={$cloudUsername}
    {authBusy}
    {googleLoginBusy}
    {identityLoading}
    {accessEmail}
    {hasLegacyData}
    {GOOGLE_LOGO_URL}
    {vaultApi}
    {getGoogleVaultKey}
    {encryptVault}
    {cleanPin}
    onSetupVault={setupVault}
    onUnlockVault={unlockVault}
    onMigrateGoogleVault={migrateGoogleVault}
    onOpenGoogleVault={openGoogleVault}
    onSignInWithGoogle={signInWithGoogle}
    onSignOutGoogle={signOutGoogle}
    onToggleTheme={toggleTheme}
    onOpenOnboarding={openOnboarding}
    onSyncAuthLogRocketUser={syncAuthLogRocketUser}
    onSwitchToUnlock={() => {
      setVaultMode('unlock');
      setForceCloudUnlock(true);
      setAuthError('');
      if (browser) void goto('/login');
    }}
    onSwitchToSetup={() => {
      setVaultMode('setup');
      setAuthError('');
      if (browser) void goto('/signup');
    }}
  />
{:else}
  <main
    class="shell"
    class:side-panel-open={sidePanelActive}
    class:vault-layout={isUnlocked}
    class:sidebar-collapsed={!sidebarOpen}
  >
    {#if isUnlocked}
      {#if isUnlocked && (mobileSidebarOpen || (activePage === 'vault' && sidePanelActive))}
        <button class="sidebar-backdrop" type="button" aria-label="Close panel" on:click={closeMobileOverlays}></button>
      {/if}

      <VaultSidebar
        bind:sidebarOpen
        bind:mobileSidebarOpen
        bind:activeLibraryView
        bind:activeCategory
        bind:activePlatform
        {activePage}
        {categories}
        {platforms}
        {favoriteCount}
        accountCount={accounts.length}
        {theme}
        {accessEmail}
        billingPlan={billing.plan}
        currentPlanName={currentPlan.name}
        {accountAllowanceLabel}
        {accountLimit}
        {currentProfileName}
        {currentProfileInitial}
        {currentProfileAvatar}
        {currentProfileIdentity}
        {categoryCounts}
        {platformCounts}
        onToggleSidebar={toggleSidebar}
        onCloseMobileSidebar={closeMobileSidebar}
        onOpenHome={() => {
          openVault();
          showAllAccounts();
          closeMobileSidebar();
        }}
        onShowAllAccounts={() => {
          openVault();
          showAllAccounts();
          closeMobileSidebar();
        }}
        onShowFavorites={() => {
          openVault();
          showFavoriteAccounts();
          closeMobileSidebar();
        }}
        onOpenTempMail={() => {
          openTempMail();
        }}
        onOpenSettings={() => {
          openSettings();
        }}
        onSelectCategory={(category) => {
          openVault();
          activeLibraryView = 'all';
          activeCategory = category;
          activePlatform = 'All';
          closeMobileSidebar();
        }}
        onSelectPlatform={(platform) => {
          openVault();
          activeLibraryView = 'all';
          activePlatform = platform;
          activeCategory = 'All';
          closeMobileSidebar();
        }}
        onToggleTheme={toggleTheme}
        onExport={exportEncryptedBackup}
        onImport={importEncryptedBackup}
        onLock={lockVault}
        onSignOut={signOutGoogle}
        onOpenUpgrade={openUpgrade}
      />
    {/if}

    <div class="shell-content">
    {#if activePage === 'settings'}
      <SettingsPage
        bind:profile={$profileStore}
        bind:showProfileLink
        bind:currentPinCode
        bind:newPinCode
        bind:confirmNewPinCode
        {profileMessage}
        {profileSaving}
        {currentProfileAvatar}
        {currentProfileInitial}
        {currentProfileName}
        {accessEmail}
        accountCount={accounts.length}
        {currentPlan}
        {accountAllowanceLabel}
        {cloudBackupSummary}
        {syncStatus}
        {billing}
        {billingLoading}
        {billingBusy}
        {billingMessage}
        {accountLimit}
        {showCurrentPin}
        {pinChangeBusy}
        {pinChangeMessage}
        {theme}
        displayNamePlaceholder={displayNameFromIdentity(accessEmail || $cloudUsername)}
        sessionIdentity={normalizedCloudUsername()}
        {signOutAccount}
        {uploadProfilePicture}
        {clearProfilePicture}
        {saveProfile}
        {openBillingPortal}
        {openUpgrade}
        {revealCurrentPin}
        {hideCurrentPin}
        {currentSessionPin}
        {changePin}
        {setTheme}
        {exportEncryptedBackup}
        {importEncryptedBackup}
        {lockVault}
      />
    {:else if activePage === 'temp-mail'}
      {#key tempMailPreferredAddress}
        <TempMailPage credentials={mailCredentials} preferredAddress={tempMailPreferredAddress} />
      {/key}
    {:else}
      <LibraryView
        {filteredAccounts}
        bind:search
        bind:libraryLayout
        bind:sortMenuOpen
        bind:sortPicker
        {sortMode}
        {libraryTitle}
        {showAccountEditor}
        {selectedId}
        {activeLibraryView}
        accountCount={accounts.length}
        {toggleMobileSidebar}
        {openAddAccountPanel}
        {handleSortMenuKeydown}
        {chooseSortMode}
        {openAccountEditor}
        {toggleFavorite}
        {hideBrokenCardIcon}
      />
    {/if}
    </div>

    {#if activePage === 'vault'}
      <aside class="vault-panel-slot" class:open={sidePanelActive} aria-hidden={!sidePanelActive}>
        {#if showAccountEditor && selectedAccount}
          <AccountDetailPanel
            {selectedAccount}
            bind:accountPanelMenuOpen
            bind:accountPanelMenu
            bind:showSelectedPassword={$showSelectedPassword}
            bind:detailSections={$detailSections}
            {accountPanelEditing}
            {accountEditDirty}
            {editorSaveStatus}
            {copiedEditorField}
            {editorCredentialError}
            {linkedSectionError}
            {linksSectionError}
            {hideBrokenCardIcon}
            {toggleFavorite}
            {setAccountPanelEditing}
            {closeAccountEditor}
            {deleteAccount}
            {cancelAccountPanelEdits}
            {saveAccountPanelEdits}
            {editorPlatformOptions}
            {updateEditorPlatform}
            {updateAccount}
            {updateAccountStatus}
            {handleCredentialKeydown}
            {copyEditorValue}
            {filledLinkedAccounts}
            {manageLinkedAccounts}
            {addLinkedAccount}
            {linkedAccountIsComplete}
            {updateLinkedAccount}
            {removeLinkedAccount}
            {filledQuickLinks}
            {manageQuickLinks}
            {addFortniteTrackerLink}
            {addAccountLink}
            {quickLinkIsComplete}
            {updateAccountLink}
            {openExternalLink}
            {removeAccountLink}
            {toggleDetailSection}
            vaultUsername={accessEmail || $cloudUsername}
            onOpenTempMail={openTempMail}
          />
        {/if}

        {#if showAddPanel}
          <AddAccountPanel
            bind:addPanelElement
            bind:addAccountMode
            bind:form
            bind:platformQuery
            bind:gamePickerOpen
            bind:platformSuggestIndex
            bind:platformFieldError
            bind:showFormPassword
            bind:accountCredentialError
            bind:formSections
            {platformPreview}
            {platformMatches}
            {platformMenuCaption}
            {accountCreateBusy}
            vaultUsername={accessEmail || $cloudUsername}
            {mailCredentials}
            onOpenTempMail={openTempMail}
            {closeAddAccountPanel}
            {setAddAccountMode}
            {platformInitial}
            {hideBrokenPlatformLogo}
            {openPlatformPicker}
            {onPlatformQueryInput}
            {onPlatformQueryKeydown}
            {onPlatformQueryBlur}
            {clearPlatformSelection}
            {choosePlatformSuggestion}
            {platformSuggestionDescription}
            {updateFormStatus}
            {toggleFormSection}
            {formSectionActionLabel}
            {removeLinkedFromForm}
            {addLinkedToForm}
            {removeLinkFromForm}
            {addLinkToForm}
            {addAccount}
          />
        {/if}
      </aside>
    {/if}
    {#if upgradeOpen}
      <div
        class="upgrade-backdrop"
        role="presentation"
        tabindex="-1"
        on:click={(event) => event.target === event.currentTarget && closeUpgrade()}
        on:keydown={(event) => event.key === 'Escape' && closeUpgrade()}
      >
        <div class="upgrade-dialog" role="dialog" aria-modal="true" aria-labelledby="paywall-title">
          <Paywall
            {billing}
            busy={billingBusy}
            message={billingMessage}
            onClose={closeUpgrade}
            onCheckout={beginCheckout}
          />
        </div>
      </div>
    {/if}
  </main>
{/if}

<!-- Route pages are markers; chrome is composed above. -->
<slot />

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

    .upgrade-header {
      display: flex;
      align-items: flex-start;
      justify-content: space-between;
      gap: 24px;
    }

    .upgrade-header h2 {
      margin: 9px 0 7px;
      color: var(--text);
      font-size: clamp(1.75rem, 4vw, 2.45rem);
      letter-spacing: -0.045em;
      line-height: 1.02;
    }

    .upgrade-header p {
      max-width: 650px;
      margin: 0;
      color: var(--muted);
      line-height: 1.5;
    }

    .upgrade-close {
      flex: 0 0 auto;
      border: 1px solid var(--border);
      border-radius: 12px;
      padding: 9px 12px;
      background: var(--panel-soft);
      color: var(--text);
      font-weight: 800;
    }

    .upgrade-footer {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: 10px 18px;
      margin-top: 18px;
      color: var(--muted);
      font-size: 0.76rem;
    }

    .upgrade-footer span:first-child {
      display: inline-flex;
      align-items: center;
      gap: 7px;
    }

    .upgrade-error {
      margin: 14px 0 0;
      border: 1px solid color-mix(in srgb, #dc2626 28%, var(--border));
      border-radius: 12px;
      padding: 11px 12px;
      background: color-mix(in srgb, #dc2626 8%, var(--panel-strong));
      color: color-mix(in srgb, #dc2626 78%, var(--text));
      font-size: 0.82rem;
      font-weight: 800;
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

      .upgrade-header {
        gap: 14px;
      }

      .upgrade-header h2 {
        font-size: 1.7rem;
      }

      .billing-heading,
      .billing-usage-copy {
        align-items: flex-start;
        flex-direction: column;
      }
    }

    @media (prefers-reduced-motion: reduce) {
      .upgrade-backdrop,
      .upgrade-dialog {
        animation: none;
      }

      .billing-usage-track span,
      .billing-period-toggle button,
      .plan-button {
        transition-duration: 0.01ms;
      }
    }
  
  }
</style>
