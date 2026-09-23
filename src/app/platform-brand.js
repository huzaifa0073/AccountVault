import { builtinAccountLogo, logoRuleMatches, normalizeLogoText } from './catalog.js';
import { hostnameFromUrl } from './import/csv.js';

/**
 * Launcher platforms that should look organized as soon as a CSV lands.
 * Logos come from the catalog already used by the vault (local brand files
 * and simple-icons), not from new downloads.
 */
const PLATFORM_BRANDS = [
  {
    id: 'steam',
    label: 'Steam',
    hosts: ['steampowered.com', 'steamcommunity.com', 'steamgames.com'],
    names: ['steam', 'steam client', 'steam guard']
  },
  {
    id: 'epic',
    label: 'Epic Games',
    hosts: ['epicgames.com'],
    names: ['epic games', 'epicgames', 'epic games launcher', 'epic launcher', 'epic store', 'epic']
  },
  {
    id: 'riot',
    label: 'Riot Games',
    hosts: ['riotgames.com'],
    names: ['riot games', 'riotgames', 'riot client', 'riot']
  },
  {
    id: 'ubisoft',
    label: 'Ubisoft',
    hosts: ['ubisoft.com', 'ubisoftconnect.com', 'ubi.com'],
    names: ['ubisoft', 'ubisoft connect', 'ubisoftconnect']
  },
  {
    id: 'roblox',
    label: 'Roblox',
    hosts: ['roblox.com'],
    names: ['roblox']
  }
];

/**
 * @param {string} hostname
 * @param {string} suffix
 */
export function hostMatchesPlatform(hostname, suffix) {
  const host = String(hostname || '')
    .trim()
    .toLowerCase()
    .replace(/^www\./, '')
    .replace(/\.$/, '');
  const root = String(suffix || '').trim().toLowerCase();
  if (!host || !root) return false;
  return host === root || host.endsWith(`.${root}`);
}

/**
 * @param {{ id: string, label: string }} platform
 */
function withLogo(platform) {
  return {
    id: platform.id,
    label: platform.label,
    logoUrl: builtinAccountLogo(platform.label) || ''
  };
}

/**
 * Map a login name and/or URL onto Steam, Epic, Riot, Ubisoft, or Roblox.
 * Host matches win over titles so a Steam URL is not labeled from a stray word.
 * @param {{ name?: string, url?: string, host?: string }} input
 * @returns {{ id: string, label: string, logoUrl: string } | null}
 */
export function resolvePlatformBrand({ name = '', url = '', host = '' } = {}) {
  const hostname = host || hostnameFromUrl(url);
  const byHost = PLATFORM_BRANDS.find((platform) =>
    platform.hosts.some((suffix) => hostMatchesPlatform(hostname, suffix))
  );
  if (byHost) return withLogo(byHost);

  const nameText = normalizeLogoText(name);
  if (!nameText) return null;
  const byName = PLATFORM_BRANDS.find((platform) =>
    platform.names.some((alias) => logoRuleMatches(nameText, alias))
  );
  return byName ? withLogo(byName) : null;
}

/**
 * @param {string} name
 * @param {string} host
 */
function looksLikeHost(name, host) {
  const text = String(name || '').trim().toLowerCase();
  if (!text) return true;
  if (host && text === host.toLowerCase()) return true;
  if (/^https?:\/\//i.test(text)) return true;
  return /^[a-z0-9.-]+\.[a-z]{2,}$/i.test(text);
}

/**
 * Use the canonical platform title when the import name is just the site or alias.
 * Keep custom titles such as "My Steam alt" and only apply the logo.
 * @param {string} name
 * @param {string} host
 * @param {{ id: string, label: string, names?: string[] } | null} brand
 */
export function shouldAdoptPlatformName(name, host, brand) {
  if (!brand) return false;
  if (looksLikeHost(name, host)) return true;
  const text = normalizeLogoText(name);
  if (!text) return true;
  if (text === normalizeLogoText(brand.label)) return true;
  const platform = PLATFORM_BRANDS.find((item) => item.id === brand.id);
  return Boolean(platform?.names.some((alias) => normalizeLogoText(alias) === text));
}

function firstHttpUrl(account) {
  const direct = String(account?.websiteUrl || '').trim();
  if (direct) return direct;
  const links = Array.isArray(account?.links) ? account.links : [];
  const http = links.find((link) => /^https?:\/\//i.test(String(link?.url || '')));
  return String(http?.url || '').trim();
}

/**
 * @param {{ gameName?: string, platform?: string, title?: string, websiteUrl?: string, links?: Array<{ url?: string }> }} account
 */
export function platformBrandForAccount(account) {
  if (!account) return null;
  const name = account.gameName || account.platform || account.title || '';
  return resolvePlatformBrand({ name, url: firstHttpUrl(account) });
}
