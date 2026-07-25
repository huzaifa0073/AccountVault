<script>
  import { onMount, tick } from 'svelte';
  import { fade, scale } from 'svelte/transition';
  import { cubicOut } from 'svelte/easing';
  import AuthWaveBackground from './AuthWaveBackground.svelte';
  import ChoiceSelect from './ChoiceSelect.svelte';
  import Onboarding from './Onboarding.svelte';
  import Paywall from './Paywall.svelte';
  import PinRecovery from './PinRecovery.svelte';
  import SimpleBrandIcon from './SimpleBrandIcon.svelte';
  import { GAME_LOGO_RULES, gameLogoForText } from './lib/gameLogos.js';
  import { identifyVaultUser, resetLogRocketSession } from './lib/logrocket.js';
  import { forgetTrustedDevice } from './lib/trustedDevice.js';
  import {
    IconArrowsSort,
    IconBrandOpenai,
    IconCheck,
    IconChevronDown,
    IconClock,
    IconCopy,
    IconCreditCard,
    IconCrown,
    IconArchive,
    IconCategory,
    IconDeviceGamepad2,
    IconDotsVertical,
    IconDownload,
    IconExternalLink,
    IconEye,
    IconEyeOff,
    IconLayoutSidebar,
    IconLock,
    IconLogout,
    IconMenu2,
    IconSearch,
    IconSettings,
    IconStar,
    IconShieldLock,
    IconSparkles,
    IconSortAscendingLetters,
    IconUpload,
    IconX
  } from '@tabler/icons-svelte';
  import {
    siApple,
    siClaude,
    siDiscord,
    siDropbox,
    siEa,
    siEpicgames,
    siFacebook,
    siGithub,
    siGmail,
    siGogdotcom,
    siGoogle,
    siGoogledrive,
    siIcloud,
    siInstagram,
    siLeagueoflegends,
    siNetflix,
    siNordvpn,
    siPaypal,
    siPinterest,
    siProtonmail,
    siProtonvpn,
    siReddit,
    siRiotgames,
    siRockstargames,
    siSignal,
    siSnapchat,
    siSpotify,
    siSurfshark,
    siTelegram,
    siTiktok,
    siTwitch,
    siUbisoft,
    siX,
    siYoutube
  } from 'simple-icons';

  const STORAGE_KEY = 'account-vault.encrypted.v1';
  const LEGACY_STORAGE_KEY = 'account-vault.entries.v1';
  const SESSION_PIN_KEY = 'account-vault.session-pin.v1';
  const SESSION_AUTH_KEY = 'account-vault.session-auth.v1';
  const USERNAME_KEY = 'account-vault.username.v1';
  const PENDING_SYNC_KEY = 'account-vault.pending-sync.v1';
  const THEME_KEY = 'account-vault.theme.v1';
  const SIDEBAR_KEY = 'account-vault.sidebar.v1';
  const PROFILE_CACHE_KEY = 'account-vault.profile-cache.v1';
  const ONBOARDING_KEY = 'account-vault.onboarding.v1';
  const ONBOARDING_RESUME_KEY = 'account-vault.onboarding-resume.v1';
  const GOOGLE_LOGO_URL = 'https://developers.google.com/static/identity/images/g-logo.png';
  const PLAN_DETAILS = Object.freeze({
    free: { name: 'Free', limit: 5 },
    premium: { name: 'Premium', limit: 100 },
    pro: { name: 'Pro', limit: null }
  });
  const favoriteButtonAnimations = new WeakMap();
  const APEX_LEGENDS_LOGO_URL = '/brands/apex-legends.png';
  const LEGACY_BROKEN_ICON_URLS = new Set([
    'https://upload.wikimedia.org/wikipedia/commons/3/3e/Apex_legends_logo.svg',
    'https://upload.wikimedia.org/wikipedia/commons/3/3e/Apex_Legends_logo.svg',
    '/brands/apex-legends.svg'
  ]);
  const platformOptions = [
    { name: 'Steam', logoUrl: '/brands/steam.png', brandColor: '#1b75bb' },
    { name: 'Epic Games', logoUrl: 'https://upload.wikimedia.org/wikipedia/commons/3/31/Epic_Games_logo.svg', brandColor: '#313131' },
    { name: 'Minecraft', logoUrl: '/brands/minecraft.png', brandColor: '#62b046' },
    { name: 'Roblox', logoUrl: '/brands/roblox.png', brandColor: '#e2231a' },
    { name: 'Fortnite', logoUrl: '/brands/fortnite.png', brandColor: '#2f6fe4' },
    { name: 'Valorant', logoUrl: '/brands/valorant.png', brandColor: '#ff4655' },
    { name: 'Riot Games', logoUrl: 'https://cdn.simpleicons.org/riotgames/d32936', brandColor: '#d32936' },
    { name: 'Battle.net', logoUrl: '/brands/battle-net.png', brandColor: '#148eff' },
    { name: 'Xbox', logoUrl: '/brands/xbox.png', brandColor: '#107c10' },
    { name: 'PlayStation', logoUrl: '/brands/playstation.png', brandColor: '#0070d1' },
    { name: 'Nintendo', logoUrl: '/brands/nintendo.png', brandColor: '#e60012' },
    {
      name: 'Apex Legends',
      logoUrl: APEX_LEGENDS_LOGO_URL,
      brandColor: '#da2925'
    },
    { name: 'Other / Custom', logoUrl: '', brandColor: '#64748b' }
  ];
  const popularGames = platformOptions.map((platform) => platform.name);
  const automaticLogoRules = [
    {
      aliases: ['battlefield 6', 'battlefield 2042', 'battlefield', 'bf6', 'bf 6'],
      kind: 'battlefield',
      label: 'Battlefield'
    },
    { aliases: ['chatgpt', 'chat gpt', 'openai'], kind: 'openai', color: '#10a37f', label: 'OpenAI' },
    { aliases: ['claude ai', 'claude', 'anthropic'], icon: siClaude, label: 'Claude' },
    { aliases: ['twitter', 'twitter x', 'x com', 'x'], icon: siX, color: 'var(--text)', label: 'X' },
    { aliases: ['epic games', 'epicgames'], icon: siEpicgames, color: 'var(--text)', label: 'Epic Games' },
    { aliases: ['riot games', 'riotgames'], icon: siRiotgames, label: 'Riot Games' },
    { aliases: ['league of legends', 'leagueoflegends', 'lol'], icon: siLeagueoflegends, label: 'League of Legends' },
    { aliases: ['rockstar games', 'rockstar'], icon: siRockstargames, label: 'Rockstar Games' },
    { aliases: ['grand theft auto', 'gta', 'gta 5', 'gta v', 'gta online'], icon: siRockstargames, label: 'Grand Theft Auto' },
    { aliases: ['gog com', 'gog'], icon: siGogdotcom, label: 'GOG' },
    { aliases: ['electronic arts', 'ea games', 'ea app', 'ea'], icon: siEa, label: 'EA' },
    { aliases: ['ubisoft connect', 'ubisoft'], icon: siUbisoft, label: 'Ubisoft' },
    { aliases: ['discord'], icon: siDiscord, label: 'Discord' },
    { aliases: ['proton mail', 'protonmail'], icon: siProtonmail, label: 'Proton Mail' },
    { aliases: ['proton vpn', 'protonvpn'], icon: siProtonvpn, label: 'Proton VPN' },
    { aliases: ['nord vpn', 'nordvpn'], icon: siNordvpn, label: 'NordVPN' },
    { aliases: ['surfshark'], icon: siSurfshark, label: 'Surfshark' },
    { aliases: ['google drive', 'googledrive'], icon: siGoogledrive, label: 'Google Drive' },
    { aliases: ['google mail', 'gmail'], icon: siGmail, label: 'Gmail' },
    { aliases: ['google'], icon: siGoogle, label: 'Google' },
    { aliases: ['icloud'], icon: siIcloud, color: 'var(--text)', label: 'iCloud' },
    { aliases: ['apple id', 'apple'], icon: siApple, color: 'var(--text)', label: 'Apple' },
    { aliases: ['instagram'], icon: siInstagram, label: 'Instagram' },
    { aliases: ['facebook'], icon: siFacebook, label: 'Facebook' },
    { aliases: ['youtube'], icon: siYoutube, label: 'YouTube' },
    { aliases: ['twitch'], icon: siTwitch, label: 'Twitch' },
    { aliases: ['reddit'], icon: siReddit, label: 'Reddit' },
    { aliases: ['tiktok', 'tik tok'], icon: siTiktok, label: 'TikTok' },
    { aliases: ['snapchat'], icon: siSnapchat, label: 'Snapchat' },
    { aliases: ['pinterest'], icon: siPinterest, label: 'Pinterest' },
    { aliases: ['telegram'], icon: siTelegram, label: 'Telegram' },
    { aliases: ['signal'], icon: siSignal, label: 'Signal' },
    { aliases: ['github'], icon: siGithub, color: 'var(--text)', label: 'GitHub' },
    { aliases: ['dropbox'], icon: siDropbox, label: 'Dropbox' },
    { aliases: ['spotify'], icon: siSpotify, label: 'Spotify' },
    { aliases: ['netflix'], icon: siNetflix, label: 'Netflix' },
    { aliases: ['paypal'], icon: siPaypal, label: 'PayPal' }
  ];
  const categoryOptions = [
    { value: 'Gaming', label: 'Gaming', description: 'Games and launchers such as Steam, Epic Games, or Fortnite.' },
    { value: 'Email', label: 'Email', description: 'Mail providers such as Gmail, Outlook, or Proton Mail.' },
    { value: 'VPN', label: 'VPN & subscriptions', description: 'VPN services, streaming, memberships, and recurring plans.' },
    { value: 'Social', label: 'Social', description: 'Social networks, messaging apps, and community accounts.' },
    { value: 'Shopping', label: 'Shopping', description: 'Stores, marketplaces, delivery apps, and retail accounts.' },
    { value: 'Work', label: 'Work & productivity', description: 'Work tools, cloud services, and productivity accounts.' },
    { value: 'Other', label: 'Other', description: 'Anything that does not fit the categories above.' }
  ];
  const statusOptions = [
    { value: 'Active', label: 'Active', description: 'This account is ready to use.', tone: 'active' },
    { value: 'Obsolete', label: 'Obsolete', description: 'Keep it for reference, but do not use it.', tone: 'obsolete' },
    { value: 'Expired', label: 'Expired', description: 'This login or subscription is no longer valid.', tone: 'expired' }
  ];
  const linkedAccountTypes = ['Discord', 'Gmail', 'Xbox', 'PlayStation', 'Epic Games', 'Steam', 'Twitch', 'YouTube', 'Facebook', 'Other'];
  const linkedAccountTypeOptions = linkedAccountTypes.map((type) => ({ value: type, label: type }));
  const quickLinkTypeOptions = [
    { value: 'Custom link', label: 'Website link', description: 'Save a tracker, profile, or account page.' },
    { value: 'Fortnite Tracker', label: 'Fortnite Tracker', description: 'Build a tracker link from this Fortnite username.' }
  ];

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
  let heroImportInput;
  let sidebarOpen = true;
  let mobileSidebarOpen = false;
  let sidePanelActive = false;
  let panelCloseTimer;
  const PANEL_TRANSITION_MS = 320;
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
  const ACCOUNT_EDIT_DELAY = 280;
  const ACCOUNT_SAVE_DELAY = 720;
  const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

  function isValidEmail(value) {
    return EMAIL_PATTERN.test(String(value ?? '').trim());
  }

  function googleAuthErrorMessage(code) {
    const messages = {
      google_config: 'Google sign-in is not available yet. You can still use your vault username.',
      google_cancelled: 'Google sign-in was cancelled. Try again or use your vault username.',
      google_request: 'That Google sign-in request expired. Please try again.',
      google_exchange: 'Google could not complete the sign-in. Please try again.',
      google_identity: 'Google did not return a verified email address for this account.'
    };

    return messages[code] ?? 'Google sign-in could not be completed. Please try again.';
  }

  function summarizeCloudBackup(status = '') {
    const value = String(status || '').toLowerCase();
    if (!value || value === 'ready') {
      return {
        tone: 'ready',
        label: 'Up to date',
        detail: 'Your vault backs up to the cloud when you save.'
      };
    }
    if (value.includes('saving') || value.includes('encrypting') || value.includes('combining')) {
      return {
        tone: 'busy',
        label: 'Syncing…',
        detail: 'Saving your latest changes to the cloud.'
      };
    }
    if (value.includes('offline') || value.includes('retry')) {
      return {
        tone: 'offline',
        label: 'Saved on this device',
        detail: 'Cloud backup will catch up when you reconnect.'
      };
    }
    if (value.includes('could not') || value.includes('error')) {
      return {
        tone: 'warning',
        label: 'Needs a retry',
        detail: 'Your entries are still safe here. Try saving again shortly.'
      };
    }
    if (value.includes('up to date') || value.includes('saved') || value.includes('updated') || value.includes('created')) {
      return {
        tone: 'ready',
        label: 'Up to date',
        detail: 'Your vault is backed up and ready on this device.'
      };
    }
    return {
      tone: 'ready',
      label: 'Up to date',
      detail: 'Your vault backs up to the cloud when you save.'
    };
  }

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
  $: selectedCategoryOption =
    categoryOptions.find((category) => category.value === form.category) ?? categoryOptions[0];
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

  function blankForm() {
    return {
      gameChoice: '',
      customGameName: '',
      iconUrl: '',
      service: '',
      username: '',
      loginEmail: '',
      password: '',
      category: 'Gaming',
      linkedAccounts: [],
      links: [],
      status: 'Active',
      expiresAt: '',
      newLinkType: 'Custom link',
      newLinkLabel: '',
      newLinkUrl: '',
      newLinkedType: 'Discord',
      newLinkedLabel: '',
      newLinkedValue: '',
      recovery: '',
      notes: ''
    };
  }

  function blankProfile() {
    return {
      displayName: '',
      avatarUrl: ''
    };
  }

  function normalizeProfile(nextProfile = {}) {
    return {
      displayName: nextProfile.displayName ?? '',
      avatarUrl: nextProfile.avatarUrl ?? ''
    };
  }

  function displayNameFromIdentity(value = normalizedCloudUsername()) {
    const identity = String(value ?? '').trim();
    if (!identity) return 'Vault user';
    const beforeAt = identity.includes('@') ? identity.split('@')[0] : identity;
    return beforeAt
      .replace(/[._-]+/g, ' ')
      .replace(/\s+/g, ' ')
      .trim()
      .replace(/\b\w/g, (letter) => letter.toUpperCase()) || identity;
  }

  function cachedProfileKey() {
    return normalizedCloudUsername() || cloudUsername || 'local';
  }

  function loadCachedProfile() {
    try {
      const cache = JSON.parse(localStorage.getItem(PROFILE_CACHE_KEY) ?? '{}');
      return normalizeProfile(cache[cachedProfileKey()]);
    } catch {
      return blankProfile();
    }
  }

  function saveCachedProfile(nextProfile) {
    try {
      const key = cachedProfileKey();
      const cache = JSON.parse(localStorage.getItem(PROFILE_CACHE_KEY) ?? '{}');
      cache[key] = normalizeProfile(nextProfile);
      localStorage.setItem(PROFILE_CACHE_KEY, JSON.stringify(cache));
    } catch {
      // The encrypted vault is still the source of truth if profile cache is unavailable.
    }
  }

  function removeCachedProfilePicture() {
    const cached = loadCachedProfile();
    saveCachedProfile({ ...cached, avatarUrl: '' });
  }

  function mergeCachedProfile(nextProfile) {
    const normalized = normalizeProfile(nextProfile);
    const cached = loadCachedProfile();
    return normalizeProfile({
      displayName: normalized.displayName || cached.displayName || accessProfileName || displayNameFromIdentity(),
      avatarUrl: normalized.avatarUrl || cached.avatarUrl
    });
  }

  function cleanPin(value) {
    return value.replace(/\D/g, '').slice(0, 4);
  }

  function normalizeAccount(account) {
    const gameName = account.gameName ?? account.service ?? '';
    // Description is optional. Legacy accounts copied the platform name into service — treat that as blank.
    const service =
      account.service && account.service !== gameName ? account.service : '';

    return {
      gameName,
      iconUrl: normalizeIconUrl(account.iconUrl) || defaultGameIcon(gameName),
      service,
      username: account.username ?? '',
      loginEmail: account.loginEmail ?? account.email ?? '',
      email: account.email ?? account.loginEmail ?? '',
      password: account.password ?? '',
      category: account.category === 'Games' ? 'Gaming' : account.category ?? 'Gaming',
      linkedAccounts: Array.isArray(account.linkedAccounts) ? account.linkedAccounts : [],
      links: Array.isArray(account.links) ? account.links : [],
      status: account.status ?? (account.expiresAt && new Date(account.expiresAt) < new Date() ? 'Expired' : 'Active'),
      expiresAt: account.expiresAt ?? '',
      recovery: account.recovery ?? '',
      notes: account.notes ?? '',
      favorite: Boolean(account.favorite),
      updatedAt: account.updatedAt ?? new Date().toISOString(),
      id: account.id ?? crypto.randomUUID()
    };
  }

  function getLegacyAccounts() {
    try {
      const stored = localStorage.getItem(LEGACY_STORAGE_KEY);
      return stored ? JSON.parse(stored).map(normalizeAccount) : null;
    } catch {
      return null;
    }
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
    profile = mergeCachedProfile(decryptedVault.profile);
    if (profile.avatarUrl || profile.displayName) saveCachedProfile(profile);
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
      const initialAccounts = getLegacyAccounts() ?? [];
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
      saveCachedProfile(initialProfile);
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
      const initialAccounts = getLegacyAccounts() ?? [];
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
      saveCachedProfile(initialProfile);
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
      profile = mergeCachedProfile(decryptedVault.profile);
      if (profile.avatarUrl || profile.displayName) {
        saveCachedProfile(profile);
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
    const stored = localStorage.getItem(STORAGE_KEY);
    if (!stored) return;

    const blob = new Blob([stored], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = `account-vault-backup-${new Date().toISOString().slice(0, 10)}.json`;
    anchor.click();
    URL.revokeObjectURL(url);
  }

  async function importEncryptedBackup(event) {
    const file = event.currentTarget.files?.[0];
    if (!file) return;

    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      if (!parsed.ciphertext || !parsed.iv || !parsed.salt) {
        authError = 'That backup file does not look like an Account Vault backup.';
        return;
      }

      localStorage.setItem(STORAGE_KEY, JSON.stringify(parsed));
      markPendingCloudSync(parsed);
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

  async function sha256Hex(value) {
    const bytes = new TextEncoder().encode(value);
    const digest = await crypto.subtle.digest('SHA-256', bytes);
    return [...new Uint8Array(digest)].map((byte) => byte.toString(16).padStart(2, '0')).join('');
  }

  async function authHashFor(username, pin) {
    return sha256Hex(`account-vault-auth:v1:${username}:${pin}`);
  }

  async function vaultApi(action, payload = {}) {
    const response = await fetch('/api/vault', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ action, ...payload })
    });
    const raw = await response.text();
    let data = {};
    if (raw) {
      try {
        data = JSON.parse(raw);
      } catch {
        data = {};
      }
    }
    if (!response.ok) {
      const fallback =
        response.status === 404
          ? 'Cloud API is not available. Restart with npm run dev, or use the deployed site.'
          : 'Cloud sync failed.';
      const error = new Error(data.error || fallback);
      error.status = response.status;
      error.code = data.code;
      error.data = data;
      throw error;
    }
    return data;
  }

  function billingCredentials() {
    return {
      username: normalizedCloudUsername(),
      authHash: cloudAuthHash || sessionStorage.getItem(SESSION_AUTH_KEY) || ''
    };
  }

  async function billingApi(endpoint, payload = {}) {
    const response = await fetch(`/api/billing/${endpoint}`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ ...billingCredentials(), ...payload })
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
      const error = new Error(data.error || 'Billing is temporarily unavailable.');
      error.status = response.status;
      throw error;
    }
    return data;
  }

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

  async function deriveVaultKey(pin, salt) {
    const encoded = new TextEncoder().encode(pin);
    const material = await crypto.subtle.importKey('raw', encoded, 'PBKDF2', false, ['deriveKey']);
    return crypto.subtle.deriveKey(
      { name: 'PBKDF2', salt, iterations: 250000, hash: 'SHA-256' },
      material,
      { name: 'AES-GCM', length: 256 },
      false,
      ['encrypt', 'decrypt']
    );
  }

  function normalizeVaultPayload(value) {
    if (Array.isArray(value)) {
      return {
        accounts: value.map(normalizeAccount),
        profile: blankProfile()
      };
    }

    return {
      accounts: Array.isArray(value?.accounts) ? value.accounts.map(normalizeAccount) : [],
      profile: normalizeProfile(value?.profile)
    };
  }

  function currentVaultPayload(nextAccounts = accounts, nextProfile = profile) {
    return normalizeVaultPayload({
      accounts: nextAccounts,
      profile: nextProfile
    });
  }

  function readStoredVault() {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      return stored ? JSON.parse(stored) : null;
    } catch {
      return null;
    }
  }

  function pendingCloudSync() {
    try {
      return JSON.parse(localStorage.getItem(PENDING_SYNC_KEY) ?? 'null');
    } catch {
      return null;
    }
  }

  function hasPendingCloudSync(username = normalizedCloudUsername()) {
    const pending = pendingCloudSync();
    return Boolean(pending && pending.username === username);
  }

  function markPendingCloudSync(encryptedVault) {
    const username = normalizedCloudUsername();
    if (!username || !encryptedVault) return;
    localStorage.setItem(
      PENDING_SYNC_KEY,
      JSON.stringify({ username, updatedAt: encryptedVault.updatedAt ?? new Date().toISOString() })
    );
  }

  function clearPendingCloudSync() {
    localStorage.removeItem(PENDING_SYNC_KEY);
  }

  function mergeVaultPayloads(cloudVault, localVault) {
    const mergedAccounts = new Map(cloudVault.accounts.map((account) => [account.id, normalizeAccount(account)]));

    for (const account of localVault.accounts) {
      const normalized = normalizeAccount(account);
      const current = mergedAccounts.get(normalized.id);
      if (!current || new Date(normalized.updatedAt).getTime() >= new Date(current.updatedAt).getTime()) {
        mergedAccounts.set(normalized.id, normalized);
      }
    }

    return normalizeVaultPayload({
      accounts: [...mergedAccounts.values()],
      profile: {
        ...normalizeProfile(cloudVault.profile),
        ...normalizeProfile(localVault.profile)
      }
    });
  }

  async function encryptVault(nextVaultData, key, salt, keyMode = accessEmail ? 'google' : 'pin') {
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const encoded = new TextEncoder().encode(JSON.stringify(normalizeVaultPayload(nextVaultData)));
    const ciphertext = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, encoded);
    const encrypted = {
      version: 1,
      keyMode,
      kdf: keyMode === 'google' ? 'SERVER-MANAGED-RANDOM-KEY' : 'PBKDF2-SHA256',
      cipher: 'AES-GCM-256',
      salt: bytesToBase64(salt),
      iv: bytesToBase64(iv),
      ciphertext: bytesToBase64(new Uint8Array(ciphertext)),
      updatedAt: new Date().toISOString()
    };
    if (keyMode === 'pin') encrypted.iterations = 250000;
    return encrypted;
  }

  async function decryptVault(stored, key) {
    const iv = base64ToBytes(stored.iv);
    const ciphertext = base64ToBytes(stored.ciphertext);
    const decrypted = await crypto.subtle.decrypt({ name: 'AES-GCM', iv }, key, ciphertext);
    return normalizeVaultPayload(JSON.parse(new TextDecoder().decode(decrypted)));
  }

  async function writeEncryptedVault(nextAccounts = accounts, saltOverride = null, syncCloud = true, nextProfile = profile) {
    if (!vaultKey) return;
    const existing = localStorage.getItem(STORAGE_KEY);
    const salt = saltOverride ?? base64ToBytes(JSON.parse(existing).salt);
    const encrypted = await encryptVault(currentVaultPayload(nextAccounts, nextProfile), vaultKey, salt);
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

  function accountEditableSnapshot(account) {
    if (!account) return '';
    const normalized = normalizeAccount(account);
    return JSON.stringify({
      gameName: normalized.gameName,
      category: normalized.category,
      status: normalized.status,
      expiresAt: normalized.expiresAt || '',
      service: normalized.service || '',
      username: normalized.username || '',
      loginEmail: normalized.loginEmail || '',
      password: normalized.password || '',
      recovery: normalized.recovery || '',
      notes: normalized.notes || '',
      iconUrl: normalized.iconUrl || ''
    });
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
    saveCachedProfile(profile);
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
    removeCachedProfilePicture();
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
      const localPayload = await decryptVault(localEncryptedVault, localKey);
      const latestPayload = await decryptVault(latestVault, latestKey);
      const mergedPayload = mergeVaultPayloads(latestPayload, localPayload);
      const mergedEncrypted = await encryptVault(
        mergedPayload,
        latestKey,
        base64ToBytes(latestVault.salt)
      );

      localStorage.setItem(STORAGE_KEY, JSON.stringify(mergedEncrypted));
      markPendingCloudSync(mergedEncrypted);
      vaultKey = latestKey;
      cloudRevision = latestRevision ?? '';
      accounts = mergedPayload.accounts.map(normalizeAccount);
      profile = mergeCachedProfile(mergedPayload.profile);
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

    markPendingCloudSync(encryptedVault);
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
    if (
      !isUnlocked ||
      cloudRefreshBusy ||
      vaultWriteBusy ||
      pendingAccountSnapshot ||
      pendingAccountEdits.size ||
      hasPendingCloudSync()
    ) {
      return;
    }

    const username = normalizedCloudUsername();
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
      profile = mergeCachedProfile(refreshedVault.profile);
      saveCachedProfile(profile);
      selectedId = accounts.some((account) => account.id === selectedId) ? selectedId : accounts[0]?.id ?? null;
      localStorage.setItem(STORAGE_KEY, JSON.stringify(cloudVault.vault));
      syncStatus = 'Updated from cloud.';
    } catch (error) {
      if (!error.status) syncStatus = 'Offline. Your saved copy is still available.';
    } finally {
      cloudRefreshBusy = false;
    }
  }

  function bytesToBase64(bytes) {
    return btoa(String.fromCharCode(...bytes));
  }

  function base64ToBytes(base64) {
    return Uint8Array.from(atob(base64), (char) => char.charCodeAt(0));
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

  function normalizeUrl(url) {
    const trimmed = url.trim();
    if (!trimmed) return '';
    return /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
  }

  function displayLinkHost(url) {
    const safeUrl = normalizeUrl(url ?? '');
    if (!safeUrl) return 'Website address not added yet';

    try {
      return new URL(safeUrl).hostname.replace(/^www\./i, '');
    } catch {
      return url;
    }
  }

  function isTrackerNetworkLink(link) {
    const host = displayLinkHost(link?.url ?? '').toLowerCase();
    const label = link?.label?.trim().toLowerCase() ?? '';
    return host === 'fortnitetracker.com' || host.endsWith('.fortnitetracker.com') || host === 'tracker.gg' || host.endsWith('.tracker.gg') || label === 'trn';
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

  function fortniteTrackerUrl(username) {
    const cleanUsername = username?.trim();
    return cleanUsername
      ? `https://fortnitetracker.com/profile/all/${encodeURIComponent(cleanUsername)}`
      : 'https://fortnitetracker.com/';
  }

  function isFortniteName(value) {
    return value?.trim().toLowerCase() === 'fortnite';
  }

  function defaultGameIcon(value) {
    const game = value?.trim().toLowerCase();
    const platformMatch = platformOptions.find((platform) => platform.name.toLowerCase() === game)?.logoUrl;
    if (platformMatch) return platformMatch;

    return gameLogoForText(value)?.logoUrl ?? '';
  }

  function simpleIconDataUrl(icon, preferredColor = '') {
    if (!icon?.path) return '';

    const explicitColor = /^#[0-9a-f]{6}$/i.test(preferredColor) ? preferredColor : '';
    const fill = explicitColor || (icon.hex ? `#${icon.hex}` : '#111827');
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path fill="${fill}" d="${icon.path}"/></svg>`;
    return `data:image/svg+xml,${encodeURIComponent(svg)}`;
  }

  function formatGameSuggestionName(value) {
    const text = String(value ?? '').trim();
    if (!text) return '';

    const knownNames = {
      'league of legends': 'League of Legends',
      'call of duty': 'Call of Duty',
      'world of warcraft': 'World of Warcraft',
      'counter strike 2': 'Counter-Strike 2',
      'counter strike': 'Counter-Strike',
      'old school runescape': 'Old School RuneScape',
      runescape: 'RuneScape',
      'dead by daylight': 'Dead by Daylight',
      'escape from tarkov': 'Escape from Tarkov',
      'assassins creed': "Assassin's Creed",
      'rainbow six siege': 'Rainbow Six Siege',
      'grand theft auto': 'Grand Theft Auto',
      'honkai star rail': 'Honkai: Star Rail',
      'genshin impact': 'Genshin Impact',
      'rocket league': 'Rocket League',
      'apex legends': 'Apex Legends',
      playstation: 'PlayStation',
      'battle net': 'Battle.net',
      'battlenet': 'Battle.net'
    };

    const normalized = normalizeLogoText(text);
    if (knownNames[normalized]) return knownNames[normalized];

    return text
      .split(/\s+/)
      .map((word, index) => {
        const lower = word.toLowerCase();
        if (['of', 'the', 'and', 'a', 'from', 'by'].includes(lower) && index > 0) return lower;
        if (['ii', 'iii', 'iv', 'vi', 'cs2', 'gta', 'ea', 'osrs', 'dbd', 'r6', 'fps'].includes(lower)) {
          return lower.toUpperCase();
        }
        return lower.charAt(0).toUpperCase() + lower.slice(1);
      })
      .join(' ');
  }

  function buildCustomGameCatalog(existingAccounts = []) {
    const entries = new Map();

    const addSuggestion = (name, aliases = [], logoUrl = '') => {
      const displayName = formatGameSuggestionName(name);
      const key = normalizeLogoText(displayName);
      if (!key || key === 'other custom') return;

      const current = entries.get(key) ?? {
        name: displayName,
        aliases: new Set([key]),
        logoUrl: ''
      };

      current.name = displayName;
      if (!current.logoUrl && logoUrl) current.logoUrl = logoUrl;

      for (const alias of [displayName, name, ...aliases]) {
        const normalizedAlias = normalizeLogoText(alias);
        if (normalizedAlias) current.aliases.add(normalizedAlias);
      }

      entries.set(key, current);
    };

    for (const platform of platformOptions) {
      addSuggestion(platform.name, [platform.name], platform.logoUrl);
    }

    for (const rule of automaticLogoRules) {
      addSuggestion(
        rule.label,
        rule.aliases,
        rule.icon ? simpleIconDataUrl(rule.icon, rule.color) : ''
      );
    }

    for (const rule of GAME_LOGO_RULES) {
      addSuggestion(rule.aliases[0] || rule.slug.replace(/-/g, ' '), rule.aliases, rule.logoUrl);
    }

    for (const account of existingAccounts) {
      if (account?.gameName) addSuggestion(account.gameName, [account.gameName], account.iconUrl || '');
    }

    return [...entries.values()]
      .map((entry) => ({
        name: entry.name,
        logoUrl: entry.logoUrl,
        aliases: [...entry.aliases]
      }))
      .sort((left, right) => left.name.localeCompare(right.name));
  }

  function suggestionEditDistance(left, right) {
    const a = String(left ?? '');
    const b = String(right ?? '');
    if (a === b) return 0;
    if (!a.length) return b.length;
    if (!b.length) return a.length;
    if (Math.abs(a.length - b.length) > 4) return 99;

    const rows = Array.from({ length: a.length + 1 }, () => new Array(b.length + 1).fill(0));
    for (let i = 0; i <= a.length; i += 1) rows[i][0] = i;
    for (let j = 0; j <= b.length; j += 1) rows[0][j] = j;

    for (let i = 1; i <= a.length; i += 1) {
      for (let j = 1; j <= b.length; j += 1) {
        const cost = a[i - 1] === b[j - 1] ? 0 : 1;
        rows[i][j] = Math.min(rows[i - 1][j] + 1, rows[i][j - 1] + 1, rows[i - 1][j - 1] + cost);
      }
    }

    return rows[a.length][b.length];
  }

  function scoreCustomGameSuggestion(query, suggestion) {
    const normalizedQuery = normalizeLogoText(query);
    if (!normalizedQuery || normalizedQuery.length < 1) return 0;

    let best = 0;
    for (const alias of suggestion.aliases) {
      if (alias === normalizedQuery) {
        best = Math.max(best, 100);
        continue;
      }
      if (alias.startsWith(normalizedQuery)) {
        best = Math.max(best, 92 - Math.min(alias.length - normalizedQuery.length, 20));
        continue;
      }
      if (alias.includes(normalizedQuery)) {
        best = Math.max(best, 74);
        continue;
      }

      const distance = suggestionEditDistance(normalizedQuery, alias);
      const maxLen = Math.max(normalizedQuery.length, alias.length);
      const allowed = Math.max(1, Math.floor(maxLen * 0.28));
      if (distance <= allowed) {
        best = Math.max(best, 62 - distance * 6);
      }

      const queryTokens = normalizedQuery.split(' ').filter(Boolean);
      const aliasTokens = alias.split(' ').filter(Boolean);
      if (queryTokens.length && queryTokens.every((token) => aliasTokens.some((aliasToken) => {
        if (aliasToken.startsWith(token) || token.startsWith(aliasToken)) return true;
        return suggestionEditDistance(token, aliasToken) <= 1;
      }))) {
        best = Math.max(best, 58);
      }
    }

    return best;
  }

  function matchCustomGameSuggestions(query, catalog = customGameCatalog, limit = 8) {
    const normalizedQuery = normalizeLogoText(query);
    if (!normalizedQuery) {
      return catalog.slice(0, limit);
    }

    return catalog
      .map((suggestion) => ({ suggestion, score: scoreCustomGameSuggestion(normalizedQuery, suggestion) }))
      .filter((entry) => entry.score >= 50)
      .sort((left, right) => right.score - left.score || left.suggestion.name.localeCompare(right.suggestion.name))
      .slice(0, limit)
      .map((entry) => entry.suggestion);
  }

  function matchPlatformSuggestions(query, catalog = customGameCatalog) {
    const normalizedQuery = normalizeLogoText(query);
    if (!normalizedQuery) {
      const popular = platformOptions
        .filter((platform) => platform.name !== 'Other / Custom')
        .map((platform) => ({
          name: platform.name,
          logoUrl: platform.logoUrl,
          aliases: [normalizeLogoText(platform.name)]
        }));
      const extras = catalog.filter(
        (suggestion) => !popular.some((platform) => platform.name.toLowerCase() === suggestion.name.toLowerCase())
      );
      return [...popular, ...extras].slice(0, 12);
    }

    return matchCustomGameSuggestions(query, catalog, 12);
  }

  function openPlatformPicker() {
    gamePickerOpen = true;
    platformSuggestIndex = 0;
  }

  function closePlatformPicker() {
    gamePickerOpen = false;
    platformSuggestIndex = 0;
  }

  function platformBrandColor(name) {
    return platformOptions.find((platform) => platform.name === name)?.brandColor || '#64748b';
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

  function normalizeLogoText(value) {
    return String(value ?? '')
      .toLowerCase()
      .replace(/&/g, ' and ')
      .replace(/[^a-z0-9]+/g, ' ')
      .trim();
  }

  function logoRuleMatches(text, alias) {
    const normalizedAlias = normalizeLogoText(alias);
    return normalizedAlias && ` ${text} `.includes(` ${normalizedAlias} `);
  }

  function automaticLogoForAccount(account) {
    const accountText = normalizeLogoText(`${account?.service ?? ''} ${account?.gameName ?? ''}`);
    const directMatch = automaticLogoRules.find((rule) =>
      rule.aliases.some((alias) => logoRuleMatches(accountText, alias))
    );
    if (directMatch) return directMatch;

    if (account?.category === 'Email') {
      const emailDomain = String(account.loginEmail || account.email || '').split('@')[1] ?? '';
      const emailText = normalizeLogoText(emailDomain);
      return automaticLogoRules.find((rule) =>
        rule.aliases.some((alias) => logoRuleMatches(emailText, alias))
      );
    }

    return null;
  }

  function accountIconFor(account) {
    const explicitIcon = normalizeIconUrl(account?.iconUrl);
    if (explicitIcon) return { type: 'image', src: explicitIcon };

    const gameLogo = gameLogoForText(`${account?.gameName ?? ''} ${account?.service ?? ''}`);
    if (gameLogo?.logoUrl) {
      return { type: 'image', src: gameLogo.logoUrl, label: gameLogo.slug };
    }

    const automaticLogo = automaticLogoForAccount(account);
    if (automaticLogo?.kind === 'openai') {
      return { type: 'openai', color: automaticLogo.color, label: automaticLogo.label };
    }
    if (automaticLogo?.kind === 'battlefield') {
      return { type: 'battlefield', label: automaticLogo.label };
    }
    if (automaticLogo?.icon) {
      return {
        type: 'brand',
        icon: automaticLogo.icon,
        color: automaticLogo.color,
        label: automaticLogo.label
      };
    }

    const platformIcon = defaultGameIcon(account?.gameName);
    if (platformIcon) return { type: 'image', src: platformIcon };

    return {
      type: 'letter',
      text: (account?.gameName || account?.service || 'A').trim().slice(0, 1).toUpperCase()
    };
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

  function normalizeIconUrl(value) {
    const iconUrl = String(value ?? '').trim();
    if (!iconUrl) return '';
    if (LEGACY_BROKEN_ICON_URLS.has(iconUrl)) return APEX_LEGENDS_LOGO_URL;
    return iconUrl;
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

  function effectiveStatus(account) {
    if (account.status === 'Expired' || account.status === 'Obsolete') return account.status;
    if (account.expiresAt && new Date(`${account.expiresAt}T23:59:59`) < new Date()) return 'Expired';
    return 'Active';
  }

  function formatDate(value) {
    return new Intl.DateTimeFormat('en', {
      month: 'short',
      day: 'numeric',
      year: 'numeric'
    }).format(new Date(value));
  }
</script>

<svelte:window on:keydown={handleAddPanelKeydown} />

{#if appBooting}
  <main class="app-boot" aria-busy="true" aria-label="Restoring your account vault">
    <span class="app-boot-mark" aria-hidden="true"><IconLock size={21} stroke={2.2} /></span>
  </main>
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
  <main class="auth-shell">
    <AuthWaveBackground {theme} />

    <section class="auth-card">
      <header class="auth-header">
        <div class="auth-brand">
          <span class="auth-brand-mark" aria-hidden="true"><IconLock size={21} stroke={2} /></span>
          <span class="auth-brand-copy">
            <strong>Account Vault</strong>
            <small>Private account library</small>
          </span>
        </div>

        <button
          class="theme-toggle auth-theme-toggle"
          type="button"
          aria-pressed={theme === 'dark'}
          aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
          on:click={toggleTheme}
        >
          <span class="theme-state theme-state-light" aria-hidden="true">Light</span>
          <span class="theme-state theme-state-dark" aria-hidden="true">Dark</span>
          <span class="theme-orb" aria-hidden="true">
            <span class="theme-orb-halo"></span>
            <span class="theme-icon theme-icon-sun"></span>
            <span class="theme-icon theme-icon-moon"></span>
          </span>
        </button>
      </header>

      <div class="auth-title-block">
        <p class="eyebrow">{vaultMode === 'migrate' ? 'One-time migration' : vaultMode === 'setup' ? 'Create your vault' : 'Secure sign in'}</p>
        <h1>{vaultMode === 'migrate' ? 'Move your Google vault' : vaultMode === 'setup' ? 'Start your account library' : 'Welcome back'}</h1>
        <p class="hero-copy">
          {vaultMode === 'migrate'
            ? 'Enter your old PIN once. Your vault will be decrypted locally and re-encrypted with your Google-managed key.'
            : accessEmail
              ? 'Google sign-in opens your vault without a PIN.'
              : vaultMode === 'setup'
                ? 'Choose a username, then protect your vault with a 4-digit PIN.'
                : 'Enter your username and PIN to unlock your private data.'}
        </p>
      </div>

      {#if accessEmail}
        <div class="connected-account">
          <span class="google-mark"><img src={GOOGLE_LOGO_URL} alt="" /></span>
          <span class="connected-account-copy">
            <small>Signed in with Google</small>
            <strong>{accessEmail}</strong>
          </span>
          <button class="auth-text-action" type="button" on:click={signOutGoogle}>Change</button>
        </div>
      {:else if identityLoading}
        <button class="google-login" type="button" disabled>
          <span class="google-mark"><img src={GOOGLE_LOGO_URL} alt="" /></span>
          <span class="google-login-copy">Checking Google sign-in</span>
        </button>
      {:else}
        <button class="google-login" type="button" disabled={googleLoginBusy} on:click={signInWithGoogle}>
          <span class="google-mark"><img src={GOOGLE_LOGO_URL} alt="" /></span>
          <span class="google-login-copy">{googleLoginBusy ? 'Opening Google...' : 'Sign in with Google'}</span>
        </button>

        <div class="divider"><span>or use your vault username</span></div>

        <label class="auth-field">
          Username
          <input
            bind:value={cloudUsername}
            autocapitalize="none"
            autocomplete="username"
            placeholder="your-name"
            on:blur={syncAuthLogRocketUser}
          />
        </label>
      {/if}

      <div class="auth-security-note">
        <span aria-hidden="true"><IconShieldLock size={19} stroke={1.9} /></span>
        <p>{accessEmail
          ? 'Convenience mode: Account Vault manages your encryption key, so Google vaults are not zero-knowledge.'
          : 'Your username finds your vault. Your PIN encrypts it and never leaves this browser.'}</p>
      </div>

      {#if vaultMode === 'setup'}
        {#if hasLegacyData}
          <div class="auth-notice onboarding-notice">
            <strong>Your saved entries are ready to move</strong>
            <span>They will be added after you create this vault.</span>
          </div>
        {/if}

        {#if !accessEmail}
          <div class="auth-pin-grid">
            <label class="auth-field">
              4-digit PIN
              <input
                value={pinCode}
                inputmode="numeric"
                maxlength="4"
                type="password"
                autocomplete="new-password"
                placeholder="1234"
                on:input={(event) => (pinCode = cleanPin(event.currentTarget.value))}
              />
            </label>

            <label class="auth-field">
              Confirm PIN
              <input
                value={confirmPinCode}
                inputmode="numeric"
                maxlength="4"
                type="password"
                autocomplete="new-password"
                placeholder="Type it again"
                on:input={(event) => (confirmPinCode = cleanPin(event.currentTarget.value))}
              />
            </label>
          </div>
        {/if}

        <button class="primary" type="button" disabled={authBusy} on:click={setupVault}>
          {authBusy ? 'Creating your account...' : accessEmail ? 'Create my Google vault' : 'Create my account library'}
        </button>

        <button class="auth-tour-link" type="button" on:click={() => openOnboarding(0)}>
          New to Account Vault? Take the quick tour
        </button>

        {#if !accessEmail}
          <button
            class="ghost auth-switch"
            type="button"
            on:click={() => {
              vaultMode = 'unlock';
              forceCloudUnlock = true;
              authError = '';
            }}
          >
            I already have an account
          </button>
        {/if}
      {:else if accessEmail && vaultMode === 'migrate'}
        <label class="auth-field">
          Old 4-digit PIN
          <input
            value={pinCode}
            inputmode="numeric"
            maxlength="4"
            type="password"
            autocomplete="current-password"
            placeholder="Used by the existing vault"
            on:input={(event) => (pinCode = cleanPin(event.currentTarget.value))}
            on:keydown={(event) => event.key === 'Enter' && migrateGoogleVault()}
          />
        </label>

        <button class="primary" type="button" disabled={authBusy} on:click={migrateGoogleVault}>
          {authBusy ? 'Migrating safely...' : 'Unlock once and migrate'}
        </button>

        <PinRecovery
          email={accessEmail}
          {vaultApi}
          {getGoogleVaultKey}
          {encryptVault}
        />
      {:else if accessEmail}
        <button class="primary" type="button" disabled={authBusy} on:click={openGoogleVault}>
          {authBusy ? 'Opening your Google vault...' : 'Open my Google vault'}
        </button>
      {:else}
        <label class="auth-field">
          4-digit PIN
          <input
            value={pinCode}
            inputmode="numeric"
            maxlength="4"
            type="password"
            autocomplete="current-password"
            placeholder="Unlock your vault"
            on:input={(event) => (pinCode = cleanPin(event.currentTarget.value))}
            on:keydown={(event) => event.key === 'Enter' && unlockVault()}
          />
        </label>

        <button class="primary" type="button" disabled={authBusy} on:click={() => unlockVault()}>
          {authBusy ? 'Opening...' : 'Open my account library'}
        </button>

        <button
          class="ghost auth-switch"
          type="button"
          on:click={() => {
            vaultMode = 'setup';
            authError = '';
          }}
        >
          Create a new account
        </button>
      {/if}

      {#if authError}
        <p class="auth-error" role="alert">{authError}</p>
      {/if}
    </section>
  </main>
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
              on:click={() => {
                openVault();
                showAllAccounts();
                closeMobileSidebar();
              }}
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
            on:click={toggleSidebar}
          >
            <IconLayoutSidebar size={18} stroke={1.8} />
          </button>
          <button
            class="sidebar-close"
            type="button"
            aria-label="Close navigation"
            title="Close navigation"
            on:click={closeMobileSidebar}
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
            on:click={() => {
              openVault();
              showAllAccounts();
              closeMobileSidebar();
            }}
          >
            <span class="vault-nav-icon" aria-hidden="true"><IconArchive size={18} stroke={1.8} /></span>
            <span class="vault-nav-label">All accounts</span>
            <strong>{accounts.length}</strong>
          </button>
          <button
            class:active={activePage === 'vault' && activeLibraryView === 'favorites'}
            class="vault-nav-button"
            type="button"
            title="Favorites"
            on:click={() => {
              openVault();
              showFavoriteAccounts();
              closeMobileSidebar();
            }}
          >
            <span class="vault-nav-icon" aria-hidden="true"><IconStar size={18} stroke={1.8} /></span>
            <span class="vault-nav-label">Favorites</span>
            <strong>{favoriteCount}</strong>
          </button>
          <button
            class:active={activePage === 'settings'}
            class="vault-nav-button"
            type="button"
            title="Settings"
            on:click={() => {
              openSettings();
              closeMobileSidebar();
            }}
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
              on:click={() => {
                openVault();
                activeLibraryView = 'all';
                activeCategory = category;
                activePlatform = 'All';
                closeMobileSidebar();
              }}
            >
              <span class="vault-nav-label">{category}</span>
              <strong>{accountCountForCategory(category)}</strong>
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
              on:click={() => {
                openVault();
                activeLibraryView = 'all';
                activePlatform = platform;
                activeCategory = 'All';
                closeMobileSidebar();
              }}
            >
              <span class="vault-nav-label">{platform}</span>
              <strong>{accountCountForPlatform(platform)}</strong>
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
              on:click={toggleTheme}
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
              aria-label={`${accounts.length} ${accounts.length === 1 ? 'saved account' : 'saved accounts'}`}
              title={`${accounts.length} saved accounts`}
            >
              <strong>{accounts.length}</strong>
              {#if sidebarOpen}
                <span>{accounts.length === 1 ? 'Saved account' : 'Saved accounts'}</span>
              {/if}
            </div>
          </div>

          <div class="vault-sidebar-actions" class:has-sign-out={Boolean(accessEmail)} aria-label="Vault actions">
            <button class="vault-action" type="button" aria-label="Download encrypted backup" title="Export backup" on:click={exportEncryptedBackup}>
              <span class="vault-action-icon"><IconDownload size={18} stroke={1.8} /></span>
              {#if sidebarOpen}<span class="vault-action-copy"><strong>Export</strong></span>{/if}
            </button>
            <button class="vault-action" type="button" aria-label="Restore encrypted backup" title="Import backup" on:click={() => heroImportInput?.click()}>
              <span class="vault-action-icon"><IconUpload size={18} stroke={1.8} /></span>
              {#if sidebarOpen}<span class="vault-action-copy"><strong>Import</strong></span>{/if}
            </button>
            <input
              class="vault-action-file"
              bind:this={heroImportInput}
              type="file"
              accept="application/json,.json"
              aria-label="Choose an encrypted backup to restore"
              on:change={importEncryptedBackup}
            />
            <button class="vault-action settings-shortcut" type="button" aria-label="Open account settings" title="Settings" on:click={openSettings}>
              <span class="vault-action-icon"><IconSettings size={18} stroke={1.8} /></span>
              {#if sidebarOpen}<span class="vault-action-copy"><strong>Settings</strong></span>{/if}
            </button>
            <button class="vault-action hero-lock-action" type="button" title="Lock vault" on:click={lockVault}>
              <span class="vault-action-icon"><IconLock size={18} stroke={1.8} /></span>
              {#if sidebarOpen}<span class="vault-action-copy"><strong>Lock</strong></span>{/if}
            </button>
            {#if accessEmail}
              <button class="vault-action sign-out-action" type="button" title="Sign out of Google" on:click={signOutGoogle}>
                <span class="vault-action-icon"><IconLogout size={18} stroke={1.8} /></span>
                {#if sidebarOpen}<span class="vault-action-copy"><strong>Sign out</strong></span>{/if}
              </button>
            {/if}
          </div>
        </section>

        {#if billing.plan === 'free'}
          <div class="vault-sidebar-upgrade">
            {#if sidebarOpen}
              <div class="vault-sidebar-upgrade-copy">
                <span>{currentPlan.name} plan</span>
                <strong>{accountAllowanceLabel}</strong>
                {#if Number.isFinite(accountLimit)}
                  <div
                    class="billing-usage-track vault-upgrade-track"
                    role="progressbar"
                    aria-label="Account capacity used"
                    aria-valuemin="0"
                    aria-valuemax={accountLimit}
                    aria-valuenow={Math.min(accounts.length, accountLimit)}
                  >
                    <span style={`--usage: ${Math.min(100, (accounts.length / accountLimit) * 100)}%`}></span>
                  </div>
                {/if}
              </div>
              <button class="primary small vault-upgrade-button" type="button" on:click={openUpgrade}>Upgrade</button>
            {:else}
              <button class="vault-upgrade-icon" type="button" aria-label="Upgrade plan" title="Upgrade plan" on:click={openUpgrade}>
                <IconCrown size={18} stroke={1.8} />
              </button>
            {/if}
          </div>
        {/if}

        <footer class="vault-sidebar-profile">
          <button class="vault-profile-button" type="button" title="Account settings" on:click={openSettings}>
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
    {/if}

    <div class="shell-content">
    {#if activePage === 'settings'}
      <section class="account-settings-page embedded-settings-page" aria-labelledby="settings-title">
        <header class="settings-page-header embedded-settings-header">
          <div>
            <h2 id="settings-title">Account settings</h2>
            <p>Manage your profile, PIN, appearance, backups, and active session.</p>
          </div>
          <div class="settings-header-actions">
            <span class="settings-security-badge">Vault unlocked</span>
            <button class="danger settings-logout-button" type="button" on:click={signOutAccount}>
              <IconLogout size={18} stroke={1.8} aria-hidden="true" />
              Log out
            </button>
          </div>
        </header>

        <div class="settings-layout">
          <aside class="settings-profile-summary">
            <div class="settings-profile-header">
              <div class="settings-avatar" aria-hidden="true">
                {#if currentProfileAvatar}
                  <img src={currentProfileAvatar} alt="" referrerpolicy="no-referrer" />
                {:else}
                  {currentProfileInitial}
                {/if}
              </div>
              <div class="settings-profile-copy">
                <span class="settings-profile-label">Vault profile</span>
                <h3>{currentProfileName}</h3>
              </div>
            </div>

            <dl class="settings-summary-list">
              <div class="settings-identity-summary">
                <dt>Sign-in method</dt>
                <dd>{accessEmail ? 'Google account' : 'Username + PIN'}</dd>
                <span>{accessEmail ? 'Connected to Google' : 'Private vault access'}</span>
              </div>
              <div class="settings-account-count">
                <dt>Saved accounts</dt>
                <dd>{accounts.length}</dd>
              </div>
              <div class="settings-plan-summary">
                <dt>Current plan</dt>
                <dd>{currentPlan.name}</dd>
                <span>{accountAllowanceLabel} accounts</span>
              </div>
              <div class={`settings-cloud-summary tone-${cloudBackupSummary.tone}`} title={syncStatus || undefined}>
                <dt>Cloud backup</dt>
                <dd>{cloudBackupSummary.label}</dd>
                <span>{cloudBackupSummary.detail}</span>
              </div>
            </dl>
          </aside>

          <div class="settings-content">
            <section class="settings-section" aria-labelledby="profile-settings-title">
              <div class="settings-section-heading">
                <div>
                  <h3 id="profile-settings-title">Profile</h3>
                  <p>Choose the name and picture shown inside your vault.</p>
                </div>
              </div>

              <div class="settings-form-grid">
                <label class="settings-display-name">
                  Display name
                  <input
                    value={profile.displayName}
                    placeholder={displayNameFromIdentity(accessEmail || cloudUsername)}
                    on:input={(event) => (profile = { ...profile, displayName: event.currentTarget.value })}
                  />
                </label>

                <div class="settings-picture-actions">
                  <label class="upload-button settings-upload-button">
                    Upload picture
                    <input
                      type="file"
                      accept="image/png,image/jpeg,image/webp,image/gif,image/svg+xml"
                      on:change={uploadProfilePicture}
                    />
                  </label>
                  <button class="ghost small" type="button" on:click={() => (showProfileLink = !showProfileLink)}>
                    {showProfileLink ? 'Hide image link' : 'Use image link'}
                  </button>
                </div>

                {#if showProfileLink}
                  <label class="settings-full-row">
                    Profile picture link
                    <input
                      value={profile.avatarUrl}
                      placeholder="https://example.com/profile.png"
                      on:input={(event) => (profile = { ...profile, avatarUrl: event.currentTarget.value })}
                    />
                  </label>
                {/if}
              </div>

              <div class="settings-action-row">
                {#if profile.avatarUrl}
                  <button class="ghost small" type="button" on:click={clearProfilePicture}>Clear picture</button>
                {/if}
                <button class="primary small" type="button" disabled={profileSaving} on:click={() => saveProfile(profile)}>
                  {profileSaving ? 'Saving...' : 'Save profile'}
                </button>
              </div>
              {#if profileMessage}
                <p class="settings-message" aria-live="polite">{profileMessage}</p>
              {/if}
            </section>

            <section class="settings-section billing-settings-section" aria-labelledby="billing-settings-title">
              <div class="settings-section-heading billing-heading">
                <div>
                  <h3 id="billing-settings-title">Plan and billing</h3>
                  <p>Choose the account capacity and tools that fit your vault.</p>
                </div>
                <span class:paid={billing.plan !== 'free'} class="plan-status-badge">
                  {billingLoading ? 'Checking plan' : `${currentPlan.name} plan`}
                </span>
              </div>

              <div class="billing-overview">
                <div class="billing-usage-copy">
                  <span>Account capacity</span>
                  <strong>{accountAllowanceLabel}</strong>
                </div>
                {#if Number.isFinite(accountLimit)}
                  <div
                    class="billing-usage-track"
                    role="progressbar"
                    aria-label="Account capacity used"
                    aria-valuemin="0"
                    aria-valuemax={accountLimit}
                    aria-valuenow={Math.min(accounts.length, accountLimit)}
                  >
                    <span style={`--usage: ${Math.min(100, (accounts.length / accountLimit) * 100)}%`}></span>
                  </div>
                {:else}
                  <p class="billing-unlimited-note">Your Pro vault has no account limit.</p>
                {/if}
                {#if billing.cancelAtPeriodEnd && billing.currentPeriodEnd}
                  <p class="billing-renewal-note">Your paid plan ends {formatDate(new Date(billing.currentPeriodEnd * 1000).toISOString())}.</p>
                {/if}
              </div>

              <div class="settings-action-row billing-actions">
                {#if billing.hasBillingAccount}
                  <button class="ghost" type="button" disabled={Boolean(billingBusy)} on:click={openBillingPortal}>
                    <IconCreditCard size={18} stroke={1.8} aria-hidden="true" />
                    {billingBusy === 'portal' ? 'Opening billing...' : 'Manage billing'}
                  </button>
                {/if}
                <button class="primary small" type="button" on:click={openUpgrade}>
                  <IconCrown size={18} stroke={1.8} aria-hidden="true" />
                  {billing.plan === 'free' ? 'View upgrade options' : 'Compare plans'}
                </button>
              </div>
              {#if billingMessage}
                <p class="settings-message" aria-live="polite">{billingMessage}</p>
              {/if}
            </section>

            <section class="settings-section" aria-labelledby="security-settings-title">
              <div class="settings-section-heading">
                <div>
                  <h3 id="security-settings-title">{accessEmail ? 'Google vault security' : 'Security and PIN'}</h3>
                  <p>{accessEmail
                    ? 'Google sign-in authorizes access to the service-managed encryption key.'
                    : 'Your PIN unlocks and decrypts this vault in the current browser session.'}</p>
                </div>
              </div>

              {#if accessEmail}
                <div class="auth-security-note">
                  <span aria-hidden="true"><IconShieldLock size={19} stroke={1.9} /></span>
                  <p>This convenience mode is not zero-knowledge: Account Vault stores the random key needed to decrypt your vault and releases it only to your authenticated Google session.</p>
                </div>
              {:else}
                <div class="current-pin-panel">
                  <div>
                    <span>Current PIN</span>
                    <output aria-live="polite">{showCurrentPin ? currentSessionPin() : '••••'}</output>
                    <small>{showCurrentPin ? 'Automatically hides after 10 seconds.' : 'Hidden for your privacy.'}</small>
                  </div>
                  <button class="ghost small" type="button" on:click={showCurrentPin ? hideCurrentPin : revealCurrentPin}>
                    {showCurrentPin ? 'Hide PIN' : 'Show PIN'}
                  </button>
                </div>

                <div class="pin-change-grid">
                  <label>
                    Current PIN
                    <input
                      value={currentPinCode}
                      inputmode="numeric"
                      maxlength="4"
                      type="password"
                      autocomplete="current-password"
                      placeholder="0000"
                      on:input={(event) => (currentPinCode = cleanPin(event.currentTarget.value))}
                    />
                  </label>
                  <label>
                    New PIN
                    <input
                      value={newPinCode}
                      inputmode="numeric"
                      maxlength="4"
                      type="password"
                      autocomplete="new-password"
                      placeholder="0000"
                      on:input={(event) => (newPinCode = cleanPin(event.currentTarget.value))}
                    />
                  </label>
                  <label>
                    Confirm new PIN
                    <input
                      value={confirmNewPinCode}
                      inputmode="numeric"
                      maxlength="4"
                      type="password"
                      autocomplete="new-password"
                      placeholder="0000"
                      on:input={(event) => (confirmNewPinCode = cleanPin(event.currentTarget.value))}
                    />
                  </label>
                </div>

                <div class="settings-action-row">
                  <button class="primary small" type="button" disabled={pinChangeBusy} on:click={changePin}>
                    {pinChangeBusy ? 'Changing...' : 'Change PIN'}
                  </button>
                </div>
                {#if pinChangeMessage}
                  <p class="settings-message" aria-live="polite">{pinChangeMessage}</p>
                {/if}
              {/if}
            </section>

            <section class="settings-section" aria-labelledby="appearance-settings-title">
              <div class="settings-section-heading">
                <div>
                  <h3 id="appearance-settings-title">Appearance</h3>
                  <p>Select the theme used across your account vault.</p>
                </div>
              </div>
              <div class="theme-choice" role="group" aria-label="Vault theme">
                <button class:active={theme === 'light'} type="button" aria-pressed={theme === 'light'} on:click={() => setTheme('light')}>
                  <strong>Light</strong>
                  <span>Bright and clear</span>
                </button>
                <button class:active={theme === 'dark'} type="button" aria-pressed={theme === 'dark'} on:click={() => setTheme('dark')}>
                  <strong>Dark</strong>
                  <span>Low-light dashboard</span>
                </button>
              </div>
            </section>

            <section class="settings-section" aria-labelledby="data-settings-title">
              <div class="settings-section-heading">
                <div>
                  <h3 id="data-settings-title">Vault data</h3>
                  <p>Download an encrypted backup or restore one you created earlier.</p>
                </div>
                <span class="encrypted-label">Encrypted</span>
              </div>
              <div class="settings-data-actions">
                <button class="ghost" type="button" on:click={exportEncryptedBackup}>Export encrypted backup</button>
                <label class="upload-button settings-import-button">
                  Import encrypted backup
                  <input type="file" accept="application/json,.json" on:change={importEncryptedBackup} />
                </label>
              </div>
            </section>

            <section class="settings-section session-section" aria-labelledby="session-settings-title">
              <div class="settings-section-heading">
                <div>
                  <h3 id="session-settings-title">Session</h3>
                  <p>This vault remains unlocked only for this browser tab session.</p>
                </div>
              </div>
              <div class="session-row">
                <div>
                  <strong>{accessEmail ? 'Signed in with Google' : 'Signed in with username'}</strong>
                  <span>{normalizedCloudUsername()}</span>
                </div>
                <div class="session-actions">
                  <button class="ghost" type="button" on:click={lockVault}>Lock vault</button>
                  <button class="danger" type="button" on:click={signOutAccount}>
                    <IconLogout size={18} stroke={1.8} aria-hidden="true" />
                    Log out
                  </button>
                </div>
              </div>
            </section>
          </div>
        </div>
      </section>
    {:else}
    <section class="workspace library-shell">
      <main class="library-main">
        <header class="library-toolbar">
          <button
            class="mobile-sidebar-toggle"
            type="button"
            aria-label="Open navigation"
            title="Open navigation"
            on:click={toggleMobileSidebar}
          >
            <IconMenu2 size={20} stroke={1.9} />
          </button>
          <label class="library-search">
            <span aria-hidden="true">⌕</span>
            <input bind:value={search} placeholder="Search by account, game, email, username, or notes..." />
          </label>
          <button class="primary library-add-button" type="button" on:click={openAddAccountPanel}>
            <span aria-hidden="true">+</span>
            <span>Add account</span>
          </button>
        </header>

        <div class="library-heading-row">
          <div>
            <h2>{libraryTitle}</h2>
            <span>{filteredAccounts.length} {filteredAccounts.length === 1 ? 'account' : 'accounts'}</span>
          </div>
          <div class="library-view-controls">
            <div
              class:open={sortMenuOpen}
              class="sort-picker"
              bind:this={sortPicker}
            >
              <button
                class:open={sortMenuOpen}
                class="sort-trigger"
                type="button"
                aria-haspopup="menu"
                aria-expanded={sortMenuOpen}
                aria-controls="account-sort-menu"
                on:click={() => (sortMenuOpen = !sortMenuOpen)}
                on:keydown={handleSortMenuKeydown}
              >
                <span class="sort-trigger-icon" aria-hidden="true"><IconArrowsSort size={17} stroke={1.9} /></span>
                <span class="sort-trigger-copy">
                  <small>Sort by</small>
                  <strong>{sortMode === 'alphabetical' ? 'Name A-Z' : 'Recently updated'}</strong>
                </span>
                <IconChevronDown class="sort-chevron" size={16} stroke={2} aria-hidden="true" />
              </button>

              {#if sortMenuOpen}
                <div
                  id="account-sort-menu"
                  class="sort-menu"
                  role="menu"
                  aria-label="Sort accounts"
                  tabindex="-1"
                  on:keydown={handleSortMenuKeydown}
                  on:focusout={(event) => {
                    if (!event.currentTarget.contains(event.relatedTarget)) sortMenuOpen = false;
                  }}
                >
                  <button
                    class:selected={sortMode === 'recent'}
                    type="button"
                    role="menuitemradio"
                    aria-checked={sortMode === 'recent'}
                    on:click={() => chooseSortMode('recent')}
                  >
                    <span class="sort-option-icon" aria-hidden="true"><IconClock size={17} stroke={1.9} /></span>
                    <span class="sort-option-copy">
                      <strong>Recently updated</strong>
                      <small>Newest changes first</small>
                    </span>
                    <span class="sort-option-check" aria-hidden="true">
                      {#if sortMode === 'recent'}<IconCheck size={16} stroke={2.2} />{/if}
                    </span>
                  </button>
                  <button
                    class:selected={sortMode === 'alphabetical'}
                    type="button"
                    role="menuitemradio"
                    aria-checked={sortMode === 'alphabetical'}
                    on:click={() => chooseSortMode('alphabetical')}
                  >
                    <span class="sort-option-icon" aria-hidden="true"><IconSortAscendingLetters size={17} stroke={1.9} /></span>
                    <span class="sort-option-copy">
                      <strong>Name A-Z</strong>
                      <small>Alphabetical order</small>
                    </span>
                    <span class="sort-option-check" aria-hidden="true">
                      {#if sortMode === 'alphabetical'}<IconCheck size={16} stroke={2.2} />{/if}
                    </span>
                  </button>
                </div>
              {/if}
            </div>
            <div class="layout-toggle" aria-label="Account layout">
              <button class:active={libraryLayout === 'grid'} type="button" on:click={() => (libraryLayout = 'grid')}>Grid</button>
              <button class:active={libraryLayout === 'list'} type="button" on:click={() => (libraryLayout = 'list')}>List</button>
            </div>
          </div>
        </div>

        <div class:list-layout={libraryLayout === 'list'} class="library-account-grid">
          {#each filteredAccounts as account}
            {@const cardIcon = accountIconFor(account)}
            <article class:selected={showAccountEditor && selectedId === account.id} class="library-account-card">
              <div class="library-card-shell">
              <button class="library-card-main" type="button" on:click={() => openAccountEditor(account.id)}>
                <span class="library-card-top">
                  <span class="library-card-icon" aria-hidden="true">
                    {#if cardIcon.type === 'image'}
                      <img class="brand-icon-image" src={cardIcon.src} alt="" on:error={hideBrokenCardIcon} />
                      <span class="library-card-icon-fallback" hidden>
                        {(account.gameName || account.service || 'A').trim().slice(0, 1).toUpperCase()}
                      </span>
                    {:else if cardIcon.type === 'brand'}
                      <SimpleBrandIcon icon={cardIcon.icon} color={cardIcon.color} />
                    {:else if cardIcon.type === 'openai'}
                      <IconBrandOpenai class="automatic-brand-icon" stroke={1.8} style={`color: ${cardIcon.color}`} />
                    {:else if cardIcon.type === 'battlefield'}
                      <span class="automatic-battlefield-icon"></span>
                    {:else}
                      {cardIcon.text}
                    {/if}
                  </span>
                  <span class="library-card-title">
                    <strong>{account.service || account.gameName}</strong>
                    <span>{account.gameName}</span>
                  </span>
                </span>
                <span class="library-card-identity">{account.loginEmail || account.username || 'No login saved'}</span>
                <span class="library-card-footer">
                  <span
                    class:active-status={effectiveStatus(account) === 'Active'}
                    class:expired={effectiveStatus(account) === 'Expired'}
                    class:obsolete={effectiveStatus(account) === 'Obsolete'}
                  >
                    {effectiveStatus(account)}
                  </span>
                  <span>Updated {formatDate(account.updatedAt)}</span>
                </span>
              </button>
              <button
                class:favorite={account.favorite}
                class="favorite-toggle"
                type="button"
                aria-pressed={account.favorite}
                aria-label={account.favorite ? 'Remove from favorites' : 'Add to favorites'}
                title={account.favorite ? 'Remove from favorites' : 'Add to favorites'}
                on:click={(event) => toggleFavorite(account.id, event)}
              >
                <span class="favorite-glow" aria-hidden="true"></span>
                <span class="favorite-motion-layer" aria-hidden="true">
                  <svg class="favorite-star favorite-star-outline" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                    <path d="m12 2 3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2Z"></path>
                  </svg>
                  <svg class="favorite-star favorite-star-fill" viewBox="0 0 24 24" fill="currentColor">
                    <path d="m12 2 3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2Z"></path>
                  </svg>
                </span>
              </button>
              </div>
            </article>
          {:else}
            <div
              class="library-empty"
              in:scale={{ duration: 340, start: 0.975, opacity: 0, easing: cubicOut }}
              out:fade={{ duration: 180 }}
            >
              <p class="eyebrow">Nothing here yet</p>
              <h3>{activeLibraryView === 'favorites' ? 'No favorite accounts' : accounts.length ? 'No matching accounts' : 'Your vault is empty'}</h3>
              <p>{activeLibraryView === 'favorites' ? 'Star an account to keep it one click away.' : accounts.length ? 'Try another search or filter.' : 'Add your first account to start building your library.'}</p>
              {#if !accounts.length}
                <button class="primary library-add-button" type="button" on:click={openAddAccountPanel}>
                  <span aria-hidden="true">+</span>
                  <span>Add account</span>
                </button>
              {/if}
            </div>
          {/each}
        </div>


      </main>
    </section>
    {/if}

    </div>

    {#if activePage === 'vault'}
      <aside class="vault-panel-slot" class:open={sidePanelActive} aria-hidden={!sidePanelActive}>
      {#if showAccountEditor && selectedAccount}
      {@const selectedIcon = accountIconFor(selectedAccount)}
      {@const selectedTitle = (selectedAccount.service || selectedAccount.gameName || 'Account').trim()}
      {@const selectedPlatform = (selectedAccount.gameName || '').trim()}
      {@const showSelectedPlatform = selectedPlatform && selectedPlatform.toLocaleLowerCase() !== selectedTitle.toLocaleLowerCase()}
      <section
        class="details library-editor library-side-panel"
        aria-label="Account details"
      >
          <div class="panel-header">
            <div class="panel-header-top">
              <div class="account-hero">
                <div class="account-hero-icon" aria-hidden="true">
                  {#if selectedIcon.type === 'image'}
                    <img class="brand-icon-image" src={selectedIcon.src} alt="" on:error={hideBrokenCardIcon} />
                    <span class="library-card-icon-fallback" hidden>
                      {(selectedAccount.gameName || selectedAccount.service || 'A').trim().slice(0, 1).toUpperCase()}
                    </span>
                  {:else if selectedIcon.type === 'brand'}
                    <SimpleBrandIcon icon={selectedIcon.icon} color={selectedIcon.color} />
                  {:else if selectedIcon.type === 'openai'}
                    <IconBrandOpenai class="automatic-brand-icon" stroke={1.8} style={`color: ${selectedIcon.color}`} />
                  {:else if selectedIcon.type === 'battlefield'}
                    <span class="automatic-battlefield-icon"></span>
                  {:else}
                    {selectedIcon.text}
                  {/if}
                </div>

                <div class="account-hero-copy">
                  <div class="account-context-row">
                    <span class="account-category-chip">{selectedAccount.category}</span>
                    {#if showSelectedPlatform}
                      <span class="account-platform-label">{selectedPlatform}</span>
                    {/if}
                  </div>
                  <h2>{selectedTitle}</h2>
                  <div class="account-meta-row">
                    <span
                      class:active-status={effectiveStatus(selectedAccount) === 'Active'}
                      class:expired={effectiveStatus(selectedAccount) === 'Expired'}
                      class:obsolete={effectiveStatus(selectedAccount) === 'Obsolete'}
                    >
                      {effectiveStatus(selectedAccount)}
                    </span>
                    {#if selectedAccount.expiresAt && effectiveStatus(selectedAccount) === 'Expired'}
                      <span>Expired {selectedAccount.expiresAt}</span>
                    {/if}
                    <span>Updated {formatDate(selectedAccount.updatedAt)}</span>
                    {#if accountPanelEditing && accountEditDirty}
                      <span class="editor-save-status unsaved" aria-live="polite">Unsaved changes</span>
                    {:else if editorSaveStatus}
                      <span class="editor-save-status" class:saving={editorSaveStatus === 'saving'} aria-live="polite">
                        {editorSaveStatus === 'saving' ? 'Saving…' : 'Auto-saved'}
                      </span>
                    {/if}
                  </div>
                </div>
              </div>

              <div class="panel-header-controls">
                <div
                  class:open={accountPanelMenuOpen}
                  class="panel-header-menu"
                  bind:this={accountPanelMenu}
                >
                  <button
                    class:open={accountPanelMenuOpen}
                    class="panel-menu-trigger drawer-close"
                    type="button"
                    aria-haspopup="menu"
                    aria-expanded={accountPanelMenuOpen}
                    aria-controls="account-panel-menu"
                    aria-label="Account actions"
                    on:click={() => (accountPanelMenuOpen = !accountPanelMenuOpen)}
                  >
                    <IconDotsVertical size={18} stroke={2} aria-hidden="true" />
                  </button>

                  {#if accountPanelMenuOpen}
                    <div
                      id="account-panel-menu"
                      class="panel-header-dropdown"
                      role="menu"
                      aria-label="Account actions"
                      tabindex="-1"
                      on:focusout={(event) => {
                        if (!event.currentTarget.contains(event.relatedTarget)) accountPanelMenuOpen = false;
                      }}
                    >
                      <button
                        class:favorite={selectedAccount.favorite}
                        type="button"
                        role="menuitem"
                        on:click={(event) => {
                          toggleFavorite(selectedAccount.id, event);
                          accountPanelMenuOpen = false;
                        }}
                      >
                        {selectedAccount.favorite ? '★ Remove favorite' : '☆ Add favorite'}
                      </button>
                      {#if !accountPanelEditing}
                        <button
                          type="button"
                          role="menuitem"
                          on:click={() => {
                            setAccountPanelEditing(true);
                            accountPanelMenuOpen = false;
                          }}
                        >
                          Edit account
                        </button>
                      {/if}
                      <button
                        type="button"
                        role="menuitem"
                        on:click={() => {
                          closeAccountEditor();
                        }}
                      >
                        Close panel
                      </button>
                      <button
                        class="danger"
                        type="button"
                        role="menuitem"
                        on:click={() => {
                          accountPanelMenuOpen = false;
                          deleteAccount(selectedAccount.id);
                        }}
                      >
                        Delete account
                      </button>
                    </div>
                  {/if}
                </div>

                <button
                  class="drawer-close panel-header-close"
                  type="button"
                  aria-label="Close account details"
                  on:click={closeAccountEditor}
                >
                  <IconX size={18} stroke={2} aria-hidden="true" />
                </button>
              </div>
            </div>

            {#if accountPanelEditing}
              <div class="panel-header-edit-actions">
                <button
                  class="panel-edit-cancel"
                  type="button"
                  disabled={!accountEditDirty}
                  on:click={cancelAccountPanelEdits}
                >
                  Cancel
                </button>
                <button
                  class="panel-edit-save"
                  type="button"
                  disabled={!accountEditDirty}
                  on:click={saveAccountPanelEdits}
                >
                  Save changes
                </button>
              </div>
            {/if}
          </div>

          <div class="panel-scroll">
          {#if accountPanelEditing}
          <div class="account-edit-view">
            <section class="account-read-section account-edit-section" aria-labelledby={`edit-overview-${selectedAccount.id}`}>
              <header class="account-read-section-heading">
                <div>
                  <p class="eyebrow">Overview</p>
                  <h3 id={`edit-overview-${selectedAccount.id}`}>Account details</h3>
                </div>
              </header>

              <div class="account-edit-rows">
                <div class="account-edit-row editor-platform-field">
                  <span class="account-edit-label">Game / platform</span>
                  <div class="account-edit-control">
                    <ChoiceSelect
                      id={`account-platform-${selectedAccount.id}`}
                      value={selectedAccount.gameName}
                      options={editorPlatformOptions(selectedAccount)}
                      ariaLabel="Choose a game or platform"
                      compact={true}
                      searchable={true}
                      searchPlaceholder="Search games or platforms"
                      onChange={(gameName) => updateEditorPlatform(selectedAccount.id, gameName)}
                    />
                  </div>
                </div>

                <div class="account-edit-row editor-category-field">
                  <span class="account-edit-label">Category</span>
                  <div class="account-edit-control">
                    <ChoiceSelect
                      id={`account-category-${selectedAccount.id}`}
                      value={selectedAccount.category}
                      options={categoryOptions}
                      ariaLabel="Choose an account category"
                      compact={true}
                      onChange={(category) => updateAccount(selectedAccount.id, 'category', category)}
                    />
                  </div>
                </div>

                <div class="account-edit-row editor-status-field">
                  <span class="account-edit-label">Status</span>
                  <div class="account-edit-control">
                    <ChoiceSelect
                      id={`account-status-${selectedAccount.id}`}
                      value={selectedAccount.status}
                      options={statusOptions}
                      ariaLabel="Choose account status"
                      compact={true}
                      onChange={(status) => updateAccountStatus(selectedAccount.id, status)}
                    />
                  </div>
                </div>

                {#if selectedAccount.status === 'Expired'}
                  <label class="account-edit-row">
                    <span class="account-edit-label">Expiry date</span>
                    <div class="account-edit-control">
                      <input
                        type="date"
                        value={selectedAccount.expiresAt}
                        on:input={(event) => updateAccount(selectedAccount.id, 'expiresAt', event.currentTarget.value)}
                      />
                    </div>
                  </label>
                {/if}

                <label class="account-edit-row editor-description-field optional-field">
                  <span class="account-edit-label">
                    Description
                    <small>(optional)</small>
                  </span>
                  <div class="account-edit-control">
                    <input
                      value={selectedAccount.service}
                      placeholder="Main account, alt account, ranked account..."
                      on:input={(event) => updateAccount(selectedAccount.id, 'service', event.currentTarget.value)}
                    />
                  </div>
                </label>
              </div>
            </section>

            <section class="account-read-section account-edit-section" aria-labelledby={`edit-credentials-${selectedAccount.id}`}>
              <header class="account-read-section-heading">
                <div>
                  <p class="eyebrow">Credentials</p>
                  <h3 id={`edit-credentials-${selectedAccount.id}`}>Login details</h3>
                </div>
              </header>

              <div class="account-edit-rows">
                <div class="account-edit-row credential-row editor-email-field">
                  <label class="account-edit-label" for={`account-email-${selectedAccount.id}`}>
                    Email
                    <small>(required)</small>
                  </label>
                  <div class="account-edit-control-row">
                    <div class="account-edit-control">
                      <input
                        id={`account-email-${selectedAccount.id}`}
                        type="email"
                        required
                        autocomplete="username"
                        value={selectedAccount.loginEmail}
                        placeholder="account@gmail.com"
                        on:input={(event) => updateAccount(selectedAccount.id, 'loginEmail', event.currentTarget.value)}
                        on:keydown={handleCredentialKeydown}
                      />
                    </div>
                    <div class="account-edit-actions">
                    <button
                      class:copied={copiedEditorField === 'email'}
                      class="read-copy-button field-copy-button"
                      type="button"
                      disabled={!selectedAccount.loginEmail}
                      aria-label={copiedEditorField === 'email' ? 'Email copied' : 'Copy email'}
                      title={copiedEditorField === 'email' ? 'Copied' : 'Copy'}
                      on:click={(event) => copyEditorValue(event, 'email', selectedAccount.loginEmail)}
                    >
                      {#if copiedEditorField === 'email'}
                        <IconCheck size={16} stroke={2.2} />
                      {:else}
                        <IconCopy size={16} stroke={1.9} />
                      {/if}
                    </button>
                    </div>
                  </div>
                </div>

                <div class="account-edit-row credential-row editor-password-field">
                  <label class="account-edit-label" for={`account-password-${selectedAccount.id}`}>
                    Password
                    <small>(required)</small>
                  </label>
                  <div class="account-edit-control-row">
                    <div class="account-edit-control account-edit-input-wrap">
                      <input
                        id={`account-password-${selectedAccount.id}`}
                        type={showSelectedPassword ? 'text' : 'password'}
                        required
                        autocomplete="current-password"
                        value={selectedAccount.password}
                        placeholder="Saved password"
                        on:input={(event) => updateAccount(selectedAccount.id, 'password', event.currentTarget.value)}
                        on:keydown={handleCredentialKeydown}
                      />
                      <button
                        class="password-toggle-button"
                        type="button"
                        disabled={!selectedAccount.password}
                        aria-label={showSelectedPassword ? 'Hide password' : 'Show password'}
                        title={showSelectedPassword ? 'Hide password' : 'Show password'}
                        on:click={() => (showSelectedPassword = !showSelectedPassword)}
                      >
                        {#if showSelectedPassword}
                          <IconEyeOff size={17} stroke={1.9} aria-hidden="true" />
                        {:else}
                          <IconEye size={17} stroke={1.9} aria-hidden="true" />
                        {/if}
                      </button>
                    </div>
                    <div class="account-edit-actions">
                    <button
                      class:copied={copiedEditorField === 'password'}
                      class="read-copy-button field-copy-button"
                      type="button"
                      disabled={!selectedAccount.password}
                      aria-label={copiedEditorField === 'password' ? 'Password copied' : 'Copy password'}
                      title={copiedEditorField === 'password' ? 'Copied' : 'Copy'}
                      on:click={(event) => copyEditorValue(event, 'password', selectedAccount.password)}
                    >
                      {#if copiedEditorField === 'password'}
                        <IconCheck size={16} stroke={2.2} />
                      {:else}
                        <IconCopy size={16} stroke={1.9} />
                      {/if}
                    </button>
                    </div>
                  </div>
                </div>

                <label class="account-edit-row editor-account-id-field optional-field">
                  <span class="account-edit-label">
                    Username / ID
                    <small>(optional)</small>
                  </span>
                  <div class="account-edit-control-row">
                    <div class="account-edit-control">
                      <input
                        value={selectedAccount.username}
                        placeholder="Username or ID"
                        on:input={(event) => updateAccount(selectedAccount.id, 'username', event.currentTarget.value)}
                      />
                    </div>
                    <div class="account-edit-actions">
                    <button
                      class:copied={copiedEditorField === 'account-id'}
                      class="read-copy-button field-copy-button"
                      type="button"
                      disabled={!selectedAccount.username}
                      aria-label={copiedEditorField === 'account-id' ? 'Username / ID copied' : 'Copy username or ID'}
                      title={copiedEditorField === 'account-id' ? 'Copied' : 'Copy'}
                      on:click={(event) => copyEditorValue(event, 'account-id', selectedAccount.username)}
                    >
                      {#if copiedEditorField === 'account-id'}
                        <IconCheck size={16} stroke={2.2} />
                      {:else}
                        <IconCopy size={16} stroke={1.9} />
                      {/if}
                    </button>
                    </div>
                  </div>
                </label>
              </div>
              {#if editorCredentialError}
                <p class="editor-credential-error account-edit-error" role="alert">{editorCredentialError}</p>
              {/if}
            </section>

            <section class="linked-section account-info-section account-read-section account-edit-section full">
              <div class="account-section-header">
                <div>
                  <p class="eyebrow">Linked accounts</p>
                  <div class="account-section-title-row">
                    <h3>Connected accounts</h3>
                    {#if filledLinkedAccounts(selectedAccount).length}
                      <span class="account-section-count">{filledLinkedAccounts(selectedAccount).length}</span>
                    {/if}
                  </div>
                  <p class="account-section-description">Other accounts used with this login, such as Discord, Gmail, Xbox, or Steam.</p>
                </div>
                <button
                  class="section-manage-button"
                  type="button"
                  aria-expanded={detailSections.linked}
                  on:click={() =>
                    manageLinkedAccounts(selectedAccount.id, filledLinkedAccounts(selectedAccount).length > 0)}
                >
                  {detailSections.linked
                    ? 'Done'
                    : filledLinkedAccounts(selectedAccount).length
                      ? 'Manage'
                      : 'Add'}
                </button>
              </div>

              {#if detailSections.linked}
                <div class="account-section-editor">
                  <div class="account-section-editor-heading">
                    <div>
                      <strong>Edit linked accounts</strong>
                      <span>Give each account a clear name so it is easy to recognize later.</span>
                    </div>
                    <button class="ghost small" type="button" on:click={() => addLinkedAccount(selectedAccount.id)}>
                      Add another
                    </button>
                  </div>

                  <div class="linked-list account-editor-list">
                    {#each selectedAccount.linkedAccounts as linked}
                      <div class="linked-editor-row" class:incomplete-entry={!linkedAccountIsComplete(linked)}>
                        <label>
                          Account type
                          <ChoiceSelect
                            id={`linked-account-type-${selectedAccount.id}-${linked.id}`}
                            value={linked.type}
                            options={linkedAccountTypeOptions}
                            ariaLabel="Choose linked account type"
                            compact={true}
                            narrow={true}
                            onChange={(type) => updateLinkedAccount(selectedAccount.id, linked.id, 'type', type)}
                          />
                        </label>
                        <label>
                          Account label
                          <span class="field-hint-optional">(optional)</span>
                          <input
                            value={linked.label}
                            placeholder="Personal Gmail or Main Discord"
                            on:input={(event) =>
                              updateLinkedAccount(selectedAccount.id, linked.id, 'label', event.currentTarget.value)}
                          />
                        </label>
                        <label class="required-field">
                          <span class="field-label-row">
                            <span>Email, username, or ID</span>
                            <small>(required)</small>
                          </span>
                          <input
                            required
                            value={linked.value}
                            placeholder="name@example.com or username"
                            on:input={(event) =>
                              updateLinkedAccount(selectedAccount.id, linked.id, 'value', event.currentTarget.value)}
                          />
                        </label>
                        <button class="danger small linked-remove-button" type="button" on:click={() => removeLinkedAccount(selectedAccount.id, linked.id)}>
                          Remove
                        </button>
                      </div>
                    {:else}
                      <button class="account-section-empty" type="button" on:click={() => addLinkedAccount(selectedAccount.id)}>
                        <strong>No linked accounts yet</strong>
                        <span>Add the first account connected to this login.</span>
                      </button>
                    {/each}
                  </div>
                  {#if linkedSectionError}
                    <p class="editor-credential-error" role="alert">{linkedSectionError}</p>
                  {/if}
                </div>
              {/if}
            </section>

            <section class="quick-links-section account-info-section account-read-section account-edit-section full">
              <div class="account-section-header">
                <div>
                  <p class="eyebrow">Quick links</p>
                  <div class="account-section-title-row">
                    <h3>Trackers and account pages</h3>
                    {#if filledQuickLinks(selectedAccount).length}
                      <span class="account-section-count">{filledQuickLinks(selectedAccount).length}</span>
                    {/if}
                  </div>
                  <p class="account-section-description">Open saved websites for this account without searching for them again.</p>
                </div>
                <button
                  class="section-manage-button"
                  type="button"
                  aria-expanded={detailSections.links}
                  on:click={() => manageQuickLinks(selectedAccount.id, filledQuickLinks(selectedAccount).length > 0)}
                >
                  {detailSections.links
                    ? 'Done'
                    : filledQuickLinks(selectedAccount).length
                      ? 'Manage'
                      : 'Add'}
                </button>
              </div>

              {#if detailSections.links}
                <div class="account-section-editor">
                  <div class="account-section-editor-heading">
                    <div>
                      <strong>Edit quick links</strong>
                      <span>Use a short name and paste the full website address.</span>
                    </div>
                    <div class="button-row compact-actions">
                      {#if isFortniteName(selectedAccount.gameName)}
                        <button class="ghost small" type="button" on:click={() => addFortniteTrackerLink(selectedAccount.id)}>
                          Add tracker
                        </button>
                      {/if}
                      <button class="ghost small" type="button" on:click={() => addAccountLink(selectedAccount.id)}>
                        Add another
                      </button>
                    </div>
                  </div>

                  <div class="linked-list account-editor-list">
                    {#each selectedAccount.links as link}
                      <div class="link-editor-row" class:incomplete-entry={!quickLinkIsComplete(link)}>
                        <label>
                          Link name
                          <span class="field-hint-optional">(optional)</span>
                          <input
                            value={link.label}
                            placeholder="Tracker or profile page"
                            on:input={(event) =>
                              updateAccountLink(selectedAccount.id, link.id, 'label', event.currentTarget.value)}
                          />
                        </label>
                        <label class="required-field">
                          <span class="field-label-row">
                            <span>Website address</span>
                            <small>(required)</small>
                          </span>
                          <input
                            required
                            value={link.url}
                            placeholder="https://example.com/account"
                            on:input={(event) =>
                              updateAccountLink(selectedAccount.id, link.id, 'url', event.currentTarget.value)}
                          />
                        </label>
                        <div class="link-editor-actions">
                          <button class="ghost small" type="button" disabled={!link.url} on:click={() => openExternalLink(link.url)}>
                            Visit
                          </button>
                          <button class="danger small" type="button" on:click={() => removeAccountLink(selectedAccount.id, link.id)}>
                            Remove
                          </button>
                        </div>
                      </div>
                    {:else}
                      <button class="account-section-empty" type="button" on:click={() => addAccountLink(selectedAccount.id)}>
                        <strong>No quick links yet</strong>
                        <span>Add a tracker, profile, or account page.</span>
                      </button>
                    {/each}
                  </div>
                  {#if linksSectionError}
                    <p class="editor-credential-error" role="alert">{linksSectionError}</p>
                  {/if}
                </div>
              {/if}
            </section>

            <section class="quick-links-section account-info-section account-read-section account-edit-section recovery-info-section full">
              <div class="account-section-header">
                <div>
                  <p class="eyebrow">Recovery</p>
                  <h3>Recovery details</h3>
                  <p class="account-section-description">Keep a recovery email, backup-code location, or security reminder here.</p>
                </div>
                <button
                  class="section-manage-button"
                  type="button"
                  aria-expanded={detailSections.recovery}
                  on:click={() => toggleDetailSection('recovery')}
                >
                  {detailSections.recovery ? 'Done' : selectedAccount.recovery ? 'Edit' : 'Add'}
                </button>
              </div>

              {#if detailSections.recovery}
                <div class="account-section-editor recovery-editor">
                  <label>
                    Recovery email, backup-code location, or reminder
                    <input
                      value={selectedAccount.recovery}
                      placeholder="Example: Backup codes are in my secure drive"
                      on:input={(event) => updateAccount(selectedAccount.id, 'recovery', event.currentTarget.value)}
                    />
                  </label>
                </div>
              {/if}
            </section>

            <section class="notes-section account-read-section account-edit-section full">
              <header class="account-read-section-heading">
                <div>
                  <p class="eyebrow">Notes</p>
                  <h3>Account notes</h3>
                </div>
              </header>
              <label class="account-edit-notes-field">
                <span class="sr-only">Account notes</span>
                <textarea
                  class="notebook-notes"
                  rows="5"
                  value={selectedAccount.notes}
                  placeholder="Anything useful to remember about this account"
                  on:input={(event) => updateAccount(selectedAccount.id, 'notes', event.currentTarget.value)}
                ></textarea>
              </label>
            </section>
          </div>
          {:else}
          <div class="account-read-view">
            <section class="account-read-section" aria-labelledby={`overview-${selectedAccount.id}`}>
              <header class="account-read-section-heading">
                <div>
                  <p class="eyebrow">Overview</p>
                  <h3 id={`overview-${selectedAccount.id}`}>Account details</h3>
                </div>
              </header>

              <div class="account-read-rows">
                <div class="account-read-row">
                  <span class="account-read-label">Game / platform</span>
                  <strong class="account-read-value">{selectedAccount.gameName || 'Not added'}</strong>
                  <span class="account-read-actions-spacer" aria-hidden="true"></span>
                </div>
                <div class="account-read-row">
                  <span class="account-read-label">Category</span>
                  <strong class="account-read-value">{selectedAccount.category}</strong>
                  <span class="account-read-actions-spacer" aria-hidden="true"></span>
                </div>
                <div class="account-read-row">
                  <span class="account-read-label">Status</span>
                  <span
                    class="account-read-status"
                    class:active-status={effectiveStatus(selectedAccount) === 'Active'}
                    class:expired={effectiveStatus(selectedAccount) === 'Expired'}
                    class:obsolete={effectiveStatus(selectedAccount) === 'Obsolete'}
                  >
                    {effectiveStatus(selectedAccount)}
                  </span>
                  <span class="account-read-actions-spacer" aria-hidden="true"></span>
                </div>
                {#if selectedAccount.expiresAt}
                  <div class="account-read-row">
                    <span class="account-read-label">Expiry date</span>
                    <strong class="account-read-value">{formatDate(`${selectedAccount.expiresAt}T12:00:00`)}</strong>
                    <span class="account-read-actions-spacer" aria-hidden="true"></span>
                  </div>
                {/if}
                {#if selectedAccount.service}
                  <div class="account-read-row">
                    <span class="account-read-label">Description</span>
                    <strong class="account-read-value">{selectedAccount.service}</strong>
                    <span class="account-read-actions-spacer" aria-hidden="true"></span>
                  </div>
                {/if}
              </div>
            </section>

            <section class="account-read-section" aria-labelledby={`credentials-${selectedAccount.id}`}>
              <header class="account-read-section-heading">
                <div>
                  <p class="eyebrow">Credentials</p>
                  <h3 id={`credentials-${selectedAccount.id}`}>Login details</h3>
                </div>
              </header>

              <div class="account-read-rows">
                <div class="account-read-row copy-friendly-row">
                  <span class="account-read-label">Username / ID</span>
                  <strong class="account-read-value">{selectedAccount.username || 'Not added'}</strong>
                  <div class="account-read-actions">
                    <button
                      class="read-copy-button"
                      class:copied={copiedEditorField === 'account-id'}
                      type="button"
                      disabled={!selectedAccount.username}
                      aria-label={copiedEditorField === 'account-id' ? 'Username / ID copied' : 'Copy username or ID'}
                      title={copiedEditorField === 'account-id' ? 'Copied' : 'Copy'}
                      on:click={(event) => copyEditorValue(event, 'account-id', selectedAccount.username)}
                    >
                      {#if copiedEditorField === 'account-id'}<IconCheck size={16} stroke={2.2} />{:else}<IconCopy size={16} stroke={1.9} />{/if}
                    </button>
                  </div>
                </div>

                <div class="account-read-row copy-friendly-row">
                  <span class="account-read-label">Email</span>
                  <strong class="account-read-value">{selectedAccount.loginEmail || 'Not added'}</strong>
                  <div class="account-read-actions">
                    <button
                      class="read-copy-button"
                      class:copied={copiedEditorField === 'email'}
                      type="button"
                      disabled={!selectedAccount.loginEmail}
                      aria-label={copiedEditorField === 'email' ? 'Email copied' : 'Copy email'}
                      title={copiedEditorField === 'email' ? 'Copied' : 'Copy'}
                      on:click={(event) => copyEditorValue(event, 'email', selectedAccount.loginEmail)}
                    >
                      {#if copiedEditorField === 'email'}<IconCheck size={16} stroke={2.2} />{:else}<IconCopy size={16} stroke={1.9} />{/if}
                    </button>
                  </div>
                </div>

                <div class="account-read-row copy-friendly-row password-read-row">
                  <span class="account-read-label">Password</span>
                  <strong class="account-read-value password-read-value">
                    {showSelectedPassword ? selectedAccount.password : '••••••••••••'}
                  </strong>
                  <div class="account-read-actions">
                    <button
                      class="read-text-button"
                      type="button"
                      disabled={!selectedAccount.password}
                      aria-label={showSelectedPassword ? 'Hide password' : 'Show password'}
                      on:click={() => (showSelectedPassword = !showSelectedPassword)}
                    >
                      {showSelectedPassword ? 'Hide' : 'Show'}
                    </button>
                    <button
                      class="read-copy-button"
                      class:copied={copiedEditorField === 'password'}
                      type="button"
                      disabled={!selectedAccount.password}
                      aria-label={copiedEditorField === 'password' ? 'Password copied' : 'Copy password'}
                      title={copiedEditorField === 'password' ? 'Copied' : 'Copy'}
                      on:click={(event) => copyEditorValue(event, 'password', selectedAccount.password)}
                    >
                      {#if copiedEditorField === 'password'}<IconCheck size={16} stroke={2.2} />{:else}<IconCopy size={16} stroke={1.9} />{/if}
                    </button>
                  </div>
                </div>
              </div>
            </section>

            {#if filledLinkedAccounts(selectedAccount).length}
              <section class="account-read-section" aria-labelledby={`linked-${selectedAccount.id}`}>
                <header class="account-read-section-heading">
                  <div>
                    <p class="eyebrow">Linked accounts</p>
                    <h3 id={`linked-${selectedAccount.id}`}>Connected identities</h3>
                  </div>
                  <span class="account-read-count">{filledLinkedAccounts(selectedAccount).length}</span>
                </header>
                <div class="account-read-rows">
                  {#each filledLinkedAccounts(selectedAccount) as linked}
                    <div class="account-read-row copy-friendly-row">
                      <span class="account-read-label">{linked.label || linked.type}</span>
                      <span class="account-read-value-with-meta">
                        <strong class="account-read-value">{linked.value}</strong>
                        {#if linked.label}<small>{linked.type}</small>{/if}
                      </span>
                      <div class="account-read-actions">
                        <button
                          class="read-copy-button"
                          class:copied={copiedEditorField === `linked-${linked.id}`}
                          type="button"
                          aria-label={copiedEditorField === `linked-${linked.id}` ? 'Linked account copied' : 'Copy linked account'}
                          title={copiedEditorField === `linked-${linked.id}` ? 'Copied' : 'Copy'}
                          on:click={(event) => copyEditorValue(event, `linked-${linked.id}`, linked.value)}
                        >
                          {#if copiedEditorField === `linked-${linked.id}`}<IconCheck size={16} stroke={2.2} />{:else}<IconCopy size={16} stroke={1.9} />{/if}
                        </button>
                      </div>
                    </div>
                  {/each}
                </div>
              </section>
            {/if}

            {#if filledQuickLinks(selectedAccount).length}
              <section class="account-read-section" aria-labelledby={`links-${selectedAccount.id}`}>
                <header class="account-read-section-heading">
                  <div>
                    <p class="eyebrow">Quick links</p>
                    <h3 id={`links-${selectedAccount.id}`}>Trackers and pages</h3>
                  </div>
                  <span class="account-read-count">{filledQuickLinks(selectedAccount).length}</span>
                </header>
                <div class="account-read-rows">
                  {#each filledQuickLinks(selectedAccount) as link}
                    <div class="account-read-row copy-friendly-row">
                      <span class="account-read-label">{link.label || 'Website'}</span>
                      <strong class="account-read-value account-read-link">{displayLinkHost(link.url) || link.url}</strong>
                      <div class="account-read-actions">
                        <button
                          class="read-copy-button"
                          class:copied={copiedEditorField === `link-${link.id}`}
                          type="button"
                          aria-label={copiedEditorField === `link-${link.id}` ? 'Link copied' : 'Copy link'}
                          title={copiedEditorField === `link-${link.id}` ? 'Copied' : 'Copy'}
                          on:click={(event) => copyEditorValue(event, `link-${link.id}`, link.url)}
                        >
                          {#if copiedEditorField === `link-${link.id}`}<IconCheck size={16} stroke={2.2} />{:else}<IconCopy size={16} stroke={1.9} />{/if}
                        </button>
                        <button
                          class="read-copy-button"
                          type="button"
                          aria-label={`Open ${link.label || 'link'}`}
                          title="Open link"
                          on:click={() => openExternalLink(link.url)}
                        >
                          <IconExternalLink size={16} stroke={1.9} />
                        </button>
                      </div>
                    </div>
                  {/each}
                </div>
              </section>
            {/if}

            {#if selectedAccount.recovery}
              <section class="account-read-section" aria-labelledby={`recovery-${selectedAccount.id}`}>
                <header class="account-read-section-heading">
                  <div>
                    <p class="eyebrow">Recovery</p>
                    <h3 id={`recovery-${selectedAccount.id}`}>Recovery details</h3>
                  </div>
                  <button
                    class="read-copy-button"
                    class:copied={copiedEditorField === 'recovery'}
                    type="button"
                    aria-label={copiedEditorField === 'recovery' ? 'Recovery details copied' : 'Copy recovery details'}
                    title={copiedEditorField === 'recovery' ? 'Copied' : 'Copy'}
                    on:click={(event) => copyEditorValue(event, 'recovery', selectedAccount.recovery)}
                  >
                    {#if copiedEditorField === 'recovery'}<IconCheck size={16} stroke={2.2} />{:else}<IconCopy size={16} stroke={1.9} />{/if}
                  </button>
                </header>
                <p class="account-read-prose">{selectedAccount.recovery}</p>
              </section>
            {/if}

            {#if selectedAccount.notes}
              <section class="account-read-section" aria-labelledby={`notes-${selectedAccount.id}`}>
                <header class="account-read-section-heading">
                  <div>
                    <p class="eyebrow">Notes</p>
                    <h3 id={`notes-${selectedAccount.id}`}>Account notes</h3>
                  </div>
                  <button
                    class="read-copy-button"
                    class:copied={copiedEditorField === 'notes'}
                    type="button"
                    aria-label={copiedEditorField === 'notes' ? 'Notes copied' : 'Copy notes'}
                    title={copiedEditorField === 'notes' ? 'Copied' : 'Copy'}
                    on:click={(event) => copyEditorValue(event, 'notes', selectedAccount.notes)}
                  >
                    {#if copiedEditorField === 'notes'}<IconCheck size={16} stroke={2.2} />{:else}<IconCopy size={16} stroke={1.9} />{/if}
                  </button>
                </header>
                <p class="account-read-prose">{selectedAccount.notes}</p>
              </section>
            {/if}
          </div>
          {/if}
          </div>
      </section>
      {/if}

      {#if showAddPanel}
      <div
        bind:this={addPanelElement}
        class="add-card library-add-panel library-side-panel"
        id="add-entry"
        role="region"
        aria-labelledby="add-account-title"
      >
        <header class="add-panel-header">
          <div>
            <p class="eyebrow">Add account</p>
            <h2 id="add-account-title">New entry</h2>
          </div>
          <button class="drawer-close" type="button" aria-label="Close add account" on:click={closeAddAccountPanel}>
            <span aria-hidden="true">&times;</span>
          </button>
        </header>

        <div class="add-panel-body">
        <div class="add-panel-form">
        <div class="add-account-mode-toggle" role="group" aria-label="Account form detail level">
          <button
            type="button"
            class:active={addAccountMode === 'simple'}
            aria-pressed={addAccountMode === 'simple'}
            on:click={() => setAddAccountMode('simple')}
          >
            Simple
          </button>
          <button
            type="button"
            class:active={addAccountMode === 'advanced'}
            aria-pressed={addAccountMode === 'advanced'}
            on:click={() => setAddAccountMode('advanced')}
          >
            Advanced
          </button>
        </div>

        <div class="platform-field-group">
          <label class="platform-field">
            <span class="platform-field-heading">
              <span>Game or platform</span>
              <span class="platform-field-hint"><IconSparkles size={12} stroke={2} /> Smart autofill</span>
            </span>
            <div
              class="platform-picker"
              class:open={gamePickerOpen}
              class:has-value={Boolean(platformQuery.trim())}
              class:has-error={Boolean(platformFieldError)}
            >
              <div class="platform-trigger platform-search">
                <span class="platform-leading" aria-hidden="true">
                  {#if platformPreview.name}
                    <span class="platform-logo" style={`--platform-color: ${platformBrandColor(platformPreview.name)}`}>
                      <span class="platform-logo-fallback" hidden={Boolean(platformPreview.logoUrl)}>
                        {platformInitial(platformPreview.name)}
                      </span>
                      {#if platformPreview.logoUrl}
                        <img src={platformPreview.logoUrl} alt="" on:error={hideBrokenPlatformLogo} />
                      {/if}
                    </span>
                  {:else}
                    <span class="platform-search-icon">
                      <IconSearch size={16} stroke={2} />
                    </span>
                  {/if}
                </span>
                <input
                  class="platform-search-input"
                  bind:value={platformQuery}
                  placeholder="Search games and platforms"
                  autocomplete="off"
                  spellcheck="false"
                  role="combobox"
                  aria-autocomplete="list"
                  aria-expanded={gamePickerOpen}
                  aria-controls="platform-suggestions"
                  aria-activedescendant={gamePickerOpen && platformMatches[platformSuggestIndex]
                    ? `platform-option-${platformSuggestIndex}`
                    : undefined}
                  on:focus={openPlatformPicker}
                  on:input={onPlatformQueryInput}
                  on:keydown={onPlatformQueryKeydown}
                  on:blur={onPlatformQueryBlur}
                />
                {#if platformQuery.trim()}
                  <button
                    class="platform-clear"
                    type="button"
                    aria-label="Clear platform"
                    title="Clear"
                    on:mousedown|preventDefault={() => clearPlatformSelection()}
                  >
                    <IconX size={14} stroke={2.2} />
                  </button>
                {:else}
                  <IconChevronDown class="platform-chevron" size={16} stroke={2.1} aria-hidden="true" />
                {/if}
              </div>

              {#if gamePickerOpen}
                <div id="platform-suggestions" class="platform-menu" role="listbox">
                  <p class="platform-menu-caption">{platformMenuCaption}</p>
                  {#each platformMatches as suggestion, index}
                    <button
                      id={`platform-option-${index}`}
                      class:selected={index === platformSuggestIndex}
                      class="platform-option"
                      type="button"
                      role="option"
                      aria-selected={index === platformSuggestIndex}
                      on:mousedown|preventDefault={() => choosePlatformSuggestion(suggestion)}
                    >
                      <span class="platform-logo" style={`--platform-color: ${platformBrandColor(suggestion.name)}`}>
                        <span class="platform-logo-fallback" aria-hidden="true" hidden={Boolean(suggestion.logoUrl)}>
                          {platformInitial(suggestion.name)}
                        </span>
                        {#if suggestion.logoUrl}
                          <img src={suggestion.logoUrl} alt="" on:error={hideBrokenPlatformLogo} />
                        {/if}
                      </span>
                      <span class="platform-option-copy">
                        <strong>{suggestion.name}</strong>
                        <small>{platformSuggestionDescription(suggestion)}</small>
                      </span>
                      <span class="platform-option-check" aria-hidden="true">
                        {#if index === platformSuggestIndex}<IconCheck size={15} stroke={2.3} />{/if}
                      </span>
                    </button>
                  {:else}
                    <button
                      class="platform-option platform-option-custom"
                      type="button"
                      role="option"
                      aria-selected="false"
                      on:mousedown|preventDefault={() =>
                        choosePlatformSuggestion({
                          name: formatGameSuggestionName(platformQuery),
                          logoUrl: defaultGameIcon(platformQuery)
                        })}
                    >
                      <span class="platform-search-icon" aria-hidden="true">
                        <IconSparkles size={15} stroke={2} />
                      </span>
                      <span class="platform-option-copy">
                        <strong>Use “{formatGameSuggestionName(platformQuery) || platformQuery}”</strong>
                        <small>Save as a custom platform</small>
                      </span>
                    </button>
                  {/each}
                  {#if platformQuery.trim() && platformMatches.length > 0 && !platformMatches.some((item) => item.name.toLowerCase() === platformQuery.trim().toLowerCase())}
                    <button
                      class="platform-option platform-option-custom"
                      type="button"
                      role="option"
                      aria-selected="false"
                      on:mousedown|preventDefault={() =>
                        choosePlatformSuggestion({
                          name: formatGameSuggestionName(platformQuery),
                          logoUrl: defaultGameIcon(platformQuery)
                        })}
                    >
                      <span class="platform-search-icon" aria-hidden="true">
                        <IconSparkles size={15} stroke={2} />
                      </span>
                      <span class="platform-option-copy">
                        <strong>Use “{formatGameSuggestionName(platformQuery)}”</strong>
                        <small>Keep your custom spelling</small>
                      </span>
                    </button>
                  {/if}
                </div>
              {/if}
            </div>
            {#if platformFieldError}
              <span class="platform-field-error" role="alert">{platformFieldError}</span>
            {/if}
          </label>
        </div>

        <label class="category-field add-panel-field-half">
          Category
          <ChoiceSelect
            id="new-account-category"
            value={form.category}
            options={categoryOptions}
            ariaLabel="Choose an account category"
            onChange={(category) => (form = { ...form, category })}
          />
        </label>

        <label class="compact-form-field status-field add-panel-field-half">
          Account status
          <ChoiceSelect
            id="new-account-status"
            value={form.status}
            options={statusOptions}
            ariaLabel="Choose account status"
            compact={true}
            onChange={updateFormStatus}
          />
        </label>

        <label class="account-id-field add-panel-field-half optional-field">
          <span class="field-label-row">
            <span>Username / ID</span>
            <small>(optional)</small>
          </span>
          <input bind:value={form.username} placeholder="Username or ID" />
        </label>

        <label class="email-field add-panel-field-half required-field">
          <span class="field-label-row">
            <span>Email</span>
            <small>(required)</small>
          </span>
          <input
            bind:value={form.loginEmail}
            type="email"
            required
            autocomplete="username"
            placeholder="account@gmail.com"
            on:input={() => (accountCredentialError = '')}
          />
        </label>

        <label class="compact-form-field password-field required-field">
          <span class="field-label-row">
            <span>Password</span>
            <small>(required)</small>
          </span>
          <div class="password-row">
            <input
              bind:value={form.password}
              type={showFormPassword ? 'text' : 'password'}
              required
              autocomplete="current-password"
              placeholder="Password for this account"
              on:input={() => (accountCredentialError = '')}
            />
            <button class="ghost" type="button" on:click={() => (showFormPassword = !showFormPassword)}>
              {showFormPassword ? 'Hide' : 'Show'}
            </button>
          </div>
        </label>
        {#if accountCredentialError}
          <p class="account-credential-error" role="alert">{accountCredentialError}</p>
        {/if}

        {#if addAccountMode === 'advanced'}
          <label class="description-field optional-field">
            <span class="field-label-row">
              <span>Label / description</span>
              <small>(optional)</small>
            </span>
            <input bind:value={form.service} placeholder="Main, alt, ranked..." />
          </label>

          {#if form.status === 'Expired'}
            <label class="add-panel-field-half">
              Expiry date
              <input bind:value={form.expiresAt} type="date" />
            </label>
          {/if}

          <section class="mini-linked add-panel-section">
            <button class="section-toggle compact-toggle" type="button" on:click={() => toggleFormSection('linked')}>
              <div>
                <p class="eyebrow">Linked</p>
                <h3>Discord, Xbox, Gmail…</h3>
              </div>
              <span>{formSectionActionLabel('linked')}</span>
            </button>

            {#if formSections.linked}
              <div class="linked-list compact">
                {#each form.linkedAccounts as linked}
                  <div class="linked-pill">
                    <span>{linked.type}: {linked.label || linked.value}</span>
                    <button type="button" on:click={() => removeLinkedFromForm(linked.id)}>×</button>
                  </div>
                {/each}
              </div>

              <div class="linked-form linked-account-form">
                <label class="linked-form-field linked-type-field">
                  <span>Account type</span>
                  <ChoiceSelect
                    id="new-linked-account-type"
                    value={form.newLinkedType}
                    options={linkedAccountTypeOptions}
                    ariaLabel="Choose linked account type"
                    compact={true}
                    narrow={true}
                    onChange={(newLinkedType) => (form = { ...form, newLinkedType })}
                  />
                </label>
                <label class="linked-form-field">
                  <span>Label <small class="field-hint-optional">(optional)</small></span>
                  <input bind:value={form.newLinkedLabel} placeholder="Personal Gmail" />
                </label>
                <label class="linked-form-field required-field">
                  <span class="field-label-row">
                    <span>Login or account ID</span>
                    <small>(required)</small>
                  </span>
                  <input required bind:value={form.newLinkedValue} placeholder="Email, username, gamertag, or ID" />
                </label>
                <button class="ghost compact-submit-button" type="button" on:click={addLinkedToForm}>Add linked account</button>
              </div>
            {/if}
          </section>

          <section class="mini-linked add-panel-section">
            <button class="section-toggle compact-toggle" type="button" on:click={() => toggleFormSection('links')}>
              <div>
                <p class="eyebrow">Links</p>
                <h3>Trackers & URLs</h3>
              </div>
              <span>{formSectionActionLabel('links')}</span>
            </button>

            {#if formSections.links}
              <div class="linked-list compact">
                {#each form.links as link}
                  <div class="linked-pill">
                    <span>{link.label}: {link.url}</span>
                    <button type="button" on:click={() => removeLinkFromForm(link.id)}>×</button>
                  </div>
                {/each}
              </div>

              <div
                class="linked-form quick-link-form"
                class:single-link-form={!isFortniteName(form.gameChoice === 'Other / Custom' ? form.customGameName : form.gameChoice)}
              >
                {#if isFortniteName(form.gameChoice === 'Other / Custom' ? form.customGameName : form.gameChoice)}
                  <label class="linked-form-field quick-link-type-field">
                    <span>Link type</span>
                    <ChoiceSelect
                      id="new-quick-link-type"
                      value={form.newLinkType}
                      options={quickLinkTypeOptions}
                      ariaLabel="Choose quick link type"
                      compact={true}
                      onChange={(newLinkType) => (form = { ...form, newLinkType })}
                    />
                  </label>
                {/if}

                {#if form.newLinkType === 'Fortnite Tracker' && isFortniteName(form.gameChoice === 'Other / Custom' ? form.customGameName : form.gameChoice)}
                  <p class="quick-link-helper">This will open the Fortnite Tracker page for this username.</p>
                {:else}
                  <label class="linked-form-field">
                    <span>Link name <small class="field-hint-optional">(optional)</small></span>
                    <input bind:value={form.newLinkLabel} placeholder="Tracker or profile page" />
                  </label>
                  <label class="linked-form-field required-field">
                    <span class="field-label-row">
                      <span>Website address</span>
                      <small>(required)</small>
                    </span>
                    <input required bind:value={form.newLinkUrl} placeholder="https://example.com/account" />
                  </label>
                {/if}

                <button class="ghost compact-submit-button" type="button" on:click={addLinkToForm}>Add link</button>
              </div>
            {/if}
          </section>

          <section class="mini-linked add-panel-section">
            <button class="section-toggle compact-toggle" type="button" on:click={() => toggleFormSection('recovery')}>
              <div>
                <p class="eyebrow">Recovery</p>
                <h3>2FA & backup reminders</h3>
              </div>
              <span>{formSectionActionLabel('recovery')}</span>
            </button>

            {#if formSections.recovery}
              <label>
                Recovery info
                <input bind:value={form.recovery} placeholder="2FA app, backup codes, recovery email..." />
              </label>
            {/if}
          </section>

          <section class="mini-linked add-panel-section notes-card">
            <label>
              Notes
              <textarea bind:value={form.notes} rows="3" placeholder="Anything else to remember"></textarea>
            </label>
          </section>
        {/if}
        </div>
        </div>

        <footer class="add-panel-footer">
          <p class="security-note">Encrypted and synced to your cloud vault.</p>
          <button class="primary" type="button" on:click={addAccount} disabled={accountCreateBusy}>
            {accountCreateBusy ? 'Saving securely...' : 'Save account'}
          </button>
        </footer>
      </div>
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
