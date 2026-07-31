import {
  IconArchive,
  IconMail,
  IconNotes,
  IconPhone,
  IconSettings,
  IconShieldLock,
  IconStar
} from './icons.js';
import { categoryGroupsFromVault, platformGroupsFromVault, toUiAccount } from './account-adapter.js';

/** Sidebar nav for app screens. */
export function appNav(accounts = []) {
  const list = Array.isArray(accounts) ? accounts : [];
  const favorites = list.filter((a) => a.favorite).length;
  return [
    {
      id: 'all',
      label: 'All accounts',
      icon: IconArchive,
      count: list.length,
      href: '/app'
    },
    {
      id: 'favorites',
      label: 'Favorites',
      icon: IconStar,
      count: favorites,
      href: '/app?view=favorites'
    },
    {
      id: 'temp-mail',
      label: 'Temp mail',
      icon: IconMail,
      href: '/app/temp-mail'
    },
    {
      id: 'burner',
      label: 'Burner number',
      icon: IconPhone,
      href: '/app/burner'
    },
    {
      id: 'mfa',
      label: 'MFA',
      icon: IconShieldLock,
      href: '/app/mfa'
    },
    {
      id: 'notes',
      label: 'Notes',
      icon: IconNotes,
      href: '/app/notes'
    },
    {
      id: 'settings',
      label: 'Settings',
      icon: IconSettings,
      href: '/app/settings'
    }
  ];
}

/** Category rows with counts. Accepts vault or UI-shaped accounts. */
export function categoryGroups(accounts = []) {
  if (!accounts.length) return [];
  if (accounts[0]?.gameName != null || accounts[0]?.loginEmail != null) {
    return categoryGroupsFromVault(accounts);
  }
  const seen = new Map();
  for (const account of accounts) {
    const name = account.category || 'Other';
    seen.set(name, (seen.get(name) || 0) + 1);
  }
  return [...seen.entries()].map(([id, count]) => ({ id, label: id, count }));
}

/** Platform rows with counts and logos. */
export function platformGroups(accounts = []) {
  if (!accounts.length) return [];
  if (accounts[0]?.gameName != null || accounts[0]?.iconUrl != null) {
    return platformGroupsFromVault(accounts);
  }
  const seen = new Map();
  for (const account of accounts) {
    const name = account.platform || account.title;
    if (!name) continue;
    const entry = seen.get(name) || { id: name, label: name, count: 0, logo: account.logo || '' };
    entry.count += 1;
    seen.set(name, entry);
  }
  return [...seen.values()];
}

export function uiAccounts(accounts = []) {
  return accounts.map(toUiAccount).filter(Boolean);
}
