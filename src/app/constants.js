export const STORAGE_KEY = 'account-vault.encrypted.v1';
export const LEGACY_STORAGE_KEY = 'account-vault.entries.v1';
export const SESSION_PIN_KEY = 'account-vault.session-pin.v1';
export const SESSION_AUTH_KEY = 'account-vault.session-auth.v1';
export const USERNAME_KEY = 'account-vault.username.v1';
export const PENDING_SYNC_KEY = 'account-vault.pending-sync.v1';
export const THEME_KEY = 'account-vault.theme.v1';
export const SIDEBAR_KEY = 'account-vault.sidebar.v1';
export const PROFILE_CACHE_KEY = 'account-vault.profile-cache.v1';
export const ONBOARDING_KEY = 'account-vault.onboarding.v1';
export const ONBOARDING_RESUME_KEY = 'account-vault.onboarding-resume.v1';
export const GOOGLE_LOGO_URL = 'https://developers.google.com/static/identity/images/g-logo.png';
export const PLAN_DETAILS = Object.freeze({
  free: { name: 'Free', limit: 5 },
  premium: { name: 'Premium', limit: 100 },
  pro: { name: 'Pro', limit: null }
});
export const APEX_LEGENDS_LOGO_URL = '/brands/apex-legends.png';
export const LEGACY_BROKEN_ICON_URLS = new Set([
  'https://upload.wikimedia.org/wikipedia/commons/3/3e/Apex_legends_logo.svg',
  'https://upload.wikimedia.org/wikipedia/commons/3/3e/Apex_Legends_logo.svg',
  '/brands/apex-legends.svg'
]);
export const PANEL_TRANSITION_MS = 320;
export const ACCOUNT_EDIT_DELAY = 280;
export const ACCOUNT_SAVE_DELAY = 720;
export const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
