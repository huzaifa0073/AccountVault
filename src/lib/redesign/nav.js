import { demoAccounts } from './demo-data.js';
import { IconArchive, IconMail, IconSettings, IconStar } from './icons.js';

/** Sidebar nav for the redesign app screens. Links only — no vault logic. */
export function appNav(accounts = demoAccounts) {
  return [
    {
      id: 'all',
      label: 'All accounts',
      icon: IconArchive,
      count: accounts.length,
      href: '/redesign/app'
    },
    {
      id: 'favorites',
      label: 'Favorites',
      icon: IconStar,
      count: accounts.filter((a) => a.favorite).length,
      href: '/redesign/app?view=favorites'
    },
    {
      id: 'temp-mail',
      label: 'Temp mail',
      icon: IconMail,
      href: '/redesign/app/temp-mail'
    },
    {
      id: 'settings',
      label: 'Settings',
      icon: IconSettings,
      href: '/redesign/app/settings'
    }
  ];
}

/** Category rows with counts taken from the accounts currently in the screen. */
export function categoryGroups(accounts = demoAccounts) {
  const seen = new Map();
  for (const account of accounts) {
    const name = account.category || 'Other';
    seen.set(name, (seen.get(name) || 0) + 1);
  }
  return [...seen.entries()].map(([id, count]) => ({ id, label: id, count }));
}

/** Platform rows with counts and the logo of the first matching account. */
export function platformGroups(accounts = demoAccounts) {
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
