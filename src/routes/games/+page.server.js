import { gameHubList, hubCard, securityGuideList, upcomingGameList } from '$lib/redesign/hubs/index.js';

export const prerender = true;

/**
 * Runs at build time only, so the /games page ships the card text, not every
 * hub's full copy.
 */
export function load() {
  return {
    upcoming: upcomingGameList.map(hubCard),
    games: gameHubList.map((page) => ({ ...hubCard(page), publisher: page.publisher || '' })),
    guides: securityGuideList.map(hubCard)
  };
}
