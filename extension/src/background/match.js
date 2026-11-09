/**
 * Which vault accounts belong to the page the user is on, and what to call a
 * new login saved from it. Pure functions: no chrome.* or network here.
 */
import { resolvePlatform } from '../../../src/app/platform-registry.js';

/** Second-level suffixes where the registrable name sits one label deeper. */
const TWO_PART_SUFFIXES = new Set([
  'co.uk', 'org.uk', 'ac.uk', 'gov.uk', 'me.uk', 'com.au', 'net.au', 'org.au', 'co.nz', 'co.jp', 'ne.jp',
  'co.kr', 'co.in', 'com.br', 'com.mx', 'com.ar', 'com.tr', 'com.sg', 'com.hk', 'com.tw', 'com.cn', 'co.za',
  'com.pl', 'com.ua', 'co.id', 'com.my', 'com.ph', 'com.vn', 'com.sa', 'com.eg', 'co.il', 'com.co', 'com.pe'
]);

/**
 * Domains that share one sign-in. A Gmail account fills accounts.google.com,
 * an Epic account fills fortnite.com, and so on.
 */
const LOGIN_FAMILIES = [
  ['google.com', 'gmail.com', 'youtube.com', 'googlemail.com'],
  ['microsoft.com', 'live.com', 'outlook.com', 'hotmail.com', 'microsoftonline.com', 'office.com', 'xbox.com', 'skype.com', 'minecraft.net'],
  ['epicgames.com', 'fortnite.com', 'unrealengine.com'],
  ['riotgames.com', 'playvalorant.com', 'leagueoflegends.com'],
  ['battle.net', 'blizzard.com'],
  ['steampowered.com', 'steamcommunity.com', 'steamgames.com'],
  ['playstation.com', 'sonyentertainmentnetwork.com'],
  ['ea.com', 'origin.com'],
  ['ubisoft.com', 'ubi.com'],
  ['discord.com', 'discordapp.com'],
  ['x.com', 'twitter.com'],
  ['facebook.com', 'fb.com', 'messenger.com'],
  ['apple.com', 'icloud.com'],
  ['proton.me', 'protonmail.com'],
  ['openai.com', 'chatgpt.com'],
  ['claude.ai', 'anthropic.com']
];

const familyByDomain = new Map();
for (const family of LOGIN_FAMILIES) {
  for (const domain of family) familyByDomain.set(domain, family[0]);
}

/** Lowercase hostname without www., or '' when the input is not a web address. */
export function hostFromUrl(value) {
  const raw = String(value || '').trim();
  if (!raw) return '';
  try {
    const url = new URL(/^[a-z][a-z0-9+.-]*:\/\//i.test(raw) ? raw : `https://${raw}`);
    if (!/^https?:$/.test(url.protocol)) return '';
    return url.hostname.toLowerCase().replace(/^www\./, '');
  } catch {
    return '';
  }
}

/** "accounts.example.co.uk" → "example.co.uk". IP addresses and localhost are kept whole. */
export function registrableDomain(host) {
  const clean = String(host || '').toLowerCase().replace(/^www\./, '').replace(/\.$/, '');
  if (!clean || /^\d+(\.\d+){3}$/.test(clean) || !clean.includes('.')) return clean;
  const labels = clean.split('.');
  const lastTwo = labels.slice(-2).join('.');
  if (labels.length > 2 && TWO_PART_SUFFIXES.has(lastTwo)) return labels.slice(-3).join('.');
  return lastTwo;
}

/** One key per sign-in: the registrable domain, or its login family. */
export function siteKey(host) {
  const domain = registrableDomain(host);
  return familyByDomain.get(domain) || domain;
}

function looksLikeDomain(value) {
  return /^([a-z0-9-]+\.)+[a-z]{2,}$/i.test(String(value || '').trim());
}

/** Every site key an account could sign in to. */
export function accountSiteKeys(account) {
  const keys = new Set();
  const add = (url) => {
    const host = hostFromUrl(url);
    if (host) keys.add(siteKey(host));
  };

  add(account?.websiteUrl);
  for (const link of Array.isArray(account?.links) ? account.links : []) add(link?.url);

  const name = String(account?.gameName || '').trim();
  if (looksLikeDomain(name)) add(name);
  const platform = name ? resolvePlatform(name) : null;
  if (platform) {
    add(platform.domain);
    add(platform.url);
  }
  return keys;
}

/** Accounts that fill this page, best first: exact host, then favourites, then newest. */
export function matchAccounts(accounts, pageUrl) {
  const host = hostFromUrl(pageUrl);
  if (!host) return [];
  const key = siteKey(host);
  const scored = [];
  for (const account of accounts || []) {
    if (!accountSiteKeys(account).has(key)) continue;
    let score = 0;
    if (hostFromUrl(account.websiteUrl) === host) score += 4;
    if (account.favorite) score += 2;
    if (account.password) score += 1;
    scored.push({ account, score, time: Date.parse(account.updatedAt || '') || 0 });
  }
  return scored.sort((a, b) => b.score - a.score || b.time - a.time).map((entry) => entry.account);
}

function titleFromDomain(domain) {
  const name = String(domain || '').split('.')[0] || 'Website';
  return name.charAt(0).toUpperCase() + name.slice(1);
}

/** Name, category and website to use for a new login saved from this page. */
export function platformForUrl(pageUrl) {
  const host = hostFromUrl(pageUrl);
  const platform = host ? resolvePlatform(host) || resolvePlatform(registrableDomain(host)) : null;
  if (platform) {
    return { name: platform.name, category: platform.category || 'Other', websiteUrl: platform.url, host };
  }
  let origin = '';
  try {
    origin = new URL(pageUrl).origin;
  } catch {
    origin = host ? `https://${host}` : '';
  }
  return { name: titleFromDomain(registrableDomain(host)), category: 'Other', websiteUrl: origin, host };
}

/** True when the login on file is the one being typed (username or email, any case). */
export function sameLogin(account, identifier) {
  const wanted = String(identifier || '').trim().toLowerCase();
  if (!wanted) return false;
  return [account?.username, account?.loginEmail, account?.email].some(
    (value) => String(value || '').trim().toLowerCase() === wanted
  );
}

/** The username or email shown for an account in lists. */
export function accountLabel(account) {
  return String(account?.username || account?.loginEmail || account?.email || '').trim();
}
