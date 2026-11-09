/** New-account credentials, built with the same generators as the free tools on loginscout.com. */
import { generateUsernames } from '../../../src/lib/free-tools/usernames.js';
import { generatePassword } from '../../../src/lib/free-tools/password.js';

/** Username rule sets from the free username tool, by LoginScout platform name. */
const USERNAME_RULES_BY_PLATFORM = {
  Roblox: 'roblox',
  Fortnite: 'fortnite',
  'Epic Games': 'fortnite',
  Xbox: 'xbox',
  Microsoft: 'xbox',
  PlayStation: 'playstation',
  Discord: 'discord',
  Minecraft: 'minecraft',
  Twitch: 'twitch'
};

const VIBES = ['sweaty', 'scifi', 'fantasy', 'dark'];

function clampLength(preferred, { min = 0, max = 0 } = {}) {
  let length = preferred;
  if (max > 0) length = Math.min(length, max);
  if (min > 0) length = Math.max(length, min);
  return length;
}

/**
 * @param {{ platformName?: string, passwordMin?: number, passwordMax?: number, usernameMax?: number }} options
 */
export function generateCredentials({ platformName = '', passwordMin = 0, passwordMax = 0, usernameMax = 0 } = {}) {
  const rules = USERNAME_RULES_BY_PLATFORM[platformName] || 'any';
  const vibe = VIBES[Math.floor(Math.random() * VIBES.length)];
  const names = generateUsernames({ platform: rules, vibe, numbers: true, count: 8 });
  const username =
    names.find((name) => !usernameMax || name.length <= usernameMax) ||
    names[0] ||
    `scout${Math.floor(1000 + Math.random() * 9000)}`;

  const length = clampLength(18, { min: passwordMin, max: passwordMax });
  const password = generatePassword({ length, lower: true, upper: true, digits: true, symbols: length >= 10 });
  return { username: usernameMax ? username.slice(0, usernameMax) : username, password };
}
