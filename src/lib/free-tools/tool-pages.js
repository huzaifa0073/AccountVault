/**
 * Free no-signup tools. One entry per indexable URL; the sitemap, the
 * /free-tools hub, the footer, the homepage, and llms.txt all read this list.
 * Each URL owns one search intent. Do not add near-copies of these pages.
 */

export const FREE_TOOLS_HUB = {
  path: '/free-tools',
  name: 'Free tools',
  metaTitle: 'Free Security Tools for Gamers, No Signup | LoginScout',
  description:
    'Free password generator, strength checker, 2FA code generator, AI username generator, and temp mail for gamers. No signup, and passwords stay in your browser.',
  lastmod: '2026-10-05'
};

/**
 * @typedef {{
 *   path: string,
 *   name: string,
 *   short: string,
 *   metaTitle: string,
 *   description: string,
 *   category: 'SecurityApplication' | 'UtilitiesApplication' | 'CommunicationApplication',
 *   lastmod: string,
 *   family: 'security' | 'username' | 'mail'
 * }} ToolPage
 */

/** @type {ToolPage[]} */
export const toolPages = [
  {
    path: '/password-generator',
    name: 'Password generator',
    short: 'Random 12, 16, or 20-character passwords and easy-to-type passphrases.',
    metaTitle: 'Strong Password Generator: 12, 16, or 20 Characters | LoginScout',
    description:
      'Free strong password generator. Make random 12, 16, or 20-character passwords or easy-to-type passphrases in your browser. Nothing is sent or saved.',
    category: 'SecurityApplication',
    lastmod: '2026-09-25',
    family: 'security'
  },
  {
    path: '/password-strength-checker',
    name: 'Password strength checker',
    short: 'See how long a password would take to crack and whether it has leaked.',
    metaTitle: 'Password Strength Checker: How Long to Crack It? | LoginScout',
    description:
      'See how long your password would take to crack, scored the way modern AI-trained guessers attack. Runs in your browser; nothing you type is sent.',
    category: 'SecurityApplication',
    lastmod: '2026-09-25',
    family: 'security'
  },
  {
    path: '/2fa-code-generator',
    name: '2FA code generator',
    short: 'Paste a setup key and get the current authenticator code.',
    metaTitle: '2FA Code Generator: Online TOTP Authenticator | LoginScout',
    description:
      'Paste a 2FA setup key and get the current 6-digit authenticator code. A free online TOTP generator that runs in your browser and never stores your key.',
    category: 'SecurityApplication',
    lastmod: '2026-09-25',
    family: 'security'
  },
  {
    path: '/username-generator',
    name: 'AI username generator',
    short: 'Describe a vibe and get AI names that fit Roblox, Fortnite, Xbox, PSN, and Discord rules.',
    metaTitle: 'AI Username Generator for Gamers: Names That Fit | LoginScout',
    description:
      'Describe a vibe and get AI username ideas that fit Roblox, Fortnite, Xbox, PlayStation, Discord, and Minecraft rules, or grab instant ideas. Free, no signup.',
    category: 'UtilitiesApplication',
    lastmod: '2026-09-25',
    family: 'username'
  },
  {
    path: '/roblox-username-generator',
    name: 'Roblox username generator',
    short: 'Roblox names with 3–20 characters and at most one underscore.',
    metaTitle: 'Roblox Username Generator with AI: Names That Fit | LoginScout',
    description:
      'Roblox username ideas from AI or instant word lists, all within the rules: 3–20 characters, letters, numbers, one underscore. Short, aesthetic, and funny.',
    category: 'UtilitiesApplication',
    lastmod: '2026-09-25',
    family: 'username'
  },
  {
    path: '/fortnite-name-generator',
    name: 'Fortnite name generator',
    short: 'Sweaty, funny, and clean Epic display names of 3–16 characters.',
    metaTitle: 'Fortnite Name Generator with AI: Sweaty and Funny Names | LoginScout',
    description:
      'Describe a vibe and get sweaty, funny, or clean Fortnite names from AI, all within Epic’s 3–16 character display name rules. Add your name and copy.',
    category: 'UtilitiesApplication',
    lastmod: '2026-09-25',
    family: 'username'
  },
  {
    path: '/gamertag-generator',
    name: 'AI gamertag generator',
    short: 'AI gamertags for Xbox (up to 12 characters) and PSN IDs (3–16).',
    metaTitle: 'AI Gamertag Generator for Xbox and PS5: Names That Fit | LoginScout',
    description:
      'AI gamertag ideas that fit the rules: up to 12 characters on Xbox, 3–16 on PlayStation. Describe a vibe or pick a style, add your name, and copy.',
    category: 'UtilitiesApplication',
    lastmod: '2026-09-25',
    family: 'username'
  },
  {
    path: '/discord-username-generator',
    name: 'Discord username generator',
    short: 'Unique Discord usernames: 2–32 lowercase letters, numbers, underscores, periods.',
    metaTitle: 'Discord Username Generator with AI: Unique Handles That Fit | LoginScout',
    description:
      'Free Discord username ideas from AI or instant lists. Every handle is 2–32 characters, lowercase, with periods and underscores — not a display name.',
    category: 'UtilitiesApplication',
    lastmod: '2026-10-05',
    family: 'username'
  },
  {
    path: '/minecraft-username-generator',
    name: 'Minecraft username generator',
    short: 'Java Edition names of 3–16 letters, numbers, and underscores.',
    metaTitle: 'Minecraft Username Generator with AI: Java Names That Fit | LoginScout',
    description:
      'Minecraft Java username ideas from AI or instant lists, all within 3–16 letters, numbers, and underscores. Bedrock uses a different Xbox gamertag.',
    category: 'UtilitiesApplication',
    lastmod: '2026-10-05',
    family: 'username'
  }
];

/** The no-signup temp mail tool predates this list but belongs in the hub. */
export const freeTempMailTool = {
  path: '/free-temp-mail',
  name: 'Free temp mail',
  short: 'A disposable inbox for one verification code. No signup.'
};

/** Every tool for hubs and link lists, temp mail included. */
export const allFreeTools = [...toolPages.slice(0, 3), freeTempMailTool, ...toolPages.slice(3)];

/**
 * Link-preview image for a tool page or the hub (static/og/<slug>.jpg,
 * rendered by scripts/render-og-images.mjs).
 * @param {string} path
 */
export function ogImageFor(path) {
  return `/og${path}.jpg`;
}

/** @param {string} path */
export function toolPage(path) {
  const page = toolPages.find((item) => item.path === path);
  if (!page) throw new Error(`Unknown tool page ${path}`);
  return page;
}

/**
 * Other tools to link from a tool page, same family first.
 * @param {string} path
 */
export function relatedTools(path) {
  const current = toolPages.find((item) => item.path === path);
  const others = allFreeTools.filter((item) => item.path !== path);
  if (!current) return others;
  const family = /** @param {{ path: string }} item */ (item) => toolPages.find((t) => t.path === item.path)?.family;
  return [...others.filter((item) => family(item) === current.family), ...others.filter((item) => family(item) !== current.family)];
}
