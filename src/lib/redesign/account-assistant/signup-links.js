import { canonicalPlatformUrl, resolvePlatform } from '../../../app/platform-registry.js';

/** Official signup pages. Home URLs are not enough when a dedicated create-account path exists. */
const SIGNUP_BY_NAME = Object.freeze({
  roblox: 'https://www.roblox.com/CreateAccount',
  fortnite: 'https://www.epicgames.com/id/register',
  'epic games': 'https://www.epicgames.com/id/register',
  steam: 'https://store.steampowered.com/join/',
  discord: 'https://discord.com/register',
  minecraft: 'https://www.minecraft.net/en-us/login',
  xbox: 'https://www.xbox.com/en-US/live',
  playstation: 'https://id.sonyentertainmentnetwork.com/signin/#/createaccount',
  twitch: 'https://www.twitch.tv/signup',
  riot: 'https://auth.riotgames.com/login#/create-account',
  'league of legends': 'https://auth.riotgames.com/login#/create-account',
  valorant: 'https://auth.riotgames.com/login#/create-account'
});

function keyOf(value) {
  return String(value || '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

/** Official signup URL for a platform name, falling back to the registry website. */
export function officialSignupUrl(platformName) {
  const key = keyOf(platformName);
  if (SIGNUP_BY_NAME[key]) return SIGNUP_BY_NAME[key];
  const resolved = resolvePlatform(platformName);
  if (resolved) {
    const resolvedKey = keyOf(resolved.name);
    if (SIGNUP_BY_NAME[resolvedKey]) return SIGNUP_BY_NAME[resolvedKey];
  }
  return canonicalPlatformUrl(platformName) || '';
}
