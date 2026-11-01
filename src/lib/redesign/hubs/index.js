/**
 * Registry for game hubs, platform security guides, and upcoming launches.
 * Each page lives in its own file so a route only ships its own copy.
 * A file that still exports null is not published (no route, no sitemap).
 */
import apexLegends from './games/apex-legends.js';
import callOfDuty from './games/call-of-duty.js';
import counterStrike2 from './games/counter-strike-2.js';
import eaSportsFc from './games/ea-sports-fc.js';
import fortnite from './games/fortnite.js';
import genshinImpact from './games/genshin-impact.js';
import gta5 from './games/gta-5.js';
import leagueOfLegends from './games/league-of-legends.js';
import minecraft from './games/minecraft.js';
import overwatch2 from './games/overwatch-2.js';
import roblox from './games/roblox.js';
import valorant from './games/valorant.js';
import backUp2faCodes from './guides/back-up-2fa-codes.js';
import enableDiscord2fa from './guides/enable-discord-2fa.js';
import enableFortnite2fa from './guides/enable-fortnite-2fa.js';
import enablePsn2fa from './guides/enable-psn-2fa.js';
import enableRiot2fa from './guides/enable-riot-2fa.js';
import enableSteamGuard from './guides/enable-steam-guard.js';
import enableXbox2fa from './guides/enable-xbox-2fa.js';
import setUpBattleNetAuthenticator from './guides/set-up-battle-net-authenticator.js';
import steamGuardBackupCodes from './guides/steam-guard-backup-codes.js';
import gta6 from './upcoming/gta-6.js';

/** Order here is the order on /games: biggest player bases first. */
export const gameHubList = [
  fortnite,
  roblox,
  minecraft,
  gta5,
  valorant,
  leagueOfLegends,
  counterStrike2,
  callOfDuty,
  apexLegends,
  eaSportsFc,
  overwatch2,
  genshinImpact
].filter(Boolean);

export const securityGuideList = [
  enableFortnite2fa,
  enableSteamGuard,
  steamGuardBackupCodes,
  enableXbox2fa,
  enablePsn2fa,
  enableRiot2fa,
  setUpBattleNetAuthenticator,
  enableDiscord2fa,
  backUp2faCodes
].filter(Boolean);

export const upcomingGameList = [gta6].filter(Boolean);

/** Every published page in this family. */
export const hubPages = [...upcomingGameList, ...gameHubList, ...securityGuideList];

export const hubPagesByPath = Object.fromEntries(hubPages.map((page) => [page.path, page]));

/** @param {{ path: string, kicker?: string, title: string, cardBlurb?: string, description: string }} page */
export function hubCard(page) {
  return {
    href: page.path,
    title: page.cardTitle || page.kicker || page.title,
    body: page.cardBlurb || page.description
  };
}
