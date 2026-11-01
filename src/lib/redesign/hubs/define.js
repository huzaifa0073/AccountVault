/**
 * Game security hubs (/games/<game>), platform 2FA guides (/guides/<slug>),
 * and upcoming-launch pages (/games/upcoming/<game>). KeywordLanding renders
 * all three.
 *
 * Rules for every page built with these helpers (tests/game-hubs.test.mjs
 * enforces most of them):
 * - Facts come from the platform's own help pages. Each one used is listed in
 *   `sources`, and `reviewed` is the date someone last checked them.
 * - No invented numbers, dates, prices or features. If an official page does
 *   not say it, the page does not say it either.
 * - Content is specific to the game or platform. Nothing is a name-swap of
 *   another page.
 * - LoginScout stores logins people own. It never creates, sells, generates,
 *   or recovers platform accounts, and pages must not suggest it does.
 * - House style: plain words, short sentences, no em dashes.
 */

/** First publish date for this family of pages. */
export const HUBS_PUBLISHED = '2026-11-01';

const IMAGE = '/blog/organize-gaming-logins.jpg';
const OG_IMAGE = '/og/loginscout.jpg';

/**
 * Domains we accept as official sources. Add a domain only when it belongs to
 * the platform or publisher itself.
 */
export const OFFICIAL_SOURCE_HOSTS = [
  'epicgames.com',
  'fortnite.com',
  'unrealengine.com',
  'steampowered.com',
  'steamcommunity.com',
  'valvesoftware.com',
  'counter-strike.net',
  'riotgames.com',
  'playvalorant.com',
  'leagueoflegends.com',
  'microsoft.com',
  'live.com',
  'xbox.com',
  'minecraft.net',
  'playstation.com',
  'sony.com',
  'sie.com',
  'blizzard.com',
  'battle.net',
  'activision.com',
  'callofduty.com',
  'ea.com',
  'rockstargames.com',
  'take2games.com',
  'roblox.com',
  'discord.com',
  'hoyoverse.com',
  'hoyolab.com',
  'mihoyo.com',
  'nintendo.com',
  'ubisoft.com',
  'netease.com',
  'marvelrivals.com',
  'playoverwatch.com',
  'overwatch.blizzard.com'
];

/** @param {string} href */
export function isOfficialSource(href) {
  try {
    const url = new URL(href);
    if (url.protocol !== 'https:') return false;
    const host = url.hostname.toLowerCase();
    return OFFICIAL_SOURCE_HOSTS.some((domain) => host === domain || host.endsWith(`.${domain}`));
  } catch {
    return false;
  }
}

/**
 * Shared shape for all three page kinds.
 * @param {Record<string, any>} page
 * @param {{ href: string, name: string }[]} breadcrumbs
 */
function base(page, breadcrumbs) {
  return {
    published: HUBS_PUBLISHED,
    primaryCta: 'Create a free vault',
    primaryHref: '/signup',
    secondaryCta: 'Gaming password manager',
    secondaryHref: '/gaming-password-manager',
    image: IMAGE,
    ogImage: OG_IMAGE,
    breadcrumbs,
    ...page,
    howTo: page.howTo || { name: page.stepsHeading, description: page.description }
  };
}

/**
 * /games/<slug>: one game's account security in one place.
 * @param {Record<string, any>} page
 */
export function defineGameHub(page) {
  return {
    kind: 'game-hub',
    ...base(page, [
      { href: '/', name: 'Home' },
      { href: '/games', name: 'Games' },
      { href: page.path, name: page.game }
    ]),
    about: page.about || {
      '@type': 'VideoGame',
      name: page.game,
      ...(page.publisher ? { publisher: { '@type': 'Organization', name: page.publisher } } : {})
    }
  };
}

/**
 * /guides/<slug>: turning on 2FA or handling backup codes on one platform.
 * @param {Record<string, any>} page
 */
export function defineSecurityGuide(page) {
  return {
    kind: 'security-guide',
    ...base(page, [
      { href: '/', name: 'Home' },
      { href: '/guides', name: 'Guides' },
      { href: page.path, name: page.kicker }
    ])
  };
}

/**
 * /games/upcoming/<slug>: what is officially confirmed about a launch, and how
 * to get accounts ready. Update `reviewed` and the facts whenever news drops.
 * @param {Record<string, any>} page
 */
export function defineUpcomingGame(page) {
  return {
    kind: 'upcoming-game',
    ...base(page, [
      { href: '/', name: 'Home' },
      { href: '/games', name: 'Games' },
      { href: page.path, name: page.game }
    ]),
    about: page.about || { '@type': 'VideoGame', name: page.game }
  };
}

/** @param {string} iso */
export function formatReviewedDate(iso) {
  const [year, month, day] = String(iso || '').split('-').map(Number);
  if (!year || !month || !day) return '';
  return new Date(Date.UTC(year, month - 1, day)).toLocaleDateString('en-US', {
    month: 'long',
    day: 'numeric',
    year: 'numeric',
    timeZone: 'UTC'
  });
}
