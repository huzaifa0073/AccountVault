import { EMAIL_PATTERN, FORTNITE_LOGO_URL } from './constants.js';
import { defaultGameIcon, isFortniteName, normalizeIconUrl } from './catalog.js';
import { parseAccountTags, serializeAccountTags } from './tags.js';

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
    websiteUrl: '',
    logoManual: false,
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
  return {
    displayName: nextProfile.displayName ?? '',
    avatarUrl: nextProfile.avatarUrl ?? ''
  };
}

export function normalizeAccount(account) {
  const gameName = account.gameName ?? account.service ?? '';
  // Labels are optional short tags. Legacy accounts copied the platform name into service — treat that as blank.
  const rawService =
    account.service && account.service !== gameName ? account.service : '';
  const service = serializeAccountTags(parseAccountTags(rawService));

  const isFortnite = isFortniteName(gameName);
  const logoManual = isFortnite ? false : Boolean(account.logoManual);
  return {
    gameName,
    iconUrl: isFortnite
      ? FORTNITE_LOGO_URL
      : logoManual
        ? normalizeIconUrl(account.iconUrl)
        : normalizeIconUrl(account.iconUrl) || defaultGameIcon(gameName),
    service,
    // Older vaults can contain an account-level display name. Keep it intact so
    // loading, editing, and re-saving a vault never discards that legacy value.
    displayName: account.displayName ?? '',
    username: account.username ?? '',
    loginEmail: account.loginEmail ?? account.email ?? '',
    email: account.email ?? account.loginEmail ?? '',
    password: account.password ?? '',
    category: account.category === 'Games' ? 'Gaming' : account.category ?? 'Gaming',
    linkedAccounts: Array.isArray(account.linkedAccounts) ? account.linkedAccounts : [],
    links: Array.isArray(account.links) ? account.links : [],
    websiteUrl: String(account.websiteUrl || '').trim(),
    logoManual,
    status: account.status ?? (account.expiresAt && new Date(account.expiresAt) < new Date() ? 'Expired' : 'Active'),
    expiresAt: account.expiresAt ?? '',
    recovery: account.recovery ?? '',
    notes: account.notes ?? '',
    verifiedAt: account.verifiedAt ? String(account.verifiedAt) : '',
    favorite: Boolean(account.favorite),
    createdAt: account.createdAt ?? account.updatedAt ?? new Date().toISOString(),
    updatedAt: account.updatedAt ?? account.createdAt ?? new Date().toISOString(),
    id: account.id ?? crypto.randomUUID()
  };
}

/** Deletion records kept in the vault so a merge never brings a deleted login back. */
export const MAX_DELETED_RECORDS = 1000;

export function normalizeDeleted(value) {
  const latest = new Map();
  for (const item of Array.isArray(value) ? value : []) {
    const id = typeof item?.id === 'string' ? item.id : '';
    const at = Date.parse(item?.at ?? '');
    if (!id || !Number.isFinite(at)) continue;
    if (!latest.has(id) || latest.get(id) < at) latest.set(id, at);
  }
  return [...latest]
    .sort((a, b) => b[1] - a[1])
    .slice(0, MAX_DELETED_RECORDS)
    .map(([id, at]) => ({ id, at: new Date(at).toISOString() }));
}

/** A login stays deleted unless it was edited after it was deleted. */
export function withoutDeleted(accounts, deleted) {
  const deletedAt = new Map(deleted.map((item) => [item.id, Date.parse(item.at)]));
  return accounts.filter((account) => {
    const at = deletedAt.get(account.id);
    return at === undefined || new Date(account.updatedAt).getTime() > at;
  });
}

export function normalizeVaultPayload(value) {
  if (Array.isArray(value)) {
    return {
      accounts: value.map(normalizeAccount),
      profile: blankProfile(),
      deleted: []
    };
  }

  return {
    accounts: Array.isArray(value?.accounts) ? value.accounts.map(normalizeAccount) : [],
    profile: normalizeProfile(value?.profile),
    deleted: normalizeDeleted(value?.deleted)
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
  const deleted = normalizeDeleted([...(cloudVault.deleted ?? []), ...(localVault.deleted ?? [])]);
  // Prefer non-empty local fields, but never let a blank local avatar wipe a
  // cloud picture that hasn't been synced to this browser yet.
  return normalizeVaultPayload({
    accounts: withoutDeleted([...mergedAccounts.values()], deleted),
    deleted,
    profile: {
      displayName: localProfile.displayName || cloudProfile.displayName,
      avatarUrl: localProfile.avatarUrl || cloudProfile.avatarUrl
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
    displayName: normalized.displayName || '',
    username: normalized.username || '',
    loginEmail: normalized.loginEmail || '',
    password: normalized.password || '',
    recovery: normalized.recovery || '',
    notes: normalized.notes || '',
    iconUrl: normalized.iconUrl || '',
    websiteUrl: normalized.websiteUrl || '',
    logoManual: Boolean(normalized.logoManual)
  });
}

export function isValidEmail(value) {
  return EMAIL_PATTERN.test(String(value ?? '').trim());
}

export function cleanPin(value) {
  return value.replace(/\D/g, '').slice(0, 4);
}
