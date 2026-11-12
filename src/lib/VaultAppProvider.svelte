<script>
  import './redesign/app.css';
  import { onDestroy, onMount, setContext, tick } from 'svelte';
  import { get, writable } from 'svelte/store';
  import { setVaultContext } from './vault-context.js';
  import { page } from '$app/stores';
  import { goto } from '$app/navigation';
  import { browser } from '$app/environment';
  import LogRocket from 'logrocket';
  import { identifyVaultUser, resetLogRocketSession } from './logrocket.js';
  import { connectProductEvents } from './product-events.js';
  import { LOGROCKET_APP_ID, logRocketOptions } from './logrocket-privacy.js';
  import { isAndroidApp } from '../app/android-app-mode.js';
  import { CONNECT_RETURN_KEY } from '../app/constants.js';
  import LogoMark from './redesign/components/LogoMark.svelte';
  import AccountLimitDialog from './redesign/panels/AccountLimitDialog.svelte';
  import SalesAssistant from './redesign/components/SalesAssistant.svelte';
  import {
    ACCOUNT_LIMIT_CHECKOUT_INTERVAL,
    ACCOUNT_LIMIT_CHECKOUT_PLAN,
    isConfirmedFreeAtLimit
  } from '../app/session/account-limit.js';
  import { canCallVaultTempMail } from './redesign/account-assistant/billing-gate.js';
  import {
    applyAppearanceToElement,
    DEFAULT_APPEARANCE,
    persistAppearancePrefs,
    readAppearancePrefs,
    resolveAppearanceMode
  } from './redesign/appearance.js';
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
  /** @type {import('./redesign/appearance.js').AppearancePrefs} */
  let appearance = { ...DEFAULT_APPEARANCE };
  const appearanceStore = writable(appearance);
  let rootEl;
  let systemThemeMq = null;
  const redesignTheme = writable(/** @type {'light' | 'dark'} */ ('light'));
  setContext('rd-theme', {
    theme: redesignTheme,
    toggleTheme: () => {
      setTheme(get(redesignTheme) === 'dark' ? 'light' : 'dark');
    }
  });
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
    hasPendingEdits: () => accountEditor.getPendingEdits().size > 0,
    onAccountLimit: () => billingController.openUpgrade('account_limit')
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
    setupGoogleVault,
    unlockVault,
    migrateGoogleVault,
    openGoogleVault,
    signInWith,
    signInWithGoogle,
    signOutGoogle,
    loadCloudIdentity,
    saveAccounts,
    saveProfile,
    clearProfilePicture: clearProfilePictureSession,
    changePin: changePinSession,
    deleteUserAccount,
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
    billingReady: billingReadyStore,
    billingBusy: billingBusyStore,
    billingMessage: billingMessageStore,
    upgradeOpen: upgradeOpenStore,
    accountLimitPromptOpen: accountLimitPromptOpenStore,
    billingStatusError: billingStatusErrorStore,
    loadBillingStatus,
    resetBilling,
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
    flushPendingAccountEdits,
    onAccountDeleted: (id) => vaultSession.recordDeletion(id)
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
      if (
        !canCallVaultTempMail({
          billingReady: get(billingReadyStore),
          billingStatusError: get(billingStatusErrorStore),
          billing: get(billingStore)
        })
      ) {
        return;
      }
      const credentials = billingCredentialsFromSession({
        username: normalizedCloudUsername(),
        cloudAuthHash: get(sessionStore).cloudAuthHash
      });
      try {
        let response = await fetch('/api/mail/temp', {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          credentials: 'same-origin',
          body: JSON.stringify({ action: 'keep', address, label, ...credentials })
        });
        if (response.status === 404) {
          response = await fetch('/api/mail/temp', {
            method: 'POST',
            headers: { 'content-type': 'application/json' },
            credentials: 'same-origin',
            body: JSON.stringify({ action: 'claim', address, ...credentials })
          });
          if (response.ok) {
            await fetch('/api/mail/temp', {
              method: 'POST',
              headers: { 'content-type': 'application/json' },
              credentials: 'same-origin',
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
  $: billingReady = $billingReadyStore;
  $: billingBusy = $billingBusyStore;
  $: billingMessage = $billingMessageStore;
  $: upgradeOpen = $upgradeOpenStore;
  $: accountLimitPromptOpen = $accountLimitPromptOpenStore;
  $: billingStatusError = $billingStatusErrorStore;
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
    accessProvider,
    accessProfileName,
    accessAvatarUrl,
    deviceAccounts,
    syncStatus,
    profileMessage,
    profileSaving
  } = $sessionStore);

  function resetUiAfterLock() {
    resetBilling();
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
    // No session replay inside the Android app.
    if (!isAndroidApp()) {
      try {
        // Replays mask every input and all page text, and drop request/response bodies.
        LogRocket.init(LOGROCKET_APP_ID, logRocketOptions());
        connectProductEvents(LogRocket);
      } catch (_) {
        /* already initialized in HMR */
      }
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
    appearance = readAppearancePrefs();
    theme = resolveAppearanceMode(appearance);
    applyAppearance();
    sidebarOpen = launch.sidebarOpen;
    onboardingRoute = launch.onboardingRoute || $page.url.pathname === '/onboarding';
    onboardingStartStep = launch.onboardingStartStep;

    void bootVaultIdentity({
      rememberedPin: launch.rememberedPin,
      loadCloudIdentity,
      loadBillingStatus,
      billingResult: launch.billingResult,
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
  $: atAccountLimit = isConfirmedFreeAtLimit({
    billingReady,
    plan: billing.plan,
    status: billing.status,
    limit: billing.limit === null ? null : accountLimit,
    accountCount: accounts.length
  });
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
    mirrors.tempMailPreferredAddress.push();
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

  /**
   * Switch to another account signed in on this device, then reload so every
   * screen starts fresh with that account's vault. Throws with a message to show.
   */
  async function switchSignedInAccount(email) {
    flushPendingAccountEdits({ saveImmediately: true });
    const result = await vaultSession.switchAccount(email);
    if (result.ok && !result.same && browser) window.location.assign('/app');
    return result;
  }

  /** Sign in with one more account on this device (it joins the account switcher). */
  async function addSignedInAccount(provider = 'google') {
    flushPendingAccountEdits({ saveImmediately: true });
    await vaultSession.settleBeforeAccountChange();
    vaultSession.signInWith(provider);
  }

  /** Sign out of every account on this device. */
  async function signOutAllAccounts() {
    flushPendingAccountEdits({ saveImmediately: true });
    await signOutGoogle({ all: true });
  }

  function forgetSignedInAccount(email) {
    return vaultSession.forgetDeviceAccount(email);
  }

  function requestEmailCode(email) {
    return vaultSession.requestEmailCode(email);
  }

  /** Email + password sign-in (also adds the account to this device's switcher). */
  async function signInWithEmail(details) {
    flushPendingAccountEdits({ saveImmediately: true });
    await vaultSession.signInWithEmail(details);
    if (browser) window.location.assign('/app');
  }

  /** Finish an emailed-code sign-up or password reset, then open that vault. */
  async function finishEmailSignIn(details) {
    flushPendingAccountEdits({ saveImmediately: true });
    await vaultSession.finishEmailSignIn(details);
    if (browser) window.location.assign('/app');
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

  function applyAppearance() {
    appearance = persistAppearancePrefs(appearance);
    theme = resolveAppearanceMode(appearance);
    appearanceStore.set(appearance);
    applyAppearanceToElement(rootEl, appearance);
    redesignTheme.set(theme);
    syncSystemThemeListener();
  }

  function setAppearance(next) {
    appearance = { ...appearance, ...next };
    applyAppearance();
  }

  /**
   * Merge password-manager / CSV accounts into the open vault.
   * @param {any[]} incoming
   * @param {{ respectLimit?: boolean }} [options]
   */
  async function mergeImportedAccounts(incoming, { respectLimit = true } = {}) {
    const list = Array.isArray(incoming) ? incoming : [];
    if (!list.length) {
      return { ok: false, added: 0, skipped: 0, truncated: 0, error: 'Nothing to import.' };
    }

    const existing = get(accountsStore);
    let room = Infinity;
    if (respectLimit && billingReady && Number.isFinite(accountLimit)) {
      room = Math.max(0, accountLimit - existing.length);
      if (room <= 0) {
        openUpgrade('account_limit');
        return {
          ok: false,
          added: 0,
          skipped: list.length,
          truncated: list.length,
          error: 'limit',
          atLimit: true
        };
      }
    }

    const truncated = Math.max(0, list.length - room);
    const toAdd = list.slice(0, room);
    await saveAccounts([...toAdd, ...existing]);
    return {
      ok: true,
      added: toAdd.length,
      skipped: 0,
      truncated,
      atLimit: truncated > 0
    };
  }

  function setTheme(nextTheme) {
    const mode = nextTheme === 'dark' || nextTheme === 'light' ? nextTheme : 'system';
    setAppearance({ mode });
  }

  function toggleTheme() {
    setTheme(theme === 'dark' ? 'light' : 'dark');
  }

  function syncSystemThemeListener() {
    if (!browser) return;
    if (!systemThemeMq) {
      systemThemeMq = window.matchMedia('(prefers-color-scheme: dark)');
      systemThemeMq.addEventListener('change', () => {
        if (appearance.mode === 'system') applyAppearance();
      });
    }
  }

  $: if (rootEl) applyAppearanceToElement(rootEl, appearance);
  $: redesignTheme.set(theme === 'dark' ? 'dark' : 'light');

  onDestroy(() => {
    systemThemeMq = null;
  });

  function deleteAccount(id, options = { confirmDelete: true }) {
    if (!deleteAccountManaged(id, options)) return;
    beginPanelClose(() => {
      showAccountEditor = false;
    });
  }



  function createMirror(read, write) {
    const store = writable(read());
    let applying = false;
    store.subscribe((value) => {
      if (applying) return;
      if (read() !== value) write(value);
    });
    return {
      store,
      push() {
        applying = true;
        store.set(read());
        applying = false;
      }
    };
  }

  const mirrors = {
    search: createMirror(() => search, (value) => { search = value; }),
    activeCategory: createMirror(() => activeCategory, (value) => { activeCategory = value; }),
    activePlatform: createMirror(() => activePlatform, (value) => { activePlatform = value; }),
    activeLibraryView: createMirror(() => activeLibraryView, (value) => { activeLibraryView = value; }),
    libraryLayout: createMirror(() => libraryLayout, (value) => { libraryLayout = value; }),
    sortMode: createMirror(() => sortMode, (value) => { sortMode = value; }),
    sortMenuOpen: createMirror(() => sortMenuOpen, (value) => { sortMenuOpen = value; }),
    accountPanelMenuOpen: createMirror(() => accountPanelMenuOpen, (value) => { accountPanelMenuOpen = value; }),
    showAccountEditor: createMirror(() => showAccountEditor, (value) => { showAccountEditor = value; }),
    showAddPanel: createMirror(() => showAddPanel, (value) => { showAddPanel = value; }),
    showProfileLink: createMirror(() => showProfileLink, (value) => { showProfileLink = value; }),
    tempMailPreferredAddress: createMirror(() => tempMailPreferredAddress, (value) => { tempMailPreferredAddress = value; }),
    showCurrentPin: createMirror(() => showCurrentPin, (value) => { showCurrentPin = value; }),
    sidebarOpen: createMirror(() => sidebarOpen, (value) => { sidebarOpen = value; }),
    mobileSidebarOpen: createMirror(() => mobileSidebarOpen, (value) => { mobileSidebarOpen = value; }),
    gamePickerOpen: createMirror(() => gamePickerOpen, (value) => { gamePickerOpen = value; }),
    platformQuery: createMirror(() => platformQuery, (value) => { platformQuery = value; }),
    platformSuggestIndex: createMirror(() => platformSuggestIndex, (value) => { platformSuggestIndex = value; }),
    platformFieldError: createMirror(() => platformFieldError, (value) => { platformFieldError = value; }),
    accountCredentialError: createMirror(() => accountCredentialError, (value) => { accountCredentialError = value; }),
    addAccountMode: createMirror(() => addAccountMode, (value) => { addAccountMode = value; }),
    showFormPassword: createMirror(() => showFormPassword, (value) => { showFormPassword = value; }),
    currentPinCode: createMirror(() => currentPinCode, (value) => { currentPinCode = value; }),
    newPinCode: createMirror(() => newPinCode, (value) => { newPinCode = value; }),
    confirmNewPinCode: createMirror(() => confirmNewPinCode, (value) => { confirmNewPinCode = value; }),
    pinChangeMessage: createMirror(() => pinChangeMessage, (value) => { pinChangeMessage = value; }),
    pinChangeBusy: createMirror(() => pinChangeBusy, (value) => { pinChangeBusy = value; }),
    accountCreateBusy: createMirror(() => accountCreateBusy, (value) => { accountCreateBusy = value; }),
    onboardingRoute: createMirror(() => onboardingRoute, (value) => { onboardingRoute = value; }),
    onboardingStartStep: createMirror(() => onboardingStartStep, (value) => { onboardingStartStep = value; }),
    theme: createMirror(() => theme, (value) => { theme = value; }),
    form: createMirror(() => form, (value) => { form = value; }),
    formSections: createMirror(() => formSections, (value) => { formSections = value; })
  };

  $: search, mirrors.search.push();
  $: activeCategory, mirrors.activeCategory.push();
  $: activePlatform, mirrors.activePlatform.push();
  $: activeLibraryView, mirrors.activeLibraryView.push();
  $: libraryLayout, mirrors.libraryLayout.push();
  $: sortMode, mirrors.sortMode.push();
  $: sortMenuOpen, mirrors.sortMenuOpen.push();
  $: accountPanelMenuOpen, mirrors.accountPanelMenuOpen.push();
  $: showAccountEditor, mirrors.showAccountEditor.push();
  $: showAddPanel, mirrors.showAddPanel.push();
  $: showProfileLink, mirrors.showProfileLink.push();
  $: tempMailPreferredAddress, mirrors.tempMailPreferredAddress.push();
  $: showCurrentPin, mirrors.showCurrentPin.push();
  $: sidebarOpen, mirrors.sidebarOpen.push();
  $: mobileSidebarOpen, mirrors.mobileSidebarOpen.push();
  $: gamePickerOpen, mirrors.gamePickerOpen.push();
  $: platformQuery, mirrors.platformQuery.push();
  $: platformSuggestIndex, mirrors.platformSuggestIndex.push();
  $: platformFieldError, mirrors.platformFieldError.push();
  $: accountCredentialError, mirrors.accountCredentialError.push();
  $: addAccountMode, mirrors.addAccountMode.push();
  $: showFormPassword, mirrors.showFormPassword.push();
  $: currentPinCode, mirrors.currentPinCode.push();
  $: newPinCode, mirrors.newPinCode.push();
  $: confirmNewPinCode, mirrors.confirmNewPinCode.push();
  $: pinChangeMessage, mirrors.pinChangeMessage.push();
  $: pinChangeBusy, mirrors.pinChangeBusy.push();
  $: accountCreateBusy, mirrors.accountCreateBusy.push();
  $: onboardingRoute, mirrors.onboardingRoute.push();
  $: onboardingStartStep, mirrors.onboardingStartStep.push();
  $: theme, mirrors.theme.push();
  $: form, mirrors.form.push();
  $: formSections, mirrors.formSections.push();

  const state = writable({});
  $: state.set({
    path,
    accounts,
    profile,
    selectedId,
    selectedAccount,
    sidePanelActive,
    billing,
    billingLoading,
    billingReady,
    billingBusy,
    billingMessage,
    upgradeOpen,
    accountLimitPromptOpen,
    billingStatusError,
    accountPanelEditing,
    accountEditBaseline,
    editorCredentialError,
    editorSaveStatus,
    linkedSectionError,
    linksSectionError,
    copiedEditorField,
    authBusy,
    googleLoginBusy,
    identityLoading,
    appBooting,
    isUnlocked,
    hasLegacyData,
    accessEmail,
    accessProvider,
    accessProfileName,
    accessAvatarUrl,
    deviceAccounts,
    syncStatus,
    profileMessage,
    profileSaving,
    categories,
    platforms,
    favoriteCount,
    categoryCounts,
    platformCounts,
    currentProfileName,
    currentProfileInitial,
    currentProfileAvatar,
    currentProfileIdentity,
    mailCredentials,
    cloudBackupSummary,
    filteredAccounts,
    libraryTitle,
    accountEditDirty,
    selectedPlatformOption,
    customGameCatalog,
    platformMatches,
    platformPreview,
    platformMenuCaption,
    currentPlan,
    accountLimit,
    atAccountLimit,
    accountAllowanceLabel,
    sortPicker,
    accountPanelMenu,
    addPanelElement,
    pinRevealTimer,
    GOOGLE_LOGO_URL,
    vaultMode: $vaultMode
  });

  setVaultContext({
    state,
    search: mirrors.search.store,
    activeCategory: mirrors.activeCategory.store,
    activePlatform: mirrors.activePlatform.store,
    activeLibraryView: mirrors.activeLibraryView.store,
    libraryLayout: mirrors.libraryLayout.store,
    sortMode: mirrors.sortMode.store,
    sortMenuOpen: mirrors.sortMenuOpen.store,
    accountPanelMenuOpen: mirrors.accountPanelMenuOpen.store,
    showAccountEditor: mirrors.showAccountEditor.store,
    showAddPanel: mirrors.showAddPanel.store,
    showProfileLink: mirrors.showProfileLink.store,
    tempMailPreferredAddress: mirrors.tempMailPreferredAddress.store,
    showCurrentPin: mirrors.showCurrentPin.store,
    sidebarOpen: mirrors.sidebarOpen.store,
    mobileSidebarOpen: mirrors.mobileSidebarOpen.store,
    gamePickerOpen: mirrors.gamePickerOpen.store,
    platformQuery: mirrors.platformQuery.store,
    platformSuggestIndex: mirrors.platformSuggestIndex.store,
    platformFieldError: mirrors.platformFieldError.store,
    accountCredentialError: mirrors.accountCredentialError.store,
    addAccountMode: mirrors.addAccountMode.store,
    showFormPassword: mirrors.showFormPassword.store,
    currentPinCode: mirrors.currentPinCode.store,
    newPinCode: mirrors.newPinCode.store,
    confirmNewPinCode: mirrors.confirmNewPinCode.store,
    pinChangeMessage: mirrors.pinChangeMessage.store,
    pinChangeBusy: mirrors.pinChangeBusy.store,
    accountCreateBusy: mirrors.accountCreateBusy.store,
    onboardingRoute: mirrors.onboardingRoute.store,
    onboardingStartStep: mirrors.onboardingStartStep.store,
    theme: mirrors.theme.store,
    form: mirrors.form.store,
    formSections: mirrors.formSections.store,
    accountsStore,
    profileStore,
    selectedIdStore,
    sessionStore,
    vaultMode,
    pinCode,
    confirmPinCode,
    authError,
    cloudUsername,
    detailSections,
    showSelectedPassword,
    sidePanelActiveStore,
    billingStore,
    vaultApi,
    getGoogleVaultKey,
    encryptVault,
    cleanPin,
    displayNameFromIdentity,
    platformInitial,
    hideBrokenCardIcon,
    hideBrokenPlatformLogo,
    linkedAccountIsComplete,
    quickLinkIsComplete,
    filledLinkedAccounts,
    filledQuickLinks,
    openExternalLink,
    setupVault,
    setupGoogleVault,
    unlockVault,
    migrateGoogleVault,
    openGoogleVault,
    signInWith,
    signInWithGoogle,
    signOutGoogle,
    switchSignedInAccount,
    addSignedInAccount,
    signOutAllAccounts,
    forgetSignedInAccount,
    requestEmailCode,
    signInWithEmail,
    finishEmailSignIn,
    saveProfile,
    exportEncryptedBackup,
    importEncryptedBackup,
    mergeImportedAccounts,
    syncAuthLogRocketUser,
    setVaultMode,
    setForceCloudUnlock,
    setAuthError,
    currentSessionPin,
    normalizedCloudUsername,
    loadBillingStatus,
    openUpgrade,
    closeUpgrade,
    beginCheckout,
    openBillingPortal,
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
    updateAccount,
    updateAccountStatus,
    updateLinkedAccount,
    addLinkedAccount,
    removeLinkedAccount,
    updateAccountLink,
    addAccountLink,
    addFortniteTrackerLink,
    removeAccountLink,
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
    handleAddPanelKeydown,
    beginPanelOpen,
    beginPanelClose,
    isSidePanelActive,
    chooseSortMode,
    handleSortMenuKeydown,
    closeAccountEditor,
    toggleSidebar,
    toggleMobileSidebar,
    closeMobileSidebar,
    closeMobileOverlays,
    openVault,
    openTempMail,
    openSettings,
    revealCurrentPin,
    hideCurrentPin,
    openOnboarding,
    createVaultFromOnboarding,
    finishOnboarding,
    signOutAccount,
    uploadProfilePicture,
    clearProfilePicture,
    changePin,
    deleteUserAccount,
    toggleFavorite,
    openAccountEditor,
    showAllAccounts,
    showFavoriteAccounts,
    editorPlatformOptions,
    updateEditorPlatform,
    setTheme,
    toggleTheme,
    setAppearance,
    appearance: appearanceStore,
    deleteAccount,
    lockVault,
    PLAN_DETAILS,
    setSortPicker: (el) => {
      sortPicker = el;
    },
    setAccountPanelMenu: (el) => {
      accountPanelMenu = el;
    },
    setAddPanelElement: (el) => {
      addPanelElement = el;
    },
    setAddPanelTrigger: (el) => {
      addPanelTrigger = el;
    }
  });

  $: if (browser && !isUnlocked && !appBooting && $vaultMode !== 'migrate' && !accessEmail) {
    if (path === '/signup' && $vaultMode !== 'setup') setVaultMode('setup');
    else if (path === '/login' && $vaultMode !== 'unlock') setVaultMode('unlock');
  }

  $: if (browser && isUnlocked && (path === '/' || path === '/login' || path === '/signup')) {
    void goto('/app', { replaceState: true });
  }

  // The AI-connector consent page (/connect) sends people here to finish moving an old PIN
  // vault to their sign-in. Once the vault opens, take them back to that request.
  let connectReturnChecked = false;
  $: if (browser && isUnlocked && !connectReturnChecked) {
    connectReturnChecked = true;
    try {
      const saved = JSON.parse(sessionStorage.getItem(CONNECT_RETURN_KEY) || 'null');
      sessionStorage.removeItem(CONNECT_RETURN_KEY);
      if (String(saved?.path || '').startsWith('/connect?request=') && Date.now() - Number(saved.at) < 30 * 60 * 1000) {
        window.location.assign(saved.path);
      }
    } catch {
      /* Storage blocked: the person starts again from the AI app. */
    }
  }


</script>

<svelte:window on:keydown={handleAddPanelKeydown} />

<div
  bind:this={rootEl}
  class="rd-root min-h-[100dvh]"
  class:dark={theme === 'dark'}
  data-accent={appearance.accent}
  data-radius={appearance.radius}
  data-surface={appearance.surface}
  data-background={appearance.background}
  data-cta={appearance.cta}
  data-mode={appearance.mode}
>
  <div class="rd-atmosphere" aria-hidden="true"></div>
  {#if appBooting}
    <main class="flex min-h-[100dvh] flex-col items-center justify-center gap-4 px-6">
      <LogoMark size={40} />
      <p class="text-[14px] text-mute">Opening your vault…</p>
    </main>
  {:else}
    <slot />
  {/if}
  {#if !$page.url.pathname.startsWith('/admin')}
    <SalesAssistant />
  {/if}
  {#if isUnlocked}
    <AccountLimitDialog
      open={Boolean(accountLimitPromptOpen)}
      busy={Boolean(billingBusy)}
      message={billingMessage || ''}
      on:close={closeUpgrade}
      on:checkout={() => beginCheckout(ACCOUNT_LIMIT_CHECKOUT_PLAN, ACCOUNT_LIMIT_CHECKOUT_INTERVAL)}
    />
  {/if}
</div>
