<script>
  import { onMount, tick } from 'svelte';
  import Onboarding from './Onboarding.svelte';
  import Paywall from './Paywall.svelte';
  import {
    AuthScreen,
    VaultSidebar,
    SettingsPage,
    LibraryView,
    AccountDetailPanel,
    AddAccountPanel
  } from './components/index.js';
  import { identifyVaultUser, resetLogRocketSession } from './lib/logrocket.js';
  import { forgetTrustedDevice } from './lib/trustedDevice.js';
  import {
    STORAGE_KEY,
    LEGACY_STORAGE_KEY,
    SESSION_PIN_KEY,
    SESSION_AUTH_KEY,
    USERNAME_KEY,
    PENDING_SYNC_KEY,
    THEME_KEY,
    SIDEBAR_KEY,
    ONBOARDING_KEY,
    ONBOARDING_RESUME_KEY,
    GOOGLE_LOGO_URL,
    PLAN_DETAILS,
    PANEL_TRANSITION_MS,
    ACCOUNT_EDIT_DELAY,
    ACCOUNT_SAVE_DELAY
  } from './app/constants.js';
  import {
    base64ToBytes,
    authHashFor,
    deriveVaultKey,
    encryptVault,
    decryptVault
  } from './app/crypto.js';
  import {
    blankForm,
    blankProfile,
    normalizeProfile,
    normalizeAccount,
    normalizeVaultPayload,
    mergeVaultPayloads,
    accountEditableSnapshot,
    isValidEmail,
    cleanPin
  } from './app/accounts.js';
  import {
    vaultApi,
    readStoredVault,
    hasPendingCloudSync,
    markPendingCloudSync,
    clearPendingCloudSync,
    getLegacyAccounts
  } from './app/vault-service.ts';
  import { createBillingClient } from './app/billing-service.js';
  import { googleAuthErrorMessage, summarizeCloudBackup } from './app/auth-messages.js';
  import {
    displayNameFromIdentity,
    loadCachedProfile,
    saveCachedProfile,
    removeCachedProfilePicture,
    mergeCachedProfile
  } from './app/profile-cache.js';
  import {
    encryptedBackupFilename,
    readEncryptedBackupText,
    parseEncryptedBackupText,
    mergeConflictingVaults
  } from './app/sync.js';
  import {
    platformOptions,
    automaticLogoRules,
    normalizeUrl,
    fortniteTrackerUrl,
    isFortniteName,
    defaultGameIcon,
    normalizeLogoText,
    formatGameSuggestionName,
    buildCustomGameCatalog,
    scoreCustomGameSuggestion,
    matchCustomGameSuggestions,
    matchPlatformSuggestions,
    normalizeIconUrl
  } from './app/catalog.js';

  const favoriteButtonAnimations = new WeakMap();
  let accounts = [];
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
  let selectedId = null;
  let showAccountEditor = false;
  let showAddPanel = false;
  let addPanelElement;
  let addPanelTrigger;
  let form = blankForm();
  let profile = blankProfile();
  let profileMessage = '';
  let profileSaving = false;
  let showProfileLink = false;
  let activePage = 'vault';
  let showCurrentPin = false;
  let pinRevealTimer = null;
  let sidebarOpen = true;
  let mobileSidebarOpen = false;
  let sidePanelActive = false;
  let panelCloseTimer;
  let gamePickerOpen = false;
  let platformQuery = '';
  let platformSuggestIndex = 0;
  let platformFieldError = '';
  let accountCredentialError = '';
  let addAccountMode = 'simple';
  let accountPanelEditing = false;
  let accountEditBaseline = null;
  let editorCredentialError = '';
  let linkedSectionError = '';
  let linksSectionError = '';
  let showSelectedPassword = false;
  let showFormPassword = false;
  let copiedEditorField = '';
  let copyFeedbackTimer = null;
  let editorSaveStatus = '';
  let editorSaveStatusTimer = null;
  let currentPinCode = '';
  let newPinCode = '';
  let confirmNewPinCode = '';
  let pinChangeMessage = '';
  let pinChangeBusy = false;
  let vaultKey = null;
  let vaultMode = 'setup';
  let pinCode = '';
  let confirmPinCode = '';
  let authError = '';
  let authBusy = false;
  let googleLoginBusy = false;
  let identityLoading = true;
  let appBooting = true;
  let forceCloudUnlock = false;
  let isUnlocked = false;
  let hasLegacyData = false;
  let cloudUsername = '';
  let accessEmail = '';
  let accessProfileName = '';
  let accessAvatarUrl = '';
  let cloudAuthHash = '';
  let cloudRevision = '';
  let pendingGoogleMigration = null;
  let googleVaultKeyPromise = null;
  let cloudRefreshBusy = false;
  let syncStatus = '';
  let accountCreateBusy = false;
  let billing = {
    plan: 'free',
    status: 'inactive',
    limit: 5,
    usage: 0,
    currentPeriodEnd: null,
    cancelAtPeriodEnd: false,
    hasBillingAccount: false
  };
  let billingLoading = false;
  let billingBusy = '';
  let billingMessage = '';
  let upgradeOpen = false;
  let billingInterval = 'yearly';
  let onboardingRoute = typeof window !== 'undefined' && window.location.pathname === '/onboarding';
  let onboardingStartStep = 0;
  let formSections = {
    linked: false,
    links: false,
    recovery: false
  };
  let detailSections = {
    linked: false,
    links: false,
    recovery: false
  };
  let theme = 'light';
  let accountEditTimer = null;
  let pendingAccountEdits = new Map();
  let accountSaveTimer = null;
  let pendingAccountSnapshot = null;
  let vaultWriteQueue = Promise.resolve();
  let vaultWriteBusy = false;
  const typingAnimations = new WeakMap();
  const typingGlyphAnimations = new WeakMap();
  const typingGlyphs = new WeakMap();
  const typingGlyphNodes = new Set();

  onMount(() => {
    theme =
      localStorage.getItem(THEME_KEY) ??
      (window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
    applyTheme(theme);
    sidebarOpen = localStorage.getItem(SIDEBAR_KEY) !== '0';
    cloudUsername = localStorage.getItem(USERNAME_KEY) ?? '';
    cloudAuthHash = sessionStorage.getItem(SESSION_AUTH_KEY) ?? '';
    vaultMode = localStorage.getItem(STORAGE_KEY) ? 'unlock' : 'setup';
    hasLegacyData = Boolean(localStorage.getItem(LEGACY_STORAGE_KEY));
    onboardingRoute = window.location.pathname === '/onboarding';
    onboardingStartStep = Number(new URLSearchParams(window.location.search).get('step')) || 0;

    const authParams = new URLSearchParams(window.location.search);
    const googleAuthError = authParams.get('auth_error');
    const billingResult = authParams.get('billing');
    if (googleAuthError) {
      authError = googleAuthErrorMessage(googleAuthError);
      authParams.delete('auth_error');
      const cleanQuery = authParams.toString();
      window.history.replaceState(
        null,
        '',
        `${window.location.pathname}${cleanQuery ? `?${cleanQuery}` : ''}${window.location.hash}`
      );
    }
    if (billingResult) {
      billingMessage = billingResult === 'success'
        ? 'Payment received. Your plan will update in a moment.'
        : 'Checkout was closed. Your current plan has not changed.';
      authParams.delete('billing');
      const cleanQuery = authParams.toString();
      window.history.replaceState(
        null,
        '',
        `${window.location.pathname}${cleanQuery ? `?${cleanQuery}` : ''}${window.location.hash}`
      );
    }

    const rememberedPin = sessionStorage.getItem(SESSION_PIN_KEY);
    const authParamsForReset = new URLSearchParams(window.location.search);
    if (authParamsForReset.get('vault_reset') === 'success') {
      authError = '';
      syncStatus = 'Encrypted backup downloaded. Your empty Google vault is ready.';
      authParamsForReset.delete('vault_reset');
      const cleanResetQuery = authParamsForReset.toString();
      window.history.replaceState(
        null,
        '',
        `${window.location.pathname}${cleanResetQuery ? `?${cleanResetQuery}` : ''}${window.location.hash}`
      );
    }

    void (async () => {
      try {
        await loadCloudIdentity();
        if (normalizedCloudUsername()) loadBillingStatus();
        if (accessEmail) {
          sessionStorage.removeItem(SESSION_PIN_KEY);
          sessionStorage.removeItem(SESSION_AUTH_KEY);
          await forgetTrustedDevice(accessEmail).catch(() => undefined);
          if (!isUnlocked) {
            if (vaultMode === 'setup') await setupGoogleVault();
            else await openGoogleVault();
          }
          return;
        }
        if (rememberedPin && vaultMode === 'unlock' && !isUnlocked) {
          await unlockVault(rememberedPin);
        }
      } finally {
        appBooting = false;
      }
    })();

    const syncActivePage = () => {
      activePage = window.location.hash === '#settings' ? 'settings' : 'vault';
      if (window.location.hash === '#add-entry') {
        showAddPanel = true;
        showAccountEditor = false;
        addAccountMode = 'simple';
        collapseFormSections();
        tick().then(() => beginPanelOpen());
      }
      if (activePage !== 'settings') hideCurrentPin();
    };

    syncActivePage();
    window.addEventListener('hashchange', syncActivePage);
    const syncPath = () => {
      onboardingRoute = window.location.pathname === '/onboarding';
      onboardingStartStep = Number(new URLSearchParams(window.location.search).get('step')) || 0;
    };
    window.addEventListener('popstate', syncPath);
    const closeSortMenuOutside = (event) => {
      if (sortMenuOpen && sortPicker && !sortPicker.contains(event.target)) sortMenuOpen = false;
      if (accountPanelMenuOpen && accountPanelMenu && !accountPanelMenu.contains(event.target)) accountPanelMenuOpen = false;
    };
    const flushEditedAccount = (event) => {
      if (pendingAccountEdits.size && event.target.closest('.library-editor')) {
        flushPendingAccountEdits({ saveImmediately: true });
      }
      if (pendingAccountSnapshot && event.target.closest('.library-editor')) {
        flushPendingAccountSave();
      }
    };
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const textMeasureCanvas = document.createElement('canvas');
    const textMeasureContext = textMeasureCanvas.getContext('2d');

    const positionTypingGlyph = (field, glyph, character) => {
      if (!(field instanceof HTMLInputElement) || !textMeasureContext) return false;

      const style = window.getComputedStyle(field);
      const rect = field.getBoundingClientRect();
      const caretIndex = field.selectionStart ?? field.value.length;
      const textBeforeCaret = field.value.slice(0, caretIndex);
      const letterSpacing = Number.parseFloat(style.letterSpacing) || 0;
      const paddingLeft = Number.parseFloat(style.paddingLeft) || 0;
      const paddingRight = Number.parseFloat(style.paddingRight) || 0;

      textMeasureContext.font = `${style.fontStyle} ${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
      const textWidth =
        textMeasureContext.measureText(textBeforeCaret).width +
        Math.max(0, textBeforeCaret.length - 1) * letterSpacing;
      const glyphWidth = textMeasureContext.measureText(character).width;
      const caretX = rect.left + paddingLeft + textWidth - field.scrollLeft;
      const glyphX = Math.min(
        Math.max(rect.left + paddingLeft, caretX - glyphWidth / 2),
        rect.right - paddingRight
      );

      glyph.style.left = `${glyphX}px`;
      glyph.style.top = `${rect.top + rect.height / 2}px`;
      glyph.style.fontFamily = style.fontFamily;
      glyph.style.fontSize = style.fontSize;
      glyph.style.fontWeight = style.fontWeight;
      glyph.style.letterSpacing = style.letterSpacing;
      return true;
    };

    const playTypingGlyph = (field, event) => {
      if (!(field instanceof HTMLInputElement) || event.inputType?.startsWith('delete')) return;

      const fieldType = (field.type || 'text').toLowerCase();
      if (!['text', 'email', 'password', 'url', 'tel', 'search'].includes(fieldType)) return;

      const insertedText = typeof event.data === 'string' ? event.data : '';
      const character = fieldType === 'password' ? '•' : insertedText.slice(-1);
      if (!character && insertedText !== ' ') return;

      let glyph = typingGlyphs.get(field);
      if (!glyph) {
        glyph = document.createElement('span');
        glyph.className = 'typing-strike';
        glyph.setAttribute('aria-hidden', 'true');
        document.body.appendChild(glyph);
        typingGlyphs.set(field, glyph);
        typingGlyphNodes.add(glyph);
      }

      glyph.textContent = character || '\u00a0';
      if (!positionTypingGlyph(field, glyph, character || ' ')) return;

      typingGlyphAnimations.get(glyph)?.cancel();
      const animation = glyph.animate(
        [
          { opacity: 0, transform: 'translate(-50%, -38%) scale(1.32)' },
          { opacity: 0.86, transform: 'translate(-50%, -50%) scale(1.04)', offset: 0.3 },
          { opacity: 0.38, transform: 'translate(-50%, -50%) scale(0.98)', offset: 0.68 },
          { opacity: 0, transform: 'translate(-50%, -50%) scale(1)' }
        ],
        {
          duration: 260,
          easing: 'cubic-bezier(0.16, 1, 0.3, 1)'
        }
      );
      typingGlyphAnimations.set(glyph, animation);
    };

    const animateTypingFeedback = (event) => {
      const field = event.target;
      if (
        !field.matches?.(
          '.library-add-panel input:not([type="file"]):not([type="checkbox"]):not([type="radio"]), .library-add-panel textarea, .library-editor input:not([type="file"]):not([type="checkbox"]):not([type="radio"]), .library-editor textarea'
        ) ||
        event.isComposing ||
        reducedMotion.matches ||
        typeof field.animate !== 'function'
      ) {
        return;
      }

      typingAnimations.get(field)?.cancel();
      const animation = field.animate(
        [
          { transform: 'translateY(-1px) scale(1)' },
          {
            transform: event.inputType?.startsWith('delete')
              ? 'translateY(-1px) scale(0.998)'
              : 'translateY(-1px) scale(1.004)',
            offset: 0.42
          },
          { transform: 'translateY(-1px) scale(1)' }
        ],
        {
          duration: 150,
          easing: 'cubic-bezier(0.16, 1, 0.3, 1)'
        }
      );
      typingAnimations.set(field, animation);
      playTypingGlyph(field, event);
    };
    const flushBeforeLeave = () => {
      flushPendingAccountEdits({ saveImmediately: true });
      flushPendingAccountSave();
    };
    const refreshWhenActive = () => {
      if (document.visibilityState === 'visible') refreshVaultFromCloud();
    };
    window.addEventListener('pointerdown', closeSortMenuOutside);
    window.addEventListener('focusout', flushEditedAccount);
    window.addEventListener('input', animateTypingFeedback, { passive: true });
    window.addEventListener('pagehide', flushBeforeLeave);
    window.addEventListener('focus', refreshWhenActive);
    window.addEventListener('online', refreshWhenActive);
    document.addEventListener('visibilitychange', refreshWhenActive);

    return () => {
      window.removeEventListener('hashchange', syncActivePage);
      window.removeEventListener('popstate', syncPath);
      window.removeEventListener('pointerdown', closeSortMenuOutside);
      window.removeEventListener('focusout', flushEditedAccount);
      window.removeEventListener('input', animateTypingFeedback);
      window.removeEventListener('pagehide', flushBeforeLeave);
      window.removeEventListener('focus', refreshWhenActive);
      window.removeEventListener('online', refreshWhenActive);
      document.removeEventListener('visibilitychange', refreshWhenActive);
      if (pinRevealTimer) window.clearTimeout(pinRevealTimer);
      if (copyFeedbackTimer) window.clearTimeout(copyFeedbackTimer);
      typingGlyphNodes.forEach((glyph) => glyph.remove());
      typingGlyphNodes.clear();
      flushBeforeLeave();
    };
  });

  $: categories = ['All', ...new Set(accounts.map((account) => account.category).filter(Boolean))];
  $: platforms = ['All', ...new Set(accounts.map((account) => account.gameName).filter(Boolean))].sort((a, b) =>
    a === 'All' ? -1 : b === 'All' ? 1 : a.localeCompare(b)
  );
  $: favoriteCount = accounts.filter((account) => account.favorite).length;
  $: categoryCounts = Object.fromEntries(
    categories.filter((category) => category !== 'All').map((category) => [category, accountCountForCategory(category)])
  );
  $: platformCounts = Object.fromEntries(
    platforms.filter((platform) => platform !== 'All').map((platform) => [platform, accountCountForPlatform(platform)])
  );
  $: currentProfileName =
    profile.displayName?.trim() || accessProfileName.trim() || displayNameFromIdentity(accessEmail || cloudUsername);
  $: currentProfileInitial = currentProfileName.trim().slice(0, 1).toUpperCase();
  $: currentProfileAvatar = profile.avatarUrl?.trim() || accessAvatarUrl;
  $: currentProfileIdentity = (accessEmail || cloudUsername).trim().toLowerCase();
  $: cloudBackupSummary = summarizeCloudBackup(syncStatus);

  $: if (isUnlocked && normalizedCloudUsername()) {
    identifyVaultUser(normalizedCloudUsername(), {
      name: currentProfileName,
      email: accessEmail || undefined,
      accountType: accessEmail ? 'google' : 'username'
    });
  }
  $: filteredAccounts = accounts
    .filter((account) => activeLibraryView !== 'favorites' || account.favorite)
    .filter((account) => activeCategory === 'All' || account.category === activeCategory)
    .filter((account) => activePlatform === 'All' || account.gameName === activePlatform)
    .filter((account) => {
      const linkedText = (account.linkedAccounts ?? [])
        .map((linked) => `${linked.type} ${linked.label} ${linked.value}`)
        .join(' ');
      const linkText = (account.links ?? []).map((link) => `${link.label} ${link.url}`).join(' ');
      const haystack = `${account.gameName} ${account.service} ${account.username} ${account.loginEmail} ${account.email} ${account.category} ${account.notes} ${linkedText} ${linkText}`.toLowerCase();
      return haystack.includes(search.toLowerCase());
    })
    .sort((a, b) =>
      sortMode === 'alphabetical'
        ? (a.service || a.gameName).localeCompare(b.service || b.gameName)
        : new Date(b.updatedAt) - new Date(a.updatedAt)
    );
  $: libraryTitle =
    activeLibraryView === 'favorites'
      ? 'Favorites'
      : activePlatform !== 'All'
        ? activePlatform
        : activeCategory !== 'All'
          ? activeCategory
          : 'All accounts';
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
  $: accountAllowanceLabel = Number.isFinite(accountLimit) ? `${accounts.length} of ${accountLimit}` : `${accounts.length} unlimited`;

  function chooseSortMode(mode) {
    sortMode = mode;
    sortMenuOpen = false;
  }

  function handleSortMenuKeydown(event) {
    if (event.key !== 'Escape') return;
    sortMenuOpen = false;
    sortPicker?.querySelector('.sort-trigger')?.focus();
  }

  function cachedProfileKey() {
    return normalizedCloudUsername() || cloudUsername || 'local';
  }

  function cacheProfile(nextProfile) {
    saveCachedProfile(cachedProfileKey(), nextProfile);
  }

  function mergeProfileWithCache(nextProfile) {
    const key = cachedProfileKey();
    return mergeCachedProfile(nextProfile, {
      accessProfileName,
      usernameForDisplay: normalizedCloudUsername(),
      cachedProfile: loadCachedProfile(key)
    });
  }

  async function getGoogleVaultKey() {
    if (!accessEmail) throw new Error('Sign in with Google to open this vault.');
    if (!googleVaultKeyPromise) {
      googleVaultKeyPromise = vaultApi('googleKey')
        .then(({ key }) =>
          crypto.subtle.importKey('raw', base64ToBytes(key), { name: 'AES-GCM' }, false, [
            'encrypt',
            'decrypt'
          ])
        )
        .catch((error) => {
          googleVaultKeyPromise = null;
          throw error;
        });
    }
    return googleVaultKeyPromise;
  }

  function finishVaultUnlock(decryptedVault, stored, revision, status) {
    accounts = decryptedVault.accounts.map(normalizeAccount);
    profile = mergeProfileWithCache(decryptedVault.profile);
    if (profile.avatarUrl || profile.displayName) cacheProfile(profile);
    selectedId = accounts[0]?.id ?? null;
    localStorage.setItem(STORAGE_KEY, JSON.stringify(stored));
    localStorage.setItem(USERNAME_KEY, normalizedCloudUsername());
    clearPendingCloudSync();
    cloudUsername = normalizedCloudUsername();
    cloudRevision = revision ?? '';
    cloudAuthHash = '';
    isUnlocked = true;
    vaultMode = 'unlock';
    forceCloudUnlock = false;
    syncStatus = status;
    loadBillingStatus();
  }

  async function setupGoogleVault() {
    authError = '';
    authBusy = true;
    try {
      const username = normalizedCloudUsername();
      if (!username || !accessEmail) throw new Error('Sign in with Google first.');
      vaultKey = await getGoogleVaultKey();
      const salt = crypto.getRandomValues(new Uint8Array(16));
      const initialAccounts = getLegacyAccounts(normalizeAccount) ?? [];
      const initialProfile = normalizeProfile({
        displayName: accessProfileName || displayNameFromIdentity(username)
      });
      const encryptedVault = await encryptVault(
        currentVaultPayload(initialAccounts, initialProfile),
        vaultKey,
        salt,
        'google'
      );
      const registration = await vaultApi('register', {
        vault: encryptedVault,
        accountCount: initialAccounts.length
      });
      profile = initialProfile;
      cacheProfile(initialProfile);
      localStorage.removeItem(LEGACY_STORAGE_KEY);
      finishVaultUnlock(
        currentVaultPayload(initialAccounts, initialProfile),
        encryptedVault,
        registration.revision,
        'Google vault created.'
      );
      resumeOnboardingIfNeeded();
    } catch (error) {
      vaultKey = null;
      if (error.status === 409) {
        vaultMode = 'unlock';
        authBusy = false;
        await openGoogleVault();
      } else {
        authError = error.status
          ? error.message
          : 'Your Google vault was not created. Check your connection and try again.';
      }
    } finally {
      authBusy = false;
    }
  }

  async function openGoogleVault() {
    if (!accessEmail || authBusy) return;
    authError = '';
    authBusy = true;
    try {
      const cloudVault = await vaultApi('login');
      cloudRevision = cloudVault.revision ?? '';
      if (cloudVault.vault?.keyMode !== 'google') {
        pendingGoogleMigration = cloudVault;
        vaultMode = 'migrate';
        authError = '';
        return;
      }

      vaultKey = await getGoogleVaultKey();
      const decryptedVault = await decryptVault(cloudVault.vault, vaultKey);
      pendingGoogleMigration = null;
      finishVaultUnlock(
        decryptedVault,
        cloudVault.vault,
        cloudVault.revision,
        'Up to date with cloud.'
      );
    } catch (error) {
      vaultKey = null;
      if (error.status === 404) {
        vaultMode = 'setup';
        authBusy = false;
        await setupGoogleVault();
        return;
      }
      authError = error.status
        ? error.message
        : 'Could not open your Google vault. Nothing was created or reset.';
    } finally {
      authBusy = false;
    }
  }

  async function migrateGoogleVault() {
    authError = '';
    if (!pendingGoogleMigration?.vault || !/^\d{4}$/.test(pinCode)) {
      authError = 'Enter the old 4-digit PIN once to migrate this vault.';
      return;
    }

    authBusy = true;
    try {
      const oldVault = pendingGoogleMigration.vault;
      const oldKey = await deriveVaultKey(pinCode, base64ToBytes(oldVault.salt));
      const decryptedVault = await decryptVault(oldVault, oldKey);
      const managedKey = await getGoogleVaultKey();
      const salt = crypto.getRandomValues(new Uint8Array(16));
      const migratedVault = await encryptVault(decryptedVault, managedKey, salt, 'google');
      const migration = await vaultApi('migrateGoogle', {
        vault: migratedVault,
        accountCount: decryptedVault.accounts.length,
        expectedRevision: pendingGoogleMigration.revision
      });

      vaultKey = managedKey;
      pinCode = '';
      pendingGoogleMigration = null;
      sessionStorage.removeItem(SESSION_PIN_KEY);
      sessionStorage.removeItem(SESSION_AUTH_KEY);
      await forgetTrustedDevice(accessEmail).catch(() => undefined);
      finishVaultUnlock(
        decryptedVault,
        migratedVault,
        migration.revision,
        'Migration complete. Future Google sign-ins unlock automatically.'
      );
    } catch (error) {
      vaultKey = null;
      if (error.status === 409) {
        pendingGoogleMigration = null;
        authError = 'The vault changed during migration. Reload and try again.';
      } else {
        authError = error.status
          ? error.message
          : 'That old PIN could not decrypt this vault. No cloud data was changed.';
      }
    } finally {
      authBusy = false;
    }
  }

  async function setupVault() {
    if (accessEmail) {
      await setupGoogleVault();
      return;
    }
    authError = '';
    const username = normalizedCloudUsername();
    if (!username) {
      authError = 'Enter a username or sign in with Google first.';
      return;
    }
    if (!/^\d{4}$/.test(pinCode)) {
      authError = 'Enter a 4-digit PIN.';
      return;
    }
    if (pinCode !== confirmPinCode) {
      authError = 'The two PIN codes do not match.';
      return;
    }

    authBusy = true;
    try {
      const salt = crypto.getRandomValues(new Uint8Array(16));
      vaultKey = await deriveVaultKey(pinCode, salt);
      const initialAccounts = getLegacyAccounts(normalizeAccount) ?? [];
      const initialProfile = normalizeProfile({
        displayName: accessProfileName || displayNameFromIdentity(username)
      });
      const encryptedVault = await encryptVault(currentVaultPayload(initialAccounts, initialProfile), vaultKey, salt);
      const authHash = await authHashFor(username, pinCode);
      const registration = await vaultApi('register', {
        username,
        authHash,
        vault: encryptedVault,
        accountCount: initialAccounts.length
      });
      localStorage.setItem(STORAGE_KEY, JSON.stringify(encryptedVault));
      clearPendingCloudSync();
      profile = initialProfile;
      cacheProfile(initialProfile);
      localStorage.removeItem(LEGACY_STORAGE_KEY);
      sessionStorage.setItem(SESSION_PIN_KEY, pinCode);
      sessionStorage.setItem(SESSION_AUTH_KEY, authHash);
      localStorage.setItem(USERNAME_KEY, username);
      cloudUsername = username;
      cloudAuthHash = authHash;
      cloudRevision = registration.revision ?? '';
      loadBillingStatus();
      syncStatus = 'Cloud vault created.';
      accounts = initialAccounts;
      selectedId = accounts[0]?.id ?? null;
      isUnlocked = true;
      vaultMode = 'unlock';
      pinCode = '';
      confirmPinCode = '';
      resumeOnboardingIfNeeded();
    } catch (error) {
      vaultKey = null;
      if (error.status === 409) {
        forceCloudUnlock = true;
        vaultMode = 'unlock';
        authError = 'That username already has an account. Enter the 4-digit PIN you used when you created it.';
      } else if (error.status === 500) {
        authError = 'Cloud storage is temporarily unavailable. Your account was not created. Please try again shortly.';
      } else {
        authError = error.status
          ? error.message
          : 'We could not connect to cloud storage. Your account was not created. Check your connection and try again.';
      }
    } finally {
      authBusy = false;
    }
  }

  async function unlockVault(pinOverride = null) {
    if (accessEmail) {
      await openGoogleVault();
      return;
    }
    authError = '';
    authBusy = true;
    try {
      const pinToUse = typeof pinOverride === 'string' ? pinOverride : pinCode;
      const username = normalizedCloudUsername();
      if (!username) {
        authError = 'Enter your username or sign in with Google first.';
        return;
      }
      const authHash = await authHashFor(username, pinToUse);
      const localStored = readStoredVault();
      const pendingLocalSave = hasPendingCloudSync(username) ? localStored : null;
      let stored = null;
      let decryptedVault = null;
      let loadedFromCloud = false;
      let localNeedsCloudMerge = false;
      let cloudLoginError = null;

      try {
        const cloudVault = await vaultApi('login', { username, authHash });
        cloudRevision = cloudVault.revision ?? '';
        stored = cloudVault.vault;
        const cloudSalt = base64ToBytes(stored.salt);
        vaultKey = await deriveVaultKey(pinToUse, cloudSalt);
        decryptedVault = await decryptVault(stored, vaultKey);
        loadedFromCloud = true;

        const localUpdatedAt = new Date(localStored?.updatedAt ?? 0).getTime();
        const cloudUpdatedAt = new Date(stored.updatedAt ?? 0).getTime();
        localNeedsCloudMerge = Boolean(
          localStored && (pendingLocalSave || (Number.isFinite(localUpdatedAt) && localUpdatedAt > cloudUpdatedAt))
        );

        if (localNeedsCloudMerge) {
          const localKey = await deriveVaultKey(pinToUse, base64ToBytes(localStored.salt));
          const localVault = await decryptVault(localStored, localKey);
          decryptedVault = mergeVaultPayloads(decryptedVault, localVault);
          stored = await encryptVault(decryptedVault, vaultKey, cloudSalt);
        }

        localStorage.setItem(STORAGE_KEY, JSON.stringify(stored));
      } catch (error) {
        cloudLoginError = error;
      }

      if (!decryptedVault) {
        if (!localStored) throw cloudLoginError ?? new Error('No saved vault was found.');
        stored = localStored;
        const localSalt = base64ToBytes(stored.salt);
        try {
          vaultKey = await deriveVaultKey(pinToUse, localSalt);
          decryptedVault = await decryptVault(stored, vaultKey);
        } catch (localError) {
          throw cloudLoginError?.status === 401 ? cloudLoginError : localError;
        }
        cloudRevision = '';
      }

      accounts = decryptedVault.accounts.map(normalizeAccount);
      profile = mergeProfileWithCache(decryptedVault.profile);
      if (profile.avatarUrl || profile.displayName) {
        cacheProfile(profile);
      }
      selectedId = accounts[0]?.id ?? null;
      isUnlocked = true;
      sessionStorage.setItem(SESSION_PIN_KEY, pinToUse);
      sessionStorage.setItem(SESSION_AUTH_KEY, authHash);
      localStorage.setItem(USERNAME_KEY, username);
      cloudUsername = username;
      cloudAuthHash = authHash;
      loadBillingStatus();
      syncStatus = loadedFromCloud
        ? localNeedsCloudMerge
          ? 'Restoring unsynced changes...'
          : 'Up to date with cloud.'
        : cloudLoginError?.status === 401
          ? 'Local copy opened. Cloud sign-in needs attention.'
          : 'Offline copy opened. Changes will sync when you reconnect.';
      forceCloudUnlock = false;
      if (loadedFromCloud && localNeedsCloudMerge) {
        await syncCloudVault(stored, accounts.length);
      }
      pinCode = '';
    } catch (error) {
      authError =
        error.status === 401
          ? 'That PIN does not match this account. Check the username and try your original 4-digit PIN.'
          : error.status
            ? error.message
            : 'Could not open your account library. Check your 4-digit PIN and internet connection, then try again.';
      vaultKey = null;
    } finally {
      authBusy = false;
    }
  }

  function lockVault() {
    sessionStorage.removeItem(SESSION_PIN_KEY);
    sessionStorage.removeItem(SESSION_AUTH_KEY);
    cloudAuthHash = '';
    cloudRevision = '';
    googleVaultKeyPromise = null;
    pendingGoogleMigration = null;
    vaultKey = null;
    accounts = [];
    profile = blankProfile();
    selectedId = null;
    form = blankForm();
    platformQuery = '';
    platformFieldError = '';
    showSelectedPassword = false;
    showFormPassword = false;
    hideCurrentPin();
    activePage = 'vault';
    if (window.location.hash === '#settings') {
      window.history.replaceState(null, '', `${window.location.pathname}${window.location.search}`);
    }
    isUnlocked = false;
  }

  function beginPanelOpen() {
    clearTimeout(panelCloseTimer);
    if (sidePanelActive) return;
    // Two frames so the closed width paints before we open (needed for CSS transition).
    sidePanelActive = false;
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        sidePanelActive = true;
      });
    });
  }

  function beginPanelClose(onClosed) {
    clearTimeout(panelCloseTimer);
    sidePanelActive = false;
    panelCloseTimer = setTimeout(() => {
      onClosed?.();
    }, PANEL_TRANSITION_MS);
  }

  function closeAccountEditor() {
    accountPanelMenuOpen = false;
    if (accountPanelEditing) setAccountPanelEditing(false);
    beginPanelClose(() => {
      showAccountEditor = false;
    });
  }

  function toggleSidebar() {
    sidebarOpen = !sidebarOpen;
    localStorage.setItem(SIDEBAR_KEY, sidebarOpen ? '1' : '0');
  }

  function toggleMobileSidebar() {
    mobileSidebarOpen = !mobileSidebarOpen;
    if (mobileSidebarOpen) {
      sidebarOpen = true;
      if (sidePanelActive) {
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
    activePage = 'vault';
    hideCurrentPin();
    window.history.replaceState(null, '', `${window.location.pathname}${window.location.search}`);
  }

  function openSettings() {
    activePage = 'settings';
    closeMobileSidebar();
    if (sidePanelActive) {
      beginPanelClose(() => {
        showAddPanel = false;
        showAccountEditor = false;
      });
    }
    window.location.hash = 'settings';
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

  function currentSessionPin() {
    return sessionStorage.getItem(SESSION_PIN_KEY) ?? '';
  }

  function exportEncryptedBackup() {
    const stored = readEncryptedBackupText();
    if (!stored) return;

    const blob = new Blob([stored], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = encryptedBackupFilename();
    anchor.click();
    URL.revokeObjectURL(url);
  }

  async function importEncryptedBackup(event) {
    const file = event.currentTarget.files?.[0];
    if (!file) return;

    try {
      const result = parseEncryptedBackupText(await file.text());
      if (!result.ok) {
        authError = result.error;
        return;
      }

      localStorage.setItem(STORAGE_KEY, JSON.stringify(result.vault));
      markPendingCloudSync(result.vault, normalizedCloudUsername());
      lockVault();
      vaultMode = 'unlock';
      authError = 'Backup imported. Enter the PIN used for that backup to unlock it.';
    } catch {
      authError = 'Could not import that backup file.';
    } finally {
      event.currentTarget.value = '';
    }
  }

  function normalizedCloudUsername() {
    return (accessEmail || cloudUsername).trim().toLowerCase();
  }

  function syncAuthLogRocketUser() {
    const username = cloudUsername.trim().toLowerCase();
    if (username.length >= 3) {
      identifyVaultUser(username, {
        name: displayNameFromIdentity(username),
        stage: 'auth'
      });
    }
  }

  async function loadCloudIdentity() {
    identityLoading = true;
    try {
      const response = await fetch('/api/auth/session');
      if (!response.ok) return;
      const identity = await response.json();
      if (identity.authenticated && identity.email) {
        const normalizedEmail = identity.email.trim().toLowerCase();
        const previousIdentity = (localStorage.getItem(USERNAME_KEY) ?? '').trim().toLowerCase();

        if (previousIdentity && previousIdentity !== normalizedEmail) {
          localStorage.removeItem(STORAGE_KEY);
          localStorage.removeItem(PENDING_SYNC_KEY);
          sessionStorage.removeItem(SESSION_PIN_KEY);
          sessionStorage.removeItem(SESSION_AUTH_KEY);
          cloudAuthHash = '';
          cloudRevision = '';
        }

        accessEmail = identity.email;
        accessProfileName = String(identity.name ?? '').trim();
        accessAvatarUrl = String(identity.picture ?? '').trim();
        cloudUsername = identity.email;
        localStorage.setItem(USERNAME_KEY, identity.email);
        identifyVaultUser(identity.email, {
          name: accessProfileName || displayNameFromIdentity(identity.email),
          email: identity.email,
          accountType: 'google',
          stage: 'auth'
        });

        if (typeof identity.hasVault === 'boolean') {
          vaultMode = identity.hasVault ? 'unlock' : 'setup';
          forceCloudUnlock = identity.hasVault;
        }
      }
    } catch {
      // Local development without Pages Functions is allowed.
    } finally {
      identityLoading = false;
    }
  }

  function signInWithGoogle() {
    authError = '';
    googleLoginBusy = true;
    window.location.assign('/api/auth/google/start');
  }

  async function signOutGoogle() {
    const signedOutEmail = accessEmail;
    try {
      await fetch('/api/auth/logout', { method: 'POST' });
    } catch {
      // The local lock still protects the vault if the sign-out request fails.
    }
    accessEmail = '';
    accessProfileName = '';
    accessAvatarUrl = '';
    if (cloudUsername.trim().toLowerCase() === signedOutEmail.trim().toLowerCase()) {
      cloudUsername = '';
      localStorage.removeItem(USERNAME_KEY);
    }
    resetLogRocketSession();
    lockVault();
  }

  async function signOutAccount() {
    if (accessEmail) {
      await signOutGoogle();
      return;
    }
    resetLogRocketSession();
    lockVault();
  }

  function billingCredentials() {
    return {
      username: normalizedCloudUsername(),
      authHash: cloudAuthHash || sessionStorage.getItem(SESSION_AUTH_KEY) || ''
    };
  }

  const billingApi = createBillingClient({ getCredentials: billingCredentials });

  async function loadBillingStatus() {
    billingLoading = true;
    try {
      billing = await billingApi('status');
      if (billingMessage.includes('Payment received') && billing.plan !== 'free') {
        billingMessage = `${PLAN_DETAILS[billing.plan]?.name || 'Paid'} is active.`;
      }
    } catch (error) {
      billingMessage = error.status === 503
        ? 'Billing setup is not finished yet. Your vault remains on the Free plan.'
        : 'Could not refresh your plan. Try again shortly.';
    } finally {
      billingLoading = false;
    }
  }

  function openUpgrade() {
    upgradeOpen = true;
    billingMessage = '';
  }

  function closeUpgrade() {
    if (!billingBusy) upgradeOpen = false;
  }

  async function beginCheckout(plan, interval = billingInterval) {
    billingInterval = interval;
    billingBusy = plan;
    billingMessage = '';
    try {
      const checkout = await billingApi('checkout', {
        plan,
        interval,
        returnTo: onboardingRoute ? 'onboarding' : 'settings'
      });
      window.location.assign(checkout.url);
    } catch (error) {
      billingMessage = error.message;
      billingBusy = '';
    }
  }

  function openOnboarding(step = 0) {
    onboardingStartStep = step;
    onboardingRoute = true;
    window.history.pushState(null, '', `/onboarding?step=${step}`);
  }

  function createVaultFromOnboarding(resumeStep = 5) {
    sessionStorage.setItem(ONBOARDING_RESUME_KEY, String(resumeStep));
    onboardingRoute = false;
    vaultMode = 'setup';
    authError = '';
    window.history.pushState(null, '', '/');
  }

  function finishOnboarding(addFirstAccount = false) {
    localStorage.setItem(ONBOARDING_KEY, 'complete');
    onboardingRoute = false;
    window.history.pushState(null, '', addFirstAccount && isUnlocked ? '/#add-entry' : '/');
    if (addFirstAccount && isUnlocked) {
      activePage = 'vault';
      showAddPanel = true;
      showAccountEditor = false;
      addAccountMode = 'simple';
      collapseFormSections();
      tick().then(() => beginPanelOpen());
    }
  }

  function resumeOnboardingIfNeeded() {
    const resumeStep = Number(sessionStorage.getItem(ONBOARDING_RESUME_KEY));
    if (!resumeStep) return;
    sessionStorage.removeItem(ONBOARDING_RESUME_KEY);
    openOnboarding(resumeStep);
  }

  async function openBillingPortal() {
    billingBusy = 'portal';
    billingMessage = '';
    try {
      const portal = await billingApi('portal');
      window.location.assign(portal.url);
    } catch (error) {
      billingMessage = error.message;
      billingBusy = '';
    }
  }

  function currentVaultPayload(nextAccounts = accounts, nextProfile = profile) {
    return normalizeVaultPayload({
      accounts: nextAccounts,
      profile: nextProfile
    });
  }

  async function writeEncryptedVault(nextAccounts = accounts, saltOverride = null, syncCloud = true, nextProfile = profile) {
    if (!vaultKey) return;
    const existing = localStorage.getItem(STORAGE_KEY);
    const salt = saltOverride ?? base64ToBytes(JSON.parse(existing).salt);
    const encrypted = await encryptVault(
      currentVaultPayload(nextAccounts, nextProfile),
      vaultKey,
      salt,
      accessEmail ? 'google' : 'pin'
    );
    localStorage.setItem(STORAGE_KEY, JSON.stringify(encrypted));
    if (syncCloud) {
      return syncCloudVault(encrypted, nextAccounts.length);
    }
    return true;
  }

  function queueVaultWrite(nextAccounts = accounts, nextProfile = profile) {
    const accountSnapshot = nextAccounts.map(normalizeAccount);
    const profileSnapshot = normalizeProfile(nextProfile);
    vaultWriteQueue = vaultWriteQueue
      .catch(() => {})
      .then(async () => {
        vaultWriteBusy = true;
        try {
          return await writeEncryptedVault(accountSnapshot, null, true, profileSnapshot);
        } finally {
          vaultWriteBusy = false;
        }
      });
    return vaultWriteQueue;
  }

  function flushPendingAccountSave() {
    if (accountSaveTimer) {
      window.clearTimeout(accountSaveTimer);
      accountSaveTimer = null;
    }
    if (!pendingAccountSnapshot) return vaultWriteQueue;
    const snapshot = pendingAccountSnapshot;
    pendingAccountSnapshot = null;
    return queueVaultWrite(snapshot, profile);
  }

  function saveAccountPanelEdits() {
    if (!selectedAccount) return;
    const email = String(selectedAccount.loginEmail ?? '').trim();
    if (!email) {
      editorCredentialError = 'Email is required.';
      return;
    }
    if (!isValidEmail(email)) {
      editorCredentialError = 'Enter a valid email address.';
      return;
    }
    if (!selectedAccount.password) {
      editorCredentialError = 'Password is required.';
      return;
    }
    editorCredentialError = '';
    flushPendingAccountEdits({ saveImmediately: true });
    setAccountPanelEditing(false, { saveChanges: true });
  }

  function cancelAccountPanelEdits() {
    setAccountPanelEditing(false, { saveChanges: false });
  }

  function handleCredentialKeydown(event) {
    if (!accountPanelEditing) return;
    if (event.key === 'Enter' && accountEditDirty) {
      event.preventDefault();
      saveAccountPanelEdits();
    } else if (event.key === 'Escape') {
      event.preventDefault();
      cancelAccountPanelEdits();
    }
  }

  function flushPendingAccountEdits({ saveImmediately = false } = {}) {
    if (accountEditTimer) {
      window.clearTimeout(accountEditTimer);
      accountEditTimer = null;
    }
    if (!pendingAccountEdits.size) return;

    const edits = pendingAccountEdits;
    pendingAccountEdits = new Map();
    const updatedAt = new Date().toISOString();
    const nextAccounts = accounts.map((account) => {
      const patch = edits.get(account.id);
      return patch ? { ...account, ...patch, updatedAt } : account;
    });

    saveAccounts(nextAccounts, { deferred: !saveImmediately });
    markEditorSaveStatus(saveImmediately ? 'saved' : 'saving');
  }

  function markEditorSaveStatus(status) {
    if (editorSaveStatusTimer) {
      window.clearTimeout(editorSaveStatusTimer);
      editorSaveStatusTimer = null;
    }
    editorSaveStatus = status;
    if (status === 'saved') {
      editorSaveStatusTimer = window.setTimeout(() => {
        editorSaveStatus = '';
        editorSaveStatusTimer = null;
      }, 2200);
    }
  }

  function setAccountPanelEditing(editing, { saveChanges = true } = {}) {
    if (!editing) {
      if (accountEditTimer) {
        window.clearTimeout(accountEditTimer);
        accountEditTimer = null;
      }
      if (saveChanges) {
        flushPendingAccountEdits({ saveImmediately: true });
      } else if (accountEditBaseline && selectedId) {
        const restored = normalizeAccount({ ...accountEditBaseline });
        accounts = accounts.map((account) => (account.id === selectedId ? restored : account));
        pendingAccountEdits.delete(selectedId);
      } else if (selectedId) {
        pendingAccountEdits.delete(selectedId);
      }
      accountEditBaseline = null;
      editorCredentialError = '';
      collapseDetailSections();
      showSelectedPassword = false;
      accountPanelEditing = false;
      tick().then(() => {
        document
          .querySelector('.details.library-editor.library-side-panel .panel-scroll')
          ?.scrollTo({ top: 0, behavior: 'smooth' });
      });
      return;
    }

    if (!selectedAccount) return;
    flushPendingAccountEdits({ saveImmediately: true });
    accountEditBaseline = normalizeAccount({ ...selectedAccount });
    editorCredentialError = '';
    accountPanelEditing = true;
    tick().then(() => {
      document
        .querySelector('.details.library-editor.library-side-panel .panel-scroll')
        ?.scrollTo({ top: 0, behavior: 'smooth' });
    });
  }

  function saveAccounts(nextAccounts, { deferred = false } = {}) {
    accounts = nextAccounts.map(normalizeAccount);
    pendingAccountSnapshot = accounts;

    if (!deferred) {
      return flushPendingAccountSave();
    }

    if (accountSaveTimer) window.clearTimeout(accountSaveTimer);
    accountSaveTimer = window.setTimeout(flushPendingAccountSave, ACCOUNT_SAVE_DELAY);
    return Promise.resolve(true);
  }

  async function saveProfile(nextProfile, successMessage = 'Profile saved.') {
    profile = normalizeProfile(nextProfile);
    cacheProfile(profile);
    profileSaving = true;
    profileMessage = 'Saving profile...';

    try {
      const synced = await queueVaultWrite(accounts, profile);
      profileMessage = synced ? successMessage : 'Profile saved here. Cloud sync will retry automatically.';
    } catch {
      profileMessage = 'Could not save profile. Try again.';
    } finally {
      profileSaving = false;
    }
  }

  async function uploadProfilePicture(event) {
    const file = event.currentTarget.files?.[0];
    if (!file) return;

    try {
      profileMessage = 'Preparing image...';
      const dataUrl = await profileImageFileToDataUrl(file);
      await saveProfile({ ...profile, avatarUrl: dataUrl }, 'Profile picture saved.');
    } catch {
      profileMessage = 'Could not upload that image. Try a PNG or JPG.';
    } finally {
      event.currentTarget.value = '';
    }
  }

  function clearProfilePicture() {
    removeCachedProfilePicture(cachedProfileKey());
    saveProfile({ ...profile, avatarUrl: '' }, 'Profile picture removed.');
  }

  async function changePin() {
    pinChangeMessage = '';
    const username = normalizedCloudUsername();

    if (!username) {
      pinChangeMessage = 'Sign in or enter your username before changing the PIN.';
      return;
    }

    if (!/^\d{4}$/.test(currentPinCode) || !/^\d{4}$/.test(newPinCode)) {
      pinChangeMessage = 'Enter your current PIN and a new 4-digit PIN.';
      return;
    }

    if (newPinCode !== confirmNewPinCode) {
      pinChangeMessage = 'The new PIN codes do not match.';
      return;
    }

    if (currentPinCode === newPinCode) {
      pinChangeMessage = 'Choose a different new PIN.';
      return;
    }

    pinChangeBusy = true;
    try {
      const stored = JSON.parse(localStorage.getItem(STORAGE_KEY));
      const oldSalt = base64ToBytes(stored.salt);
      const oldKey = await deriveVaultKey(currentPinCode, oldSalt);
      await decryptVault(stored, oldKey);

      const newSalt = crypto.getRandomValues(new Uint8Array(16));
      const nextVaultKey = await deriveVaultKey(newPinCode, newSalt);
      const encrypted = await encryptVault(currentVaultPayload(), nextVaultKey, newSalt);
      const oldAuthHash = cloudAuthHash || sessionStorage.getItem(SESSION_AUTH_KEY) || (await authHashFor(username, currentPinCode));
      const newAuthHash = await authHashFor(username, newPinCode);

      const pinChange = await vaultApi('changePin', {
        username,
        authHash: oldAuthHash,
        newAuthHash,
        vault: encrypted
      });

      vaultKey = nextVaultKey;
      cloudAuthHash = newAuthHash;
      cloudRevision = pinChange.revision ?? '';
      localStorage.setItem(STORAGE_KEY, JSON.stringify(encrypted));
      clearPendingCloudSync();
      sessionStorage.setItem(SESSION_PIN_KEY, newPinCode);
      sessionStorage.setItem(SESSION_AUTH_KEY, newAuthHash);
      pinChangeMessage = 'PIN changed and vault re-encrypted.';
      syncStatus = 'PIN updated.';
      currentPinCode = '';
      newPinCode = '';
      confirmNewPinCode = '';
    } catch {
      pinChangeMessage = 'Could not change the PIN. Check your current PIN and try again.';
    } finally {
      pinChangeBusy = false;
    }
  }

  async function resolveVaultConflict(localEncryptedVault, latestVault, latestRevision) {
    const username = normalizedCloudUsername();
    const authHash = cloudAuthHash || sessionStorage.getItem(SESSION_AUTH_KEY);
    const pin = currentSessionPin();
    if (
      !username ||
      !latestVault ||
      (accessEmail ? !vaultKey : (!authHash || !pin))
    ) return false;

    try {
      syncStatus = 'Combining changes from another browser...';
      const localKey = accessEmail
        ? vaultKey
        : await deriveVaultKey(pin, base64ToBytes(localEncryptedVault.salt));
      const latestKey = accessEmail
        ? vaultKey
        : await deriveVaultKey(pin, base64ToBytes(latestVault.salt));
      const { mergedPayload, mergedEncrypted } = await mergeConflictingVaults({
        localEncryptedVault,
        latestVault,
        localKey,
        latestKey,
        scheme: accessEmail ? 'google' : 'pin'
      });

      localStorage.setItem(STORAGE_KEY, JSON.stringify(mergedEncrypted));
      markPendingCloudSync(mergedEncrypted, username);
      vaultKey = latestKey;
      cloudRevision = latestRevision ?? '';
      accounts = mergedPayload.accounts.map(normalizeAccount);
      profile = mergeProfileWithCache(mergedPayload.profile);
      selectedId = accounts.some((account) => account.id === selectedId) ? selectedId : accounts[0]?.id ?? null;

      const result = await vaultApi('save', {
        username,
        authHash,
        vault: mergedEncrypted,
        accountCount: accounts.length,
        baseRevision: cloudRevision
      });
      cloudRevision = result.revision ?? cloudRevision;
      clearPendingCloudSync();
      syncStatus = 'Saved and synced across browsers.';
      return true;
    } catch {
      syncStatus = 'Changes are safe on this device. Cloud sync will retry.';
      return false;
    }
  }

  async function syncCloudVault(encryptedVault, accountCount = accounts.length) {
    const username = normalizedCloudUsername();
    const authHash = cloudAuthHash || sessionStorage.getItem(SESSION_AUTH_KEY);
    if (!username || (!accessEmail && !authHash) || !encryptedVault) return false;

    markPendingCloudSync(encryptedVault, username);
    try {
      syncStatus = 'Saving to cloud...';
      if (!cloudRevision) {
        try {
          const existingCloudVault = await vaultApi('login', { username, authHash });
          return resolveVaultConflict(
            encryptedVault,
            existingCloudVault.vault,
            existingCloudVault.revision
          );
        } catch (loginError) {
          if (loginError.status !== 401 && loginError.status !== 404) throw loginError;
        }
      }

      const result = await vaultApi('save', {
        username,
        authHash,
        vault: encryptedVault,
        accountCount,
        baseRevision: cloudRevision
      });
      cloudRevision = result.revision ?? cloudRevision;
      clearPendingCloudSync();
      syncStatus = 'Saved to cloud.';
      return true;
    } catch (error) {
      if (error.status === 409 && error.code === 'vault_conflict' && error.data?.vault) {
        return resolveVaultConflict(encryptedVault, error.data.vault, error.data.revision);
      }

      if (!accessEmail && (error.status === 401 || error.status === 404) && !cloudRevision) {
        try {
          const registration = await vaultApi('register', {
            username,
            authHash,
            vault: encryptedVault,
            accountCount
          });
          cloudRevision = registration.revision ?? '';
          clearPendingCloudSync();
          syncStatus = 'Cloud vault created.';
          return true;
        } catch {
          // Keep the pending marker so this exact encrypted copy can be retried later.
        }
      }
      syncStatus = 'Changes are safe on this device. Cloud sync will retry.';
      return false;
    }
  }

  async function refreshVaultFromCloud() {
    const username = normalizedCloudUsername();
    if (
      !isUnlocked ||
      cloudRefreshBusy ||
      vaultWriteBusy ||
      pendingAccountSnapshot ||
      pendingAccountEdits.size ||
      hasPendingCloudSync(username)
    ) {
      return;
    }

    const authHash = cloudAuthHash || sessionStorage.getItem(SESSION_AUTH_KEY);
    const pin = currentSessionPin();
    if (!username || (accessEmail ? !vaultKey : (!authHash || !pin))) return;

    cloudRefreshBusy = true;
    try {
      const cloudVault = await vaultApi('login', { username, authHash });
      if (cloudVault.revision && cloudVault.revision === cloudRevision) return;

      const refreshedKey = accessEmail
        ? vaultKey
        : await deriveVaultKey(pin, base64ToBytes(cloudVault.vault.salt));
      const refreshedVault = await decryptVault(cloudVault.vault, refreshedKey);
      vaultKey = refreshedKey;
      cloudRevision = cloudVault.revision ?? '';
      accounts = refreshedVault.accounts.map(normalizeAccount);
      profile = mergeProfileWithCache(refreshedVault.profile);
      cacheProfile(profile);
      selectedId = accounts.some((account) => account.id === selectedId) ? selectedId : accounts[0]?.id ?? null;
      localStorage.setItem(STORAGE_KEY, JSON.stringify(cloudVault.vault));
      syncStatus = 'Updated from cloud.';
    } catch (error) {
      if (!error.status) syncStatus = 'Offline. Your saved copy is still available.';
    } finally {
      cloudRefreshBusy = false;
    }
  }

  async function addAccount() {
    if (accountCreateBusy) return;
    if (atAccountLimit) {
      openUpgrade();
      return;
    }
    const gameName = form.gameChoice === 'Other / Custom' ? form.customGameName.trim() : form.gameChoice.trim();
    const service = form.service.trim();
    accountCredentialError = '';
    if (!gameName) {
      platformFieldError = 'Pick a game or platform first.';
      openPlatformPicker();
      await tick();
      addPanelElement?.querySelector('.platform-search-input')?.focus();
      return;
    }
    if (!form.loginEmail.trim()) {
      accountCredentialError = 'Email is required.';
      await tick();
      addPanelElement?.querySelector('.email-field input')?.focus();
      return;
    }
    if (!isValidEmail(form.loginEmail)) {
      accountCredentialError = 'Enter a valid email address.';
      await tick();
      addPanelElement?.querySelector('.email-field input')?.focus();
      return;
    }
    if (!form.password) {
      accountCredentialError = 'Password is required.';
      await tick();
      addPanelElement?.querySelector('.password-field input')?.focus();
      return;
    }

    const newAccount = {
      id: crypto.randomUUID(),
      gameName,
      iconUrl: form.iconUrl.trim() || defaultGameIcon(gameName),
      service,
      username: form.username.trim(),
      loginEmail: form.loginEmail.trim(),
      email: form.loginEmail.trim(),
      password: form.password,
      category: form.category,
      linkedAccounts: form.linkedAccounts,
      links: form.links,
      status: form.status,
      expiresAt: form.expiresAt,
      recovery: form.recovery,
      notes: form.notes,
      favorite: false,
      updatedAt: new Date().toISOString()
    };

    const previousAccounts = accounts;
    accountCreateBusy = true;
    syncStatus = 'Encrypting account...';
    try {
      await saveAccounts([newAccount, ...accounts]);
      selectedId = newAccount.id;
      showAddPanel = false;
      showAccountEditor = true;
      if (window.location.hash === '#add-entry') {
        window.history.replaceState(null, '', `${window.location.pathname}${window.location.search}`);
      }
      form = blankForm();
      platformQuery = '';
      platformFieldError = '';
      accountCredentialError = '';
      showFormPassword = false;
    } catch {
      accounts = previousAccounts;
      pendingAccountSnapshot = null;
      syncStatus = 'Could not encrypt this account. Your form is still open—please try again.';
    } finally {
      accountCreateBusy = false;
    }
  }

  function updateAccount(id, key, value) {
    if (key === 'loginEmail') {
      const trimmed = String(value ?? '').trim();
      value = accountPanelEditing ? trimmed : trimmed && isValidEmail(trimmed) ? trimmed : '';
    }
    editorCredentialError = '';

    const patch = {
      [key]: value,
      ...(key === 'loginEmail' ? { email: value } : {})
    };

    if (accountPanelEditing && selectedId === id) {
      const edits = pendingAccountEdits.get(id) ?? {};
      pendingAccountEdits.set(id, { ...edits, ...patch });
      accounts = accounts.map((account) => (account.id === id ? { ...account, ...patch } : account));
      return;
    }

    const edits = pendingAccountEdits.get(id) ?? {};
    pendingAccountEdits.set(id, { ...edits, ...patch });

    markEditorSaveStatus('saving');
    if (accountEditTimer) window.clearTimeout(accountEditTimer);
    accountEditTimer = window.setTimeout(
      () => flushPendingAccountEdits({ saveImmediately: true }),
      ACCOUNT_EDIT_DELAY
    );
  }

  function animateFavoriteButton(button, toFavorite) {
    if (!button || typeof button.animate !== 'function' || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      return;
    }

    const motionLayer = button.querySelector('.favorite-motion-layer');
    const currentAnimation = favoriteButtonAnimations.get(button);
    currentAnimation?.cancel();

    if (motionLayer) {
      motionLayer.style.transition = 'none';
      const keyframes = toFavorite
        ? [
            { transform: 'scale(1)' },
            { transform: 'scale(1.18)', offset: 0.46 },
            { transform: 'scale(1)' }
          ]
        : [
            { transform: 'scale(1)' },
            { transform: 'scale(0.9)', offset: 0.42 },
            { transform: 'scale(1)' }
          ];
      const bounce = motionLayer.animate(keyframes, {
        duration: toFavorite ? 360 : 220,
        easing: 'cubic-bezier(.34,1.56,.64,1)'
      });
      favoriteButtonAnimations.set(button, bounce);
      const clearBounce = () => {
        motionLayer.style.transition = '';
        if (favoriteButtonAnimations.get(button) === bounce) {
          favoriteButtonAnimations.delete(button);
        }
      };
      bounce.onfinish = clearBounce;
      bounce.oncancel = clearBounce;
    }

    if (!toFavorite) return;

    const glow = button.querySelector('.favorite-glow');
    glow?.animate(
      [
        { transform: 'scale(.6)', opacity: 0 },
        { transform: 'scale(2.2)', opacity: 0.75, offset: 0.35 },
        { transform: 'scale(3.3)', opacity: 0 }
      ],
      { duration: 460, easing: 'ease-out' }
    );

    for (let index = 0; index < 6; index += 1) {
      const angle = index * 60 + (Math.random() * 14 - 7);
      const radians = (angle * Math.PI) / 180;
      const distance = 22 + Math.random() * 8;
      const offsetX = Math.cos(radians) * distance;
      const offsetY = Math.sin(radians) * distance;
      const particle = document.createElement('span');
      particle.className = 'favorite-particle';
      button.appendChild(particle);

      const particleAnimation = particle.animate(
        [
          { transform: 'translate(-50%, -50%) scale(1)', opacity: 1 },
          {
            transform: `translate(calc(-50% + ${offsetX}px), calc(-50% + ${offsetY}px)) scale(0)`,
            opacity: 0
          }
        ],
        { duration: 460 + index * 16, easing: 'cubic-bezier(.2,.7,.2,1)' }
      );
      const removeParticle = () => particle.remove();
      particleAnimation.onfinish = removeParticle;
      particleAnimation.oncancel = removeParticle;
    }
  }

  function toggleFavorite(id, event) {
    event?.stopPropagation();
    const account = accounts.find((item) => item.id === id);
    if (!account) return;
    const toFavorite = !account.favorite;
    const updatedAt = new Date().toISOString();

    // Persist the state first so a browser animation failure can never block
    // favoriting or cloud sync.
    saveAccounts(
      accounts.map((item) => (item.id === id ? { ...item, favorite: toFavorite, updatedAt } : item))
    );

    try {
      animateFavoriteButton(event?.currentTarget, toFavorite);
    } catch {
      // The visual effect is optional; the favorite state is already saved.
    }
  }

  function openAccountEditor(id) {
    if (showAccountEditor && selectedId === id) {
      closeAccountEditor();
      return;
    }
    const account = accounts.find((item) => item.id === id);
    if (account?.loginEmail && !isValidEmail(account.loginEmail)) {
      saveAccounts(
        accounts.map((item) =>
          item.id === id ? { ...item, loginEmail: '', email: '', updatedAt: new Date().toISOString() } : item
        )
      );
    }
    selectedId = id;
    showAccountEditor = true;
    showAddPanel = false;
    mobileSidebarOpen = false;
    accountPanelEditing = false;
    accountEditBaseline = null;
    collapseDetailSections();
    editorCredentialError = '';
    linkedSectionError = '';
    linksSectionError = '';
    pruneIncompleteLinkedAccounts(id);
    pruneIncompleteQuickLinks(id);
    beginPanelOpen();
    tick().then(() => {
      document
        .querySelector('.details.library-editor.library-side-panel .panel-scroll')
        ?.scrollTo({ top: 0, behavior: 'smooth' });
    });
  }

  async function openAddAccountPanel(event) {
    if (atAccountLimit) {
      openUpgrade();
      return;
    }
    if (event?.currentTarget instanceof HTMLElement) addPanelTrigger = event.currentTarget;
    showAddPanel = true;
    showAccountEditor = false;
    mobileSidebarOpen = false;
    gamePickerOpen = false;
    addAccountMode = 'simple';
    collapseFormSections();
    window.location.hash = 'add-entry';
    beginPanelOpen();
    await tick();
    addPanelElement?.querySelector('.platform-search-input')?.focus({ preventScroll: true });
  }

  async function closeAddAccountPanel() {
    beginPanelClose(() => {
      showAddPanel = false;
      closePlatformPicker();
      if (window.location.hash === '#add-entry') {
        window.history.replaceState(null, '', `${window.location.pathname}${window.location.search}`);
      }
      addPanelTrigger?.focus?.();
    });
  }

  function handleAddPanelKeydown(event) {
    if (!showAddPanel) return;

    if (event.key === 'Escape') {
      event.preventDefault();
      if (gamePickerOpen) {
        platformQuery =
          form.gameChoice === 'Other / Custom' ? form.customGameName || '' : form.gameChoice;
        closePlatformPicker();
      } else {
        closeAddAccountPanel();
      }
      return;
    }

    if (event.key !== 'Tab' || !addPanelElement) return;
    const focusable = [...addPanelElement.querySelectorAll(
      'button:not([disabled]), input:not([disabled]), textarea:not([disabled]), select:not([disabled]), [href], [tabindex]:not([tabindex="-1"])'
    )].filter((element) => element.offsetParent !== null);
    if (!focusable.length) return;

    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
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

  function accountCountForCategory(category) {
    return category === 'All' ? accounts.length : accounts.filter((account) => account.category === category).length;
  }

  function accountCountForPlatform(platform) {
    return platform === 'All' ? accounts.length : accounts.filter((account) => account.gameName === platform).length;
  }

  function updateAccountStatus(id, value) {
    const account = accounts.find((item) => item.id === id);
    const patch = {
      status: value,
      expiresAt: value === 'Expired' ? account?.expiresAt || '' : ''
    };

    if (accountPanelEditing && selectedId === id) {
      const edits = pendingAccountEdits.get(id) ?? {};
      pendingAccountEdits.set(id, { ...edits, ...patch });
      accounts = accounts.map((item) => (item.id === id ? { ...item, ...patch } : item));
      return;
    }

    flushPendingAccountEdits();
    saveAccounts(
      accounts.map((account) =>
        account.id === id
          ? {
              ...account,
              status: value,
              expiresAt: value === 'Expired' ? account.expiresAt : '',
              updatedAt: new Date().toISOString()
            }
          : account
      )
    );
  }

  function updateLinkedAccount(accountId, linkedId, key, value) {
    if (key === 'value' && String(value ?? '').trim()) {
      linkedSectionError = '';
    }
    saveAccounts(
      accounts.map((account) =>
        account.id === accountId
          ? {
              ...account,
              linkedAccounts: account.linkedAccounts.map((linked) =>
                linked.id === linkedId ? { ...linked, [key]: value } : linked
              ),
              updatedAt: new Date().toISOString()
            }
          : account
      ),
      { deferred: true }
    );
  }

  function addLinkedAccount(accountId) {
    const account = accounts.find((item) => item.id === accountId);
    if (!account) return;
    if (account.linkedAccounts.some((linked) => !linkedAccountIsComplete(linked))) {
      linkedSectionError = 'Enter an email, username, or ID before adding another linked account.';
      return;
    }
    linkedSectionError = '';
    saveAccounts(
      accounts.map((item) =>
        item.id === accountId
          ? {
              ...item,
              linkedAccounts: [
                ...item.linkedAccounts,
                { id: crypto.randomUUID(), type: 'Discord', label: '', value: '' }
              ],
              updatedAt: new Date().toISOString()
            }
          : item
      )
    );
  }

  function removeLinkedAccount(accountId, linkedId) {
    linkedSectionError = '';
    saveAccounts(
      accounts.map((account) =>
        account.id === accountId
          ? {
              ...account,
              linkedAccounts: account.linkedAccounts.filter((linked) => linked.id !== linkedId),
              updatedAt: new Date().toISOString()
            }
          : account
      )
    );
  }

  function addLinkedToForm() {
    if (!form.newLinkedValue.trim()) {
      accountCredentialError = 'Linked account email, username, or ID is required.';
      return;
    }

    form = {
      ...form,
      linkedAccounts: [
        ...form.linkedAccounts,
        {
          id: crypto.randomUUID(),
          type: form.newLinkedType,
          label: form.newLinkedLabel.trim(),
          value: form.newLinkedValue.trim()
        }
      ],
      newLinkedType: 'Discord',
      newLinkedLabel: '',
      newLinkedValue: ''
    };
    accountCredentialError = '';
  }

  function fallbackCopyText(value) {
    const copyArea = document.createElement('textarea');
    copyArea.value = value;
    copyArea.setAttribute('readonly', '');
    copyArea.style.position = 'fixed';
    copyArea.style.opacity = '0';
    document.body.appendChild(copyArea);
    copyArea.select();
    const copied = document.execCommand('copy');
    copyArea.remove();
    if (!copied) throw new Error('Copy command was not available.');
  }

  async function copyEditorValue(event, fieldName, fallbackValue = '') {
    const field = event.currentTarget.closest('.copy-field-row, .password-row')?.querySelector('input');
    const value = `${field?.value ?? fallbackValue}`;
    if (!value) return;

    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(value);
      } else {
        fallbackCopyText(value);
      }
      copiedEditorField = fieldName;
      if (copyFeedbackTimer) window.clearTimeout(copyFeedbackTimer);
      copyFeedbackTimer = window.setTimeout(() => {
        copiedEditorField = '';
        copyFeedbackTimer = null;
      }, 1600);
    } catch {
      copiedEditorField = '';
    }
  }

  function openPlatformPicker() {
    gamePickerOpen = true;
    platformSuggestIndex = 0;
  }

  function closePlatformPicker() {
    gamePickerOpen = false;
    platformSuggestIndex = 0;
  }

  function platformSuggestionDescription(suggestion) {
    const query = normalizeLogoText(platformQuery);
    const name = normalizeLogoText(suggestion?.name);
    const aliases = suggestion?.aliases ?? [];

    if (query && query !== name && aliases.includes(query)) {
      return `Matched alias “${platformQuery.trim()}”`;
    }

    if (query && query !== name) {
      const score = scoreCustomGameSuggestion(query, suggestion);
      if (score >= 50 && score < 70) return 'Possible spelling correction';
    }

    if (accounts.some((account) => normalizeLogoText(account.gameName) === name)) {
      return 'Already used in your vault';
    }

    if (platformOptions.some((platform) => normalizeLogoText(platform.name) === name)) {
      return 'Popular platform';
    }

    if (suggestion?.logoUrl) return 'Logo added automatically';

    if (automaticLogoRules.some((rule) => normalizeLogoText(rule.label) === name)) {
      return 'Recognized service';
    }

    return 'Suggested game or platform';
  }

  function choosePlatformSuggestion(suggestion) {
    if (!suggestion?.name) return;

    const builtIn = platformOptions.find(
      (platform) =>
        platform.name !== 'Other / Custom' && platform.name.toLowerCase() === suggestion.name.toLowerCase()
    );

    if (builtIn) {
      selectPlatform(builtIn);
      return;
    }

    form = {
      ...form,
      gameChoice: 'Other / Custom',
      customGameName: suggestion.name,
      iconUrl: suggestion.logoUrl || defaultGameIcon(suggestion.name),
      category: 'Gaming'
    };
    platformQuery = suggestion.name;
    platformFieldError = '';
    closePlatformPicker();
  }

  function commitPlatformQuery() {
    const query = platformQuery.trim();
    if (!query) {
      clearPlatformSelection({ keepPickerOpen: false });
      return;
    }

    const builtIn = platformOptions.find(
      (platform) => platform.name !== 'Other / Custom' && platform.name.toLowerCase() === query.toLowerCase()
    );
    if (builtIn) {
      selectPlatform(builtIn);
      return;
    }

    const ranked = matchCustomGameSuggestions(query, customGameCatalog, 1);
    const best = ranked[0];
    if (best && scoreCustomGameSuggestion(query, best) >= 70) {
      choosePlatformSuggestion(best);
      return;
    }

    choosePlatformSuggestion({
      name: formatGameSuggestionName(query),
      logoUrl: defaultGameIcon(query)
    });
  }

  function clearPlatformSelection({ keepPickerOpen = true } = {}) {
    form = {
      ...form,
      gameChoice: '',
      customGameName: '',
      iconUrl: ''
    };
    platformQuery = '';
    platformFieldError = '';
    platformSuggestIndex = 0;
    if (keepPickerOpen) openPlatformPicker();
    else closePlatformPicker();
  }

  function onPlatformQueryInput() {
    platformFieldError = '';
    openPlatformPicker();
  }

  function onPlatformQueryKeydown(event) {
    if (!gamePickerOpen && ['ArrowDown', 'ArrowUp'].includes(event.key)) {
      openPlatformPicker();
    }

    if (event.key === 'ArrowDown' && platformMatches.length) {
      event.preventDefault();
      platformSuggestIndex = (platformSuggestIndex + 1) % platformMatches.length;
      return;
    }

    if (event.key === 'ArrowUp' && platformMatches.length) {
      event.preventDefault();
      platformSuggestIndex = (platformSuggestIndex - 1 + platformMatches.length) % platformMatches.length;
      return;
    }

    if (event.key === 'Enter') {
      event.preventDefault();
      if (gamePickerOpen && platformMatches[platformSuggestIndex]) {
        choosePlatformSuggestion(platformMatches[platformSuggestIndex]);
      } else {
        commitPlatformQuery();
      }
      return;
    }

    if (event.key === 'Escape') {
      event.preventDefault();
      platformQuery =
        form.gameChoice === 'Other / Custom' ? form.customGameName || '' : form.gameChoice;
      closePlatformPicker();
    }
  }

  function onPlatformQueryBlur() {
    if (!platformQuery.trim() && !(form.gameChoice === 'Other / Custom' ? form.customGameName : form.gameChoice)) {
      closePlatformPicker();
      return;
    }
    commitPlatformQuery();
  }

  function selectPlatform(platform) {
    form = {
      ...form,
      gameChoice: platform.name,
      iconUrl: platform.logoUrl,
      category: 'Gaming',
      customGameName: platform.name === 'Other / Custom' ? form.customGameName : ''
    };
    platformQuery = platform.name === 'Other / Custom' ? form.customGameName || '' : platform.name;
    platformFieldError = '';
    closePlatformPicker();
  }

  function editorPlatformOptions(account) {
    const choices = customGameCatalog
      .filter((item) => item.name && item.name !== 'Other / Custom')
      .map((item) => ({
        value: item.name,
        label: item.name,
        iconUrl: item.logoUrl || defaultGameIcon(item.name)
      }));
    const currentName = account?.gameName?.trim();
    if (currentName && !choices.some((item) => item.value.toLowerCase() === currentName.toLowerCase())) {
      choices.unshift({
        value: currentName,
        label: currentName,
        iconUrl: normalizeIconUrl(account?.iconUrl) || defaultGameIcon(currentName)
      });
    }
    return choices;
  }

  function updateEditorPlatform(id, gameName) {
    const option = editorPlatformOptions(accounts.find((account) => account.id === id))
      .find((item) => item.value.toLowerCase() === String(gameName).toLowerCase());
    const patch = {
      gameName,
      iconUrl: option?.iconUrl || defaultGameIcon(gameName)
    };

    if (accountPanelEditing && selectedId === id) {
      const edits = pendingAccountEdits.get(id) ?? {};
      pendingAccountEdits.set(id, { ...edits, ...patch });
      accounts = accounts.map((account) => (account.id === id ? { ...account, ...patch } : account));
      return;
    }

    const edits = pendingAccountEdits.get(id) ?? {};
    pendingAccountEdits.set(id, { ...edits, ...patch });
    markEditorSaveStatus('saving');
    flushPendingAccountEdits({ saveImmediately: true });
  }

  function platformInitial(value) {
    return value?.slice(0, 1) || '?';
  }

  function hideBrokenCardIcon(event) {
    const image = event.currentTarget;
    const shell = image.closest('.library-card-icon, .account-hero-icon, .saved-account-icon');
    image.hidden = true;
    const fallback = shell?.querySelector('.library-card-icon-fallback');
    if (fallback) fallback.hidden = false;
    if (shell) shell.classList.add('brand-icon-broken');
  }

  function hideBrokenPlatformLogo(event) {
    const image = event.currentTarget;
    image.hidden = true;
    const fallback = image.previousElementSibling;
    if (fallback) fallback.hidden = false;
  }

  function updateFormStatus(value) {
    form = {
      ...form,
      status: value,
      expiresAt: value === 'Expired' ? form.expiresAt : ''
    };
  }

  function toggleFormSection(section) {
    formSections = { ...formSections, [section]: !formSections[section] };
  }

  function setAddAccountMode(mode) {
    addAccountMode = mode;
    if (mode === 'simple') collapseFormSections();
  }

  function collapseFormSections() {
    formSections = { linked: false, links: false, recovery: false };
  }

  function formSectionActionLabel(section) {
    if (formSections[section]) return 'Done';
    if (section === 'linked' && form.linkedAccounts?.some(linkedAccountIsComplete)) return 'Show';
    if (section === 'links' && form.links?.some(quickLinkIsComplete)) return 'Show';
    if (section === 'recovery' && form.recovery?.trim()) return 'Show';
    return 'Add';
  }

  function toggleDetailSection(section) {
    detailSections = { ...detailSections, [section]: !detailSections[section] };
  }

  function collapseDetailSections() {
    detailSections = { linked: false, links: false, recovery: false };
  }

  function linkedAccountIsComplete(linked) {
    return Boolean(String(linked?.value ?? '').trim());
  }

  function quickLinkIsComplete(link) {
    return Boolean(String(link?.url ?? '').trim());
  }

  function filledLinkedAccounts(account) {
    return (account?.linkedAccounts ?? []).filter(linkedAccountIsComplete);
  }

  function filledQuickLinks(account) {
    return (account?.links ?? []).filter(quickLinkIsComplete);
  }

  function pruneIncompleteLinkedAccounts(accountId) {
    const account = accounts.find((item) => item.id === accountId);
    if (!account) return;
    const nextLinked = account.linkedAccounts.filter(linkedAccountIsComplete);
    if (nextLinked.length === account.linkedAccounts.length) return;
    saveAccounts(
      accounts.map((item) =>
        item.id === accountId
          ? { ...item, linkedAccounts: nextLinked, updatedAt: new Date().toISOString() }
          : item
      )
    );
  }

  function pruneIncompleteQuickLinks(accountId) {
    const account = accounts.find((item) => item.id === accountId);
    if (!account) return;
    const nextLinks = account.links.filter(quickLinkIsComplete);
    if (nextLinks.length === account.links.length) return;
    saveAccounts(
      accounts.map((item) =>
        item.id === accountId
          ? { ...item, links: nextLinks, updatedAt: new Date().toISOString() }
          : item
      )
    );
  }

  function manageLinkedAccounts(accountId, hasLinkedAccounts) {
    if (detailSections.linked) {
      const account = accounts.find((item) => item.id === accountId);
      const incomplete = (account?.linkedAccounts ?? []).some((linked) => !linkedAccountIsComplete(linked));
      if (incomplete) {
        linkedSectionError = 'Enter an email, username, or ID for each linked account, or remove the empty ones.';
        return;
      }
      linkedSectionError = '';
      detailSections = { ...detailSections, linked: false };
      return;
    }

    linkedSectionError = '';
    detailSections = { ...detailSections, linked: true };
    if (!hasLinkedAccounts) addLinkedAccount(accountId);
  }

  function manageQuickLinks(accountId, hasLinks) {
    if (detailSections.links) {
      const account = accounts.find((item) => item.id === accountId);
      const incomplete = (account?.links ?? []).some((link) => !quickLinkIsComplete(link));
      if (incomplete) {
        linksSectionError = 'Add a website address for each quick link, or remove the empty ones.';
        return;
      }
      linksSectionError = '';
      detailSections = { ...detailSections, links: false };
      return;
    }

    linksSectionError = '';
    detailSections = { ...detailSections, links: true };
    if (!hasLinks) addAccountLink(accountId);
  }

  function applyTheme(nextTheme) {
    document.documentElement.dataset.theme = nextTheme;
  }

  function setTheme(nextTheme) {
    theme = nextTheme;
    localStorage.setItem(THEME_KEY, theme);
    applyTheme(theme);
  }

  function toggleTheme() {
    setTheme(theme === 'dark' ? 'light' : 'dark');
  }

  function openExternalLink(url) {
    const safeUrl = normalizeUrl(url);
    if (!safeUrl) return;
    window.open(safeUrl, '_blank', 'noopener,noreferrer');
  }

  function imageFileToDataUrl(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.addEventListener('load', () => resolve(reader.result));
      reader.addEventListener('error', reject);
      reader.readAsDataURL(file);
    });
  }

  async function profileImageFileToDataUrl(file) {
    if (file.type === 'image/svg+xml') {
      return imageFileToDataUrl(file);
    }

    const originalDataUrl = await imageFileToDataUrl(file);
    const image = await new Promise((resolve, reject) => {
      const img = new Image();
      img.addEventListener('load', () => resolve(img));
      img.addEventListener('error', reject);
      img.src = originalDataUrl;
    });
    const maxSize = 192;
    const scale = Math.min(1, maxSize / Math.max(image.width, image.height));
    const width = Math.max(1, Math.round(image.width * scale));
    const height = Math.max(1, Math.round(image.height * scale));
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const context = canvas.getContext('2d');
    context.drawImage(image, 0, 0, width, height);
    return canvas.toDataURL('image/webp', 0.86);
  }

  function updateAccountLink(accountId, linkId, key, value) {
    if (key === 'url' && String(value ?? '').trim()) {
      linksSectionError = '';
    }
    saveAccounts(
      accounts.map((account) =>
        account.id === accountId
          ? {
              ...account,
              links: account.links.map((link) => (link.id === linkId ? { ...link, [key]: value } : link)),
              updatedAt: new Date().toISOString()
            }
          : account
      ),
      { deferred: true }
    );
  }

  function addAccountLink(accountId, link = null) {
    const account = accounts.find((item) => item.id === accountId);
    if (!account) return;
    if (!link && account.links.some((item) => !quickLinkIsComplete(item))) {
      linksSectionError = 'Add a website address before adding another quick link.';
      return;
    }
    linksSectionError = '';
    saveAccounts(
      accounts.map((item) =>
        item.id === accountId
          ? {
              ...item,
              links: [
                ...item.links,
                link ?? { id: crypto.randomUUID(), label: '', url: '' }
              ],
              updatedAt: new Date().toISOString()
            }
          : item
      )
    );
  }

  function addFortniteTrackerLink(accountId) {
    const account = accounts.find((item) => item.id === accountId);
    if (!account) return;
    if (!isFortniteName(account.gameName)) return;

    addAccountLink(accountId, {
      id: crypto.randomUUID(),
      label: 'Fortnite Tracker',
      url: fortniteTrackerUrl(account.username || account.service)
    });
  }

  function removeAccountLink(accountId, linkId) {
    linksSectionError = '';
    saveAccounts(
      accounts.map((account) =>
        account.id === accountId
          ? {
              ...account,
              links: account.links.filter((link) => link.id !== linkId),
              updatedAt: new Date().toISOString()
            }
          : account
      )
    );
  }

  function addLinkToForm() {
    const selectedFormGameName =
      form.gameChoice === 'Other / Custom' ? form.customGameName : form.gameChoice;
    const isTracker = form.newLinkType === 'Fortnite Tracker' && isFortniteName(selectedFormGameName);
    if (!isTracker && !form.newLinkUrl.trim()) {
      accountCredentialError = 'Quick link website address is required.';
      return;
    }

    form = {
      ...form,
      links: [
        ...form.links,
        {
          id: crypto.randomUUID(),
          label: isTracker ? 'Fortnite Tracker' : form.newLinkLabel.trim() || 'Custom link',
          url: isTracker
            ? fortniteTrackerUrl(form.username || form.service || form.customGameName || form.gameChoice)
            : normalizeUrl(form.newLinkUrl)
        }
      ],
      newLinkType: 'Custom link',
      newLinkLabel: '',
      newLinkUrl: ''
    };
    accountCredentialError = '';
  }

  function removeLinkFromForm(id) {
    form = {
      ...form,
      links: form.links.filter((link) => link.id !== id)
    };
  }

  function removeLinkedFromForm(id) {
    form = {
      ...form,
      linkedAccounts: form.linkedAccounts.filter((linked) => linked.id !== id)
    };
  }

  function deleteAccount(id) {
    const account = accounts.find((item) => item.id === id);
    if (account && !confirm(`Delete "${account.service || account.gameName}" from your vault? This cannot be undone.`)) return;
    const nextAccounts = accounts.filter((account) => account.id !== id);
    saveAccounts(nextAccounts);
    selectedId = nextAccounts[0]?.id ?? null;
    beginPanelClose(() => {
      showAccountEditor = false;
    });
  }

</script>

<svelte:window on:keydown={handleAddPanelKeydown} />

{#if appBooting}
  <AuthScreen appBooting {theme} />
{:else if onboardingRoute}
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
{:else if !isUnlocked}
  <AuthScreen
    {theme}
    bind:vaultMode
    bind:pinCode
    bind:confirmPinCode
    bind:authError
    bind:cloudUsername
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
      vaultMode = 'unlock';
      forceCloudUnlock = true;
      authError = '';
    }}
    onSwitchToSetup={() => {
      vaultMode = 'setup';
      authError = '';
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
        onOpenSettings={() => {
          openSettings();
          closeMobileSidebar();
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
        bind:profile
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
        displayNamePlaceholder={displayNameFromIdentity(accessEmail || cloudUsername)}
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
            bind:showSelectedPassword
            bind:detailSections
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
