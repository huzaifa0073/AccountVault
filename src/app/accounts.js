import { EMAIL_PATTERN } from './constants.js';
import { defaultGameIcon, normalizeIconUrl } from './catalog.js';
import { parseAccountTags, serializeAccountTags } from './tags.js';
import { coerceAppearance } from '../lib/redesign/appearance.js';

export function blankForm() {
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

export function blankProfile() {
  return {
    displayName: '',
    avatarUrl: ''
  };
}

export function normalizeProfile(nextProfile = {}) {
  const profile = {
    displayName: nextProfile.displayName ?? '',
    avatarUrl: nextProfile.avatarUrl ?? ''
  };

  // Appearance syncs inside the encrypted vault so themes follow the account.
  const appearance = coerceAppearance(nextProfile.appearance);
  if (appearance) {
    profile.appearance = appearance;
    profile.appearanceUpdatedAt =
      typeof nextProfile.appearanceUpdatedAt === 'string' ? nextProfile.appearanceUpdatedAt : '';
  }

  return profile;
}

function appearanceTimestamp(profile) {
  const raw = profile?.appearanceUpdatedAt;
  if (typeof raw !== 'string' || !raw) return 0;
  const ms = Date.parse(raw);
  return Number.isFinite(ms) ? ms : 0;
}

function pickSyncedAppearance(cloudProfile, localProfile) {
  const cloudAppearance = coerceAppearance(cloudProfile?.appearance);
  const localAppearance = coerceAppearance(localProfile?.appearance);
  if (cloudAppearance && localAppearance) {
    return appearanceTimestamp(localProfile) > appearanceTimestamp(cloudProfile)
      ? {
          appearance: localAppearance,
          appearanceUpdatedAt: localProfile.appearanceUpdatedAt || ''
        }
      : {
          appearance: cloudAppearance,
          appearanceUpdatedAt: cloudProfile.appearanceUpdatedAt || ''
        };
  }
  if (localAppearance) {
    return {
      appearance: localAppearance,
      appearanceUpdatedAt: localProfile.appearanceUpdatedAt || ''
    };
  }
  if (cloudAppearance) {
    return {
      appearance: cloudAppearance,
      appearanceUpdatedAt: cloudProfile.appearanceUpdatedAt || ''
    };
  }
  return {};
}

export function normalizeAccount(account) {
  const gameName = account.gameName ?? account.service ?? '';
  // Labels are optional short tags. Legacy accounts copied the platform name into service — treat that as blank.
  const rawService =
    account.service && account.service !== gameName ? account.service : '';
  const service = serializeAccountTags(parseAccountTags(rawService));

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

export function normalizeVaultPayload(value) {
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

export function mergeVaultPayloads(cloudVault, localVault) {
  const mergedAccounts = new Map(cloudVault.accounts.map((account) => [account.id, normalizeAccount(account)]));

  for (const account of localVault.accounts) {
    const normalized = normalizeAccount(account);
    const current = mergedAccounts.get(normalized.id);
    if (!current || new Date(normalized.updatedAt).getTime() >= new Date(current.updatedAt).getTime()) {
      mergedAccounts.set(normalized.id, normalized);
    }
  }

  const cloudProfile = normalizeProfile(cloudVault.profile);
  const localProfile = normalizeProfile(localVault.profile);
  // Prefer non-empty local fields, but never let a blank local avatar wipe a
  // cloud picture that hasn't been synced to this browser yet.
  return normalizeVaultPayload({
    accounts: [...mergedAccounts.values()],
    profile: {
      displayName: localProfile.displayName || cloudProfile.displayName,
      avatarUrl: localProfile.avatarUrl || cloudProfile.avatarUrl,
      ...pickSyncedAppearance(cloudProfile, localProfile)
    }
  });
}

export function accountEditableSnapshot(account) {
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

export function isValidEmail(value) {
  return EMAIL_PATTERN.test(String(value ?? '').trim());
}

export function cleanPin(value) {
  return value.replace(/\D/g, '').slice(0, 4);
}
