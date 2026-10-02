export {
  STORAGE_KEY,
  LEGACY_STORAGE_KEY,
  SESSION_PIN_KEY,
  SESSION_AUTH_KEY,
  USERNAME_KEY,
  PENDING_SYNC_KEY,
  THEME_KEY,
  SIDEBAR_KEY,
  PROFILE_CACHE_KEY,
  ONBOARDING_KEY,
  ONBOARDING_RESUME_KEY,
  GOOGLE_LOGO_URL,
  PLAN_DETAILS,
  APEX_LEGENDS_LOGO_URL,
  LEGACY_BROKEN_ICON_URLS,
  PANEL_TRANSITION_MS,
  ACCOUNT_EDIT_DELAY,
  ACCOUNT_SAVE_DELAY,
  EMAIL_PATTERN
} from './constants.js';

export {
  bytesToBase64,
  base64ToBytes,
  sha256Hex,
  authHashFor,
  deriveVaultKey,
  encryptVault,
  decryptVault
} from './crypto.js';

export {
  blankForm,
  blankProfile,
  normalizeProfile,
  normalizeAccount,
  normalizeVaultPayload,
  mergeVaultPayloads,
  accountEditableSnapshot,
  isValidEmail,
  cleanPin
} from './accounts.js';

export {
  vaultApi,
  readStoredVault,
  pendingCloudSync,
  hasPendingCloudSync,
  markPendingCloudSync,
  clearPendingCloudSync,
  getLegacyAccounts
} from './vault-service.ts';

export { createBillingClient } from './billing-service.js';

export {
  createBillingController,
  billingCredentialsFromSession
} from './session/billing.js';

export {
  openOnboarding,
  createVaultFromOnboarding,
  finishOnboarding,
  resumeOnboardingIfNeeded,
  readOnboardingLocation
} from './onboarding-route.js';

export {
  createPanelShell,
  readSidebarOpen,
  writeSidebarOpen,
  toggleSidebarOpen,
  applyTheme,
  persistTheme,
  readInitialTheme,
  openExternalLink,
  hideBrokenCardIcon,
  hideBrokenPlatformLogo
} from './ui/panel-shell.js';

export { createAccountEditorController } from './ui/account-editor.js';

export { createAddAccountFormController } from './ui/add-account-form.js';

export { profileImageFileToDataUrl } from './ui/profile-image.js';

export { createTypingFeedback } from './typing-feedback.js';

export { animateFavoriteButton } from './favorite-animation.js';

export {
  prepareAppLaunch,
  bootVaultIdentity,
  attachAppRuntimeListeners,
  pollBillingStatus,
  startBillingRefresh
} from './boot.js';

export { googleAuthErrorMessage, summarizeCloudBackup } from './auth-messages.js';

export {
  displayNameFromIdentity,
  loadCachedProfile,
  saveCachedProfile,
  removeCachedProfilePicture,
  mergeCachedProfile
} from './profile-cache.js';

export {
  encryptedBackupFilename,
  readEncryptedBackupText,
  parseEncryptedBackupText,
  mergeConflictingVaults
} from './sync.js';

export {
  platformOptions,
  popularGames,
  automaticLogoRules,
  categoryOptions,
  statusOptions,
  linkedAccountTypes,
  linkedAccountTypeOptions,
  quickLinkTypeOptions,
  normalizeUrl,
  displayLinkHost,
  isTrackerNetworkLink,
  fortniteTrackerUrl,
  isFortniteName,
  isFullBleedLogo,
  defaultGameIcon,
  simpleIconDataUrl,
  normalizeLogoText,
  formatGameSuggestionName,
  buildCustomGameCatalog,
  suggestionEditDistance,
  scoreCustomGameSuggestion,
  matchCustomGameSuggestions,
  matchPlatformSuggestions,
  platformBrandColor,
  logoRuleMatches,
  automaticLogoForAccount,
  normalizeIconUrl,
  accountIconFor,
  effectiveStatus,
  formatDate
} from './catalog.js';

export {
  filterAccounts,
  libraryTitleFor,
  accountCountForCategory,
  accountCountForPlatform
} from './library.js';

export {
  platformSuggestionDescription,
  applyPlatformSelection,
  applyPlatformSuggestion,
  commitPlatformQuery,
  clearPlatformSelectionForm,
  editorPlatformOptions,
  platformInitial,
  buildEditorPlatformPatch
} from './platform-form.js';

export { createVaultSession, bindableField } from './session/vault-session.js';

export {
  createAccountsManager,
  linkedAccountIsComplete,
  quickLinkIsComplete,
  filledLinkedAccounts,
  filledQuickLinks,
  patchAccount,
  applyPendingEdits,
  buildNewAccountFromForm
} from './session/accounts-manager.js';
