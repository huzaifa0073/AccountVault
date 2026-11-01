/**
 * Older pages -> the game hub or 2FA guide covering the same game or platform.
 * Paths and labels only, so the how-to, recovery and blog routes that import
 * this stay small. tests/game-hubs.test.mjs checks every target is published.
 */

const fortnite = [
  { href: '/games/fortnite', label: 'Fortnite account security' },
  { href: '/guides/enable-fortnite-2fa', label: 'How to enable 2FA on Fortnite' }
];
const steam = [
  { href: '/guides/enable-steam-guard', label: 'How to enable Steam Guard' },
  { href: '/guides/steam-guard-backup-codes', label: 'Steam Guard backup codes' }
];
const riot = [{ href: '/guides/enable-riot-2fa', label: 'How to enable Riot 2FA' }];
const xbox = [{ href: '/guides/enable-xbox-2fa', label: 'How to enable 2FA on Xbox' }];
const psn = [{ href: '/guides/enable-psn-2fa', label: 'How to enable PlayStation 2-step verification' }];
const battleNet = [{ href: '/guides/set-up-battle-net-authenticator', label: 'Set up the Battle.net Authenticator' }];
const discord = [{ href: '/guides/enable-discord-2fa', label: 'How to enable 2FA on Discord' }];
const minecraft = [{ href: '/games/minecraft', label: 'Minecraft account security' }];
const roblox = [{ href: '/games/roblox', label: 'Roblox account security' }];
const valorant = [{ href: '/games/valorant', label: 'Valorant account security' }];
const league = [{ href: '/games/league-of-legends', label: 'League of Legends account security' }];
const cs2 = [{ href: '/games/counter-strike-2', label: 'Counter-Strike 2 account security' }];
const gta5 = [{ href: '/games/gta-5', label: 'GTA V and GTA Online account security' }];
const gta6 = [{ href: '/games/upcoming/gta-6', label: 'GTA 6 release date and account prep' }];
const cod = [{ href: '/games/call-of-duty', label: 'Call of Duty account security' }];
const apex = [{ href: '/games/apex-legends', label: 'Apex Legends account security' }];
const fc = [{ href: '/games/ea-sports-fc', label: 'EA Sports FC account security' }];
const overwatch = [{ href: '/games/overwatch-2', label: 'Overwatch 2 account security' }];
const genshin = [{ href: '/games/genshin-impact', label: 'Genshin Impact account security' }];
const backupCodes = [{ href: '/guides/back-up-2fa-codes', label: 'Where every platform keeps 2FA backup codes' }];

/** @type {Record<string, { href: string, label: string }[]>} */
export const HUB_LINKS_FOR_PAGE = {
  '/how-to-make-a-fortnite-account': fortnite,
  '/how-to-recover-a-hacked-epic-games-account': fortnite,
  '/fortnite-new-season-account-checklist': fortnite,
  '/how-to-make-a-rocket-league-account': fortnite.slice(1),
  '/how-to-make-a-roblox-account': roblox,
  '/how-to-recover-a-hacked-roblox-account': roblox,
  '/how-to-make-a-minecraft-account': [...minecraft, ...xbox],
  '/how-to-recover-a-hacked-minecraft-account': [...minecraft, ...xbox],
  '/how-to-recover-a-hacked-xbox-account': [...xbox, ...minecraft],
  '/how-to-recover-a-hacked-playstation-account': psn,
  '/how-to-make-a-gta-5-account': gta5,
  '/how-to-make-a-gta-6-account': [...gta6, ...gta5],
  '/can-you-get-gta-6-for-free': gta6,
  '/how-to-make-a-valorant-account': [...valorant, ...riot],
  '/how-to-make-a-league-of-legends-account': [...league, ...riot],
  '/how-to-recover-a-hacked-riot-account': [...riot, ...valorant, ...league],
  '/how-to-make-a-counter-strike-2-account': [...cs2, ...steam.slice(0, 1)],
  '/how-to-recover-a-hacked-steam-account': steam,
  '/lost-steam-guard-authenticator': steam,
  '/how-to-make-a-call-of-duty-account': cod,
  '/how-to-recover-a-hacked-activision-account': cod,
  '/how-to-make-an-apex-legends-account': apex,
  '/how-to-make-an-ea-sports-fc-account': fc,
  '/how-to-recover-a-hacked-ea-account': [...apex, ...fc],
  '/how-to-make-an-overwatch-2-account': [...overwatch, ...battleNet],
  '/how-to-recover-a-hacked-battle-net-account': [...battleNet, ...overwatch],
  '/how-to-make-a-genshin-impact-account': genshin,
  '/how-to-recover-a-hacked-discord-account': discord,
  '/how-to-recover-a-hacked-nintendo-account': backupCodes,
  '/blog/steam-guard-not-sending-code': steam,
  '/blog/steam-account-locked-out': steam,
  '/blog/recover-steam-account-without-email': steam,
  '/blog/epic-games-2fa-loop': fortnite,
  '/blog/epic-games-2fa-email-not-sending': fortnite,
  '/blog/fortnite-account-hacked-skins-gone': fortnite,
  '/blog/fortnite-email-changed-to-rambler-ru': fortnite,
  '/blog/how-to-unlink-epic-account-from-console': fortnite,
  '/blog/roblox-account-hacked-robux-spent': roblox,
  '/blog/minecraft-account-recovery': minecraft,
  '/blog/valorant-account-recovery': [...valorant, ...riot],
  '/blog/psn-account-locked': psn,
  '/blog/battle-net-authenticator-lost-phone': [...battleNet, ...overwatch],
  '/blog/discord-account-hacked-with-2fa-enabled': discord,
  '/blog/discord-alt-account-same-email': discord,
  '/blog/ea-account-hacked-email-changed': [...apex, ...fc],
  '/blog/nintendo-account-2-step-verification-lost-phone': backupCodes
};

/** @param {string} path */
export function hubLinksFor(path) {
  return HUB_LINKS_FOR_PAGE[path] || [];
}
