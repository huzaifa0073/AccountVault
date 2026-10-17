import { parseAccountTags, serializeAccountTags } from '../../app/tags.js';
import { builtinAccountLogo, isFortniteName, isFullBleedLogo } from '../../app/catalog.js';
import { linksWithWebsiteUrl, websiteUrlFromAccount } from '../../app/website-logo-client.js';

/** Format an ISO timestamp for card/detail display. */
export function formatUpdatedAt(value) {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return String(value);
  const diffMs = Date.now() - date.getTime();
  const mins = Math.round(diffMs / 60000);
  if (mins < 1) return 'just now';
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.round(mins / 60);
  if (hours < 48) return `${hours}h ago`;
  const days = Math.round(hours / 24);
  if (days < 14) return `${days}d ago`;
  return date.toLocaleDateString();
}

/** Map a vault account into the redesign UI shape. */
export function toUiAccount(account) {
  if (!account) return null;
  const platform = account.gameName || account.service || 'Account';
  const displayName = String(account.displayName || '').trim();
  const username = String(account.username || displayName || '').trim();
  const logo = isFortniteName(platform) ? builtinAccountLogo(platform) : account.iconUrl || '';
  return {
    id: account.id,
    title: platform,
    platform,
    logo,
    isFullBleed: isFullBleedLogo(logo, platform),
    email: account.loginEmail || account.email || '',
    // `displayName` is legacy account data. It remains stored unchanged, while
    // the single Username / ID UI uses it only when a username has not yet
    // been saved for that account.
    displayName,
    username,
    password: account.password || '',
    category: account.category || 'Gaming',
    status: account.status || 'Active',
    expiresAt: account.expiresAt || '',
    favorite: Boolean(account.favorite),
    tags: parseAccountTags(account.service),
    recovery: account.recovery || '',
    notes: account.notes || '',
    verifiedAt: account.verifiedAt || '',
    linkedAccounts: Array.isArray(account.linkedAccounts) ? account.linkedAccounts : [],
    links: Array.isArray(account.links) ? account.links : [],
    websiteUrl: websiteUrlFromAccount(account),
    logoManual: Boolean(account.logoManual),
    createdAtRaw: account.createdAt || account.updatedAt || '',
    updatedAt: formatUpdatedAt(account.updatedAt),
    updatedAtRaw: account.updatedAt || account.createdAt || ''
  };
}

/** Map redesign form/detail fields back into vault account fields. */
export function toVaultFields(ui) {
  const platform = String(ui.platform || ui.title || '').trim();
  const legacyDisplayName = String(ui.displayName || '').trim();
  const websiteUrl = String(ui.websiteUrl || '').trim();
  const logoManual = Boolean(ui.logoManual);
  const logo = String(ui.logo || '').trim();
  return {
    gameName: platform,
    iconUrl: logoManual ? logo : logo || builtinAccountLogo(platform),
    service: serializeAccountTags(ui.tags || []),
    username: String(ui.username || legacyDisplayName || '').trim(),
    ...(legacyDisplayName ? { displayName: legacyDisplayName } : {}),
    loginEmail: String(ui.email || '').trim(),
    email: String(ui.email || '').trim(),
    password: ui.password || '',
    category: ui.category || 'Gaming',
    status: ui.status || 'Active',
    expiresAt: ui.expiresAt || '',
    recovery: ui.recovery || '',
    notes: ui.notes || '',
    verifiedAt: ui.verifiedAt || '',
    linkedAccounts: Array.isArray(ui.linkedAccounts) ? ui.linkedAccounts : [],
    links: linksWithWebsiteUrl(ui.links, websiteUrl),
    websiteUrl,
    logoManual
  };
}

/** Build the live add-account form store shape from a redesign save payload. */
export function toAddForm(ui) {
  const fields = toVaultFields(ui);
  return {
    gameChoice: fields.gameName,
    customGameName: '',
    iconUrl: fields.iconUrl,
    service: fields.service,
    username: fields.username,
    loginEmail: fields.loginEmail,
    password: fields.password,
    category: fields.category,
    linkedAccounts: fields.linkedAccounts,
    links: fields.links,
    websiteUrl: fields.websiteUrl,
    logoManual: fields.logoManual,
    status: fields.status,
    expiresAt: fields.expiresAt,
    newLinkType: 'Custom link',
    newLinkLabel: '',
    newLinkUrl: '',
    newLinkedType: 'Discord',
    newLinkedLabel: '',
    newLinkedValue: '',
    recovery: fields.recovery,
    notes: fields.notes
  };
}

export function categoryGroupsFromVault(accounts = []) {
  const seen = new Map();
  for (const account of accounts) {
    const name = account.category || 'Other';
    seen.set(name, (seen.get(name) || 0) + 1);
  }
  return [...seen.entries()].map(([id, count]) => ({ id, label: id, count }));
}

export function platformGroupsFromVault(accounts = []) {
  const seen = new Map();
  for (const account of accounts) {
    const name = account.gameName;
    if (!name) continue;
    const entry = seen.get(name) || {
      id: name,
      label: name,
      count: 0,
      logo: account.iconUrl || ''
    };
    entry.count += 1;
    if (!entry.logo && account.iconUrl) entry.logo = account.iconUrl;
    seen.set(name, entry);
  }
  return [...seen.values()];
}
