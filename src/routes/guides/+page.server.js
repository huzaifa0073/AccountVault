import { gameHubList, hubCard, securityGuideList, upcomingGameList } from '$lib/redesign/hubs/index.js';

export const prerender = true;

/** Build-time only: the hub registry stays out of the /guides client bundle. */
export function load() {
  return {
    securityGuides: securityGuideList.map(hubCard),
    gameHubs: [...upcomingGameList, ...gameHubList].map(hubCard)
  };
}
