import {
  APEX_LEGENDS_LOGO_URL,
  FORTNITE_LOGO_URL,
  LEGACY_BROKEN_ICON_URLS,
  LEGACY_FORTNITE_ICON_URLS
} from './constants.js';
import { GAME_LOGO_RULES, gameLogoForText } from '../lib/gameLogos.js';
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

export const platformOptions = [
  { name: 'Steam', logoUrl: '/brands/steam.png', brandColor: '#1b75bb' },
  { name: 'Epic Games', logoUrl: 'https://upload.wikimedia.org/wikipedia/commons/3/31/Epic_Games_logo.svg', brandColor: '#313131' },
  { name: 'Minecraft', logoUrl: '/brands/minecraft.png', brandColor: '#62b046' },
  { name: 'Roblox', logoUrl: '/brands/roblox.png', brandColor: '#e2231a' },
  { name: 'Fortnite', logoUrl: FORTNITE_LOGO_URL, brandColor: '#2f6fe4' },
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

export const popularGames = platformOptions.map((platform) => platform.name);

export const automaticLogoRules = [
  {
    aliases: ['battlefield 6', 'battlefield 2042', 'battlefield', 'bf6', 'bf 6'],
    kind: 'battlefield',
    label: 'Battlefield',
    logoUrl: '/brands/battlefield.svg'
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

export const categoryOptions = [
  { value: 'Gaming', label: 'Gaming', description: 'Games and launchers such as Steam, Epic Games, or Fortnite.' },
  { value: 'Email', label: 'Email', description: 'Mail providers such as Gmail, Outlook, or Proton Mail.' },
  { value: 'VPN', label: 'VPN & subscriptions', description: 'VPN services, streaming, memberships, and recurring plans.' },
  { value: 'Social', label: 'Social', description: 'Social networks, messaging apps, and community accounts.' },
  { value: 'Shopping', label: 'Shopping', description: 'Stores, marketplaces, delivery apps, and retail accounts.' },
  { value: 'Work', label: 'Work & productivity', description: 'Work tools, cloud services, and productivity accounts.' },
  { value: 'Other', label: 'Other', description: 'Anything that does not fit the categories above.' }
];

export const statusOptions = [
  { value: 'Active', label: 'Active', description: 'This account is ready to use.', tone: 'active' },
  { value: 'Obsolete', label: 'Obsolete', description: 'Keep it for reference, but do not use it.', tone: 'obsolete' },
  { value: 'Expired', label: 'Expired', description: 'This login or subscription is no longer valid.', tone: 'expired' }
];

export const linkedAccountTypes = [
  'Discord',
  'Gmail',
  'Xbox',
  'PlayStation',
  'Epic Games',
  'Steam',
  'Twitch',
  'YouTube',
  'Facebook',
  'Other'
];

export const linkedAccountTypeOptions = linkedAccountTypes.map((type) => ({ value: type, label: type }));

export const quickLinkTypeOptions = [
  { value: 'Custom link', label: 'Website link', description: 'Save a tracker, profile, or account page.' },
  { value: 'Fortnite Tracker', label: 'Fortnite Tracker', description: 'Build a tracker link from this Fortnite username.' }
];

export function normalizeUrl(url) {
  const trimmed = url.trim();
  if (!trimmed) return '';
  return /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
}

export function displayLinkHost(url) {
  const safeUrl = normalizeUrl(url ?? '');
  if (!safeUrl) return 'Website address not added yet';

  try {
    return new URL(safeUrl).hostname.replace(/^www\./i, '');
  } catch {
    return url;
  }
}

export function isTrackerNetworkLink(link) {
  const host = displayLinkHost(link?.url ?? '').toLowerCase();
  const label = link?.label?.trim().toLowerCase() ?? '';
  return (
    host === 'fortnitetracker.com' ||
    host.endsWith('.fortnitetracker.com') ||
    host === 'tracker.gg' ||
    host.endsWith('.tracker.gg') ||
    label === 'trn'
  );
}

export function fortniteTrackerUrl(username) {
  const cleanUsername = username?.trim();
  return cleanUsername
    ? `https://fortnitetracker.com/profile/all/${encodeURIComponent(cleanUsername)}`
    : 'https://fortnitetracker.com/';
}

export function isFortniteName(value) {
  return value?.trim().toLowerCase() === 'fortnite';
}

/**
 * Determine if an account logo has a solid full-bleed badge (like Fortnite)
 * that should fill its tile container edge-to-edge without empty white background padding.
 */
export function isFullBleedLogo(url = '', name = '') {
  const cleanUrl = String(url || '').toLowerCase();
  const cleanName = String(name || '').trim().toLowerCase();
  return (
    isFortniteName(cleanName) ||
    cleanUrl.includes('fortnite') ||
    cleanUrl.includes('fifa') ||
    cleanName === 'fifa'
  );
}

export function defaultGameIcon(value) {
  const game = value?.trim().toLowerCase();
  const platformMatch = platformOptions.find((platform) => platform.name.toLowerCase() === game)?.logoUrl;
  if (platformMatch) return platformMatch;

  return gameLogoForText(value)?.logoUrl ?? '';
}

/** Built-in LoginScout / catalog logo for a platform or game name. */
export function builtinAccountLogo(name) {
  const fromDefault = defaultGameIcon(name);
  if (fromDefault) return fromDefault;

  const text = normalizeLogoText(name);
  if (!text) return '';
  const rule = automaticLogoRules.find((item) =>
    item.aliases.some((alias) => text === normalizeLogoText(alias) || logoRuleMatches(text, alias))
  );
  if (!rule) return '';
  if (rule.logoUrl) return rule.logoUrl;
  if (rule.icon) return simpleIconDataUrl(rule.icon, rule.color);
  return '';
}

export function simpleIconDataUrl(icon, preferredColor = '') {
  if (!icon?.path) return '';

  const explicitColor = /^#[0-9a-f]{6}$/i.test(preferredColor) ? preferredColor : '';
  const fill = explicitColor || (icon.hex ? `#${icon.hex}` : '#111827');
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path fill="${fill}" d="${icon.path}"/></svg>`;
  return `data:image/svg+xml,${encodeURIComponent(svg)}`;
}

export function normalizeLogoText(value) {
  return String(value ?? '')
    .toLowerCase()
    .replace(/&/g, ' and ')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

export function formatGameSuggestionName(value) {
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
    battlenet: 'Battle.net',
    warframe: 'Warframe',
    valorant: 'Valorant',
    'cyberpunk 2077': 'Cyberpunk 2077',
    'elden ring': 'Elden Ring',
    'super mario': 'Super Mario',
    'dota 2': 'Dota 2'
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

export function buildCustomGameCatalog(existingAccounts = []) {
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
      rule.logoUrl || (rule.icon ? simpleIconDataUrl(rule.icon, rule.color) : '')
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

export function suggestionEditDistance(left, right) {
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

export function scoreCustomGameSuggestion(query, suggestion) {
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
    if (
      queryTokens.length &&
      queryTokens.every((token) =>
        aliasTokens.some((aliasToken) => {
          if (aliasToken.startsWith(token) || token.startsWith(aliasToken)) return true;
          return suggestionEditDistance(token, aliasToken) <= 1;
        })
      )
    ) {
      best = Math.max(best, 58);
    }
  }

  return best;
}

export function matchCustomGameSuggestions(query, catalog = [], limit = 8) {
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

export function matchPlatformSuggestions(query, catalog = []) {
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

export function platformBrandColor(name) {
  return platformOptions.find((platform) => platform.name === name)?.brandColor || '#64748b';
}

export function logoRuleMatches(text, alias) {
  const normalizedAlias = normalizeLogoText(alias);
  return normalizedAlias && ` ${text} `.includes(` ${normalizedAlias} `);
}

export function automaticLogoForAccount(account) {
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

export function normalizeIconUrl(value) {
  const iconUrl = String(value ?? '').trim();
  if (!iconUrl) return '';
  if (LEGACY_BROKEN_ICON_URLS.has(iconUrl)) return APEX_LEGENDS_LOGO_URL;
  if (LEGACY_FORTNITE_ICON_URLS.has(iconUrl)) return FORTNITE_LOGO_URL;
  return iconUrl;
}

export function accountIconFor(account) {
  if (isFortniteName(account?.gameName)) {
    return { type: 'image', src: FORTNITE_LOGO_URL, label: 'Fortnite' };
  }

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

export function effectiveStatus(account) {
  if (account.status === 'Expired' || account.status === 'Obsolete') return account.status;
  if (account.expiresAt && new Date(`${account.expiresAt}T23:59:59`) < new Date()) return 'Expired';
  return 'Active';
}

export function formatDate(value) {
  return new Intl.DateTimeFormat('en', {
    month: 'short',
    day: 'numeric',
    year: 'numeric'
  }).format(new Date(value));
}
