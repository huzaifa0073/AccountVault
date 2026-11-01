import {
  IconArchive,
  IconDeviceMobile,
  IconMail,
  IconNotes,
  IconPhone,
  IconSettings,
  IconShieldLock,
  IconStar
} from './icons.js';
import { categoryGroupsFromVault, platformGroupsFromVault, toUiAccount } from './account-adapter.js';

/** Crawlable marketing header. Keep short. */
export const headerLinks = [
  { href: '/features', label: 'Features' },
  { href: '/how-it-works', label: 'How it works' },
  { href: '/pricing', label: 'Pricing' },
  { href: '/free-tools', label: 'Free tools' },
  { href: '/games', label: 'Games' },
  { href: '/resources', label: 'Resources' }
];

export const footerGroups = [
  {
    heading: 'Product',
    links: [
      { href: '/features', label: 'Features' },
      { href: '/how-it-works', label: 'How it works' },
      { href: '/pricing', label: 'Pricing' },
      { href: '/security', label: 'Security' },
      { href: '/authenticator', label: 'Authenticator' },
      { href: '/integrations', label: 'Integrations' },
      { href: '/use-cases', label: 'Use cases' },
      { href: '/signup', label: 'Create free vault' }
    ]
  },
  {
    heading: 'Resources',
    links: [
      { href: '/resources', label: 'All resources' },
      { href: '/games', label: 'Account security by game' },
      { href: '/guides', label: 'Guides' },
      { href: '/blog', label: 'Blog' },
      { href: '/temporary-email', label: 'Permanent temp mail' },
      { href: '/burner-numbers', label: 'Burner numbers' },
      { href: '/glossary', label: 'Glossary' },
      { href: '/faq', label: 'FAQ' },
      { href: '/help', label: 'Help center' },
      { href: '/compare', label: 'Compare' },
      { href: '/compare/loginscout-vs-temp-mail', label: 'vs public temp-mail' },
      { href: '/compare/loginscout-vs-receive-sms', label: 'vs public receive-SMS' }
    ]
  },
  {
    heading: 'Free tools',
    links: [
      { href: '/free-tools', label: 'All free tools' },
      { href: '/password-generator', label: 'Password generator' },
      { href: '/password-strength-checker', label: 'Password strength checker' },
      { href: '/2fa-code-generator', label: '2FA code generator' },
      { href: '/username-generator', label: 'AI username generator' },
      { href: '/roblox-username-generator', label: 'Roblox username generator' },
      { href: '/fortnite-name-generator', label: 'Fortnite name generator' },
      { href: '/gamertag-generator', label: 'AI gamertag generator' },
      { href: '/discord-username-generator', label: 'Discord username generator' },
      { href: '/minecraft-username-generator', label: 'Minecraft username generator' },
      { href: '/free-temp-mail', label: 'Free temp mail' }
    ]
  },
  {
    heading: 'Company',
    links: [
      { href: '/what-is-loginscout', label: 'What is LoginScout' },
      { href: '/about', label: 'About' },
      { href: '/contact', label: 'Contact' },
      { href: '/privacy', label: 'Privacy' },
      { href: '/terms', label: 'Terms' },
      { href: '/delete-account', label: 'Delete account' },
      { href: '/editorial-policy', label: 'Editorial policy' }
    ]
  }
];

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
      id: 'number',
      label: 'My number',
      icon: IconDeviceMobile,
      href: '/app/number'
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

/**
 * Library URL for a category/platform click.
 * From Notes, Temp mail, MFA, etc. this still lands on /app with the filter applied.
 */
export function libraryFilterHref(url, kind, id) {
  const current = url instanceof URL ? url : new URL(String(url || 'https://local.invalid/app'));
  const onLibrary = current.pathname === '/app' || current.pathname === '/redesign/app';
  const params = new URLSearchParams(onLibrary ? current.search : '');
  const key = kind === 'category' ? 'category' : 'platform';
  if (params.get(key) === id) params.delete(key);
  else params.set(key, id);
  const query = params.toString();
  return query ? `/app?${query}` : '/app';
}
