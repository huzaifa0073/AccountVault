/**
 * Central platform registry: canonical name, aliases, official website, and
 * the preferred logo source. catalog.js derives `automaticLogoRules` (used by
 * logos, platform suggestions, and the chat account-draft parser) from this
 * list, and the Add/Edit account form uses `resolvePlatform` for detection.
 *
 * Logo priority for a detected platform:
 *   1. local/curated asset or simple-icons mark (this file / catalog.js)
 *   2. the official website's own icon, discovered from `url` (website-logo API)
 *   3. generic fallback tile
 *
 * `ambiguousName` marks brands whose bare name is an everyday word; the chat
 * parser ignores the bare name for those, but the platform field still matches it.
 */
import {
  si1password,
  siActivision,
  siAirbnb,
  siAliexpress,
  siApple,
  siApplemusic,
  siAsana,
  siBinance,
  siBitbucket,
  siBitwarden,
  siBluesky,
  siBox,
  siCashapp,
  siChessdotcom,
  siClaude,
  siCloudflare,
  siCoinbase,
  siCounterstrike,
  siCrunchyroll,
  siCurseforge,
  siDeezer,
  siDiscord,
  siDoordash,
  siDota2,
  siDropbox,
  siDuolingo,
  siEa,
  siEbay,
  siEpicgames,
  siEtsy,
  siExpressvpn,
  siFacebook,
  siFaceit,
  siFigma,
  siGithub,
  siGitlab,
  siGmail,
  siGogdotcom,
  siGoogle,
  siGoogledrive,
  siHbo,
  siHumblebundle,
  siIcloud,
  siInstagram,
  siItchdotio,
  siKick,
  siKlarna,
  siLastpass,
  siLeagueoflegends,
  siLichess,
  siLine,
  siMastodon,
  siMega,
  siMessenger,
  siMullvad,
  siNetflix,
  siNordvpn,
  siNotion,
  siNpm,
  siPaypal,
  siPinterest,
  siPrivateinternetaccess,
  siProtonmail,
  siProtonvpn,
  siPubg,
  siQuora,
  siReddit,
  siRevolut,
  siRiotgames,
  siRobinhood,
  siRockstargames,
  siShopify,
  siSignal,
  siSnapchat,
  siSoundcloud,
  siSpotify,
  siStripe,
  siSurfshark,
  siTarget,
  siTelegram,
  siThreads,
  siTidal,
  siTiktok,
  siTrello,
  siTumblr,
  siTwitch,
  siUber,
  siUbereats,
  siUbisoft,
  siVenmo,
  siVercel,
  siViber,
  siWechat,
  siWhatsapp,
  siWise,
  siX,
  siYoutube,
  siZoho,
  siZoom
} from 'simple-icons';

/**
 * @typedef {object} PlatformEntry
 * @property {string} name            canonical display name
 * @property {string[]} [aliases]     extra names people type
 * @property {string} [url]           official website, used as the canonical Website URL
 * @property {string} [domain]        display domain when it differs from the url host
 * @property {string} [category]      matches categoryOptions values
 * @property {string} [logo]          local/curated asset path
 * @property {{ path: string, hex?: string }} [icon]  simple-icons mark
 * @property {string} [color]         override fill for the simple-icons mark
 * @property {boolean} [ambiguousName]
 */

/** @type {PlatformEntry[]} */
export const PLATFORMS = [
  // Email
  {
    name: 'Outlook',
    aliases: ['microsoft outlook', 'hotmail', 'live mail', 'windows live mail', 'msn mail', 'outlook com', 'hotmail com', 'live com'],
    url: 'https://outlook.live.com/',
    domain: 'outlook.com',
    category: 'Email'
  },
  { name: 'Gmail', aliases: ['google mail', 'gmail com'], url: 'https://mail.google.com/', domain: 'gmail.com', icon: siGmail, category: 'Email' },
  { name: 'Yahoo Mail', aliases: ['yahoo', 'ymail', 'yahoo com'], url: 'https://mail.yahoo.com/', domain: 'yahoo.com', category: 'Email' },
  { name: 'Proton Mail', aliases: ['protonmail', 'proton'], url: 'https://mail.proton.me/', domain: 'proton.me', icon: siProtonmail, category: 'Email' },
  { name: 'iCloud', aliases: ['icloud mail', 'icloud com'], url: 'https://www.icloud.com/', icon: siIcloud, color: 'var(--text)', category: 'Email' },
  { name: 'AOL Mail', aliases: ['aol'], url: 'https://mail.aol.com/', domain: 'aol.com', category: 'Email' },
  { name: 'GMX', aliases: ['gmx mail'], url: 'https://www.gmx.com/', category: 'Email' },
  { name: 'Tuta', aliases: ['tutanota', 'tuta mail'], url: 'https://tuta.com/', category: 'Email' },
  { name: 'Zoho', aliases: ['zoho mail'], url: 'https://www.zoho.com/', icon: siZoho, category: 'Email' },

  // Microsoft
  {
    name: 'Microsoft',
    aliases: ['microsoft account', 'ms account', 'office', 'office 365', 'microsoft 365', 'microsoft office', 'msft'],
    url: 'https://account.microsoft.com/',
    domain: 'microsoft.com',
    logo: '/brands/microsoft.svg',
    category: 'Work'
  },
  { name: 'Microsoft Teams', aliases: ['ms teams'], url: 'https://teams.microsoft.com/', category: 'Work' },
  { name: 'OneDrive', aliases: ['microsoft onedrive', 'one drive'], url: 'https://onedrive.live.com/', domain: 'onedrive.com', category: 'Work' },
  { name: 'Skype', url: 'https://www.skype.com/', category: 'Social' },

  // AI
  { name: 'ChatGPT', aliases: ['chat gpt', 'chatgpt com'], url: 'https://chatgpt.com/', category: 'Work' },
  { name: 'OpenAI', aliases: ['open ai', 'openai platform'], url: 'https://openai.com/', category: 'Work' },
  { name: 'Claude', aliases: ['claude ai', 'anthropic'], url: 'https://claude.ai/', icon: siClaude, category: 'Work' },
  { name: 'Gemini', aliases: ['google gemini'], url: 'https://gemini.google.com/', category: 'Work' },
  { name: 'Perplexity', aliases: ['perplexity ai'], url: 'https://www.perplexity.ai/', category: 'Work' },

  // Communication & social
  { name: 'Discord', url: 'https://discord.com/', icon: siDiscord, category: 'Social' },
  { name: 'Slack', url: 'https://slack.com/', category: 'Work' },
  { name: 'WhatsApp', aliases: ['whats app'], url: 'https://www.whatsapp.com/', icon: siWhatsapp, category: 'Social' },
  { name: 'Messenger', aliases: ['facebook messenger'], url: 'https://www.messenger.com/', icon: siMessenger, category: 'Social' },
  { name: 'Telegram', url: 'https://telegram.org/', icon: siTelegram, category: 'Social' },
  { name: 'Signal', url: 'https://signal.org/', icon: siSignal, category: 'Social' },
  { name: 'Zoom', aliases: ['zoom us'], url: 'https://zoom.us/', icon: siZoom, category: 'Work' },
  { name: 'Viber', url: 'https://www.viber.com/', icon: siViber, category: 'Social' },
  { name: 'LINE', aliases: ['line app', 'line messenger'], url: 'https://line.me/', icon: siLine, category: 'Social', ambiguousName: true },
  { name: 'WeChat', aliases: ['we chat'], url: 'https://www.wechat.com/', icon: siWechat, category: 'Social' },
  { name: 'Facebook', aliases: ['fb', 'meta'], url: 'https://www.facebook.com/', icon: siFacebook, category: 'Social' },
  { name: 'Instagram', aliases: ['insta', 'ig'], url: 'https://www.instagram.com/', icon: siInstagram, category: 'Social' },
  { name: 'X', aliases: ['twitter', 'twitter x', 'x com', 'x twitter'], url: 'https://x.com/', icon: siX, color: 'var(--text)', category: 'Social' },
  { name: 'Threads', url: 'https://www.threads.net/', icon: siThreads, color: 'var(--text)', category: 'Social' },
  { name: 'Bluesky', aliases: ['bsky'], url: 'https://bsky.app/', icon: siBluesky, category: 'Social' },
  { name: 'Mastodon', url: 'https://joinmastodon.org/', icon: siMastodon, category: 'Social' },
  { name: 'Reddit', url: 'https://www.reddit.com/', icon: siReddit, category: 'Social' },
  { name: 'TikTok', aliases: ['tik tok'], url: 'https://www.tiktok.com/', icon: siTiktok, category: 'Social' },
  { name: 'Snapchat', aliases: ['snap'], url: 'https://www.snapchat.com/', icon: siSnapchat, category: 'Social' },
  { name: 'Pinterest', url: 'https://www.pinterest.com/', icon: siPinterest, category: 'Social' },
  { name: 'Tumblr', url: 'https://www.tumblr.com/', icon: siTumblr, category: 'Social' },
  { name: 'Quora', url: 'https://www.quora.com/', icon: siQuora, category: 'Social' },
  { name: 'LinkedIn', aliases: ['linked in'], url: 'https://www.linkedin.com/', category: 'Social' },
  { name: 'YouTube', aliases: ['you tube', 'yt'], url: 'https://www.youtube.com/', icon: siYoutube, category: 'Social' },
  { name: 'Twitch', url: 'https://www.twitch.tv/', icon: siTwitch, category: 'Social' },
  { name: 'Kick', aliases: ['kick com'], url: 'https://kick.com/', icon: siKick, category: 'Social', ambiguousName: true },

  // Streaming & music
  { name: 'Netflix', url: 'https://www.netflix.com/', icon: siNetflix, category: 'VPN' },
  { name: 'Spotify', url: 'https://open.spotify.com/', domain: 'spotify.com', icon: siSpotify, category: 'VPN' },
  { name: 'Disney+', aliases: ['disney plus', 'disneyplus'], url: 'https://www.disneyplus.com/', category: 'VPN' },
  { name: 'Prime Video', aliases: ['amazon prime video', 'amazon prime', 'primevideo'], url: 'https://www.primevideo.com/', category: 'VPN' },
  { name: 'Hulu', url: 'https://www.hulu.com/', category: 'VPN' },
  { name: 'HBO Max', aliases: ['hbo', 'max com'], url: 'https://www.max.com/', icon: siHbo, color: 'var(--text)', category: 'VPN' },
  { name: 'Crunchyroll', url: 'https://www.crunchyroll.com/', icon: siCrunchyroll, category: 'VPN' },
  { name: 'Apple Music', url: 'https://music.apple.com/', icon: siApplemusic, category: 'VPN' },
  { name: 'SoundCloud', aliases: ['sound cloud'], url: 'https://soundcloud.com/', icon: siSoundcloud, category: 'VPN' },
  { name: 'Deezer', url: 'https://www.deezer.com/', icon: siDeezer, category: 'VPN' },
  { name: 'Tidal', url: 'https://tidal.com/', icon: siTidal, color: 'var(--text)', category: 'VPN' },

  // Shopping & services
  { name: 'Amazon', aliases: ['amazon com', 'amazon account'], url: 'https://www.amazon.com/', category: 'Shopping' },
  { name: 'eBay', url: 'https://www.ebay.com/', icon: siEbay, category: 'Shopping' },
  { name: 'Etsy', url: 'https://www.etsy.com/', icon: siEtsy, category: 'Shopping' },
  { name: 'Shopify', url: 'https://www.shopify.com/', icon: siShopify, category: 'Shopping' },
  { name: 'AliExpress', aliases: ['ali express'], url: 'https://www.aliexpress.com/', icon: siAliexpress, category: 'Shopping' },
  { name: 'Walmart', url: 'https://www.walmart.com/', category: 'Shopping' },
  { name: 'Target', aliases: ['target com'], url: 'https://www.target.com/', icon: siTarget, category: 'Shopping', ambiguousName: true },
  { name: 'Best Buy', aliases: ['bestbuy'], url: 'https://www.bestbuy.com/', category: 'Shopping' },
  { name: 'Uber', url: 'https://www.uber.com/', icon: siUber, color: 'var(--text)', category: 'Shopping' },
  { name: 'Uber Eats', aliases: ['ubereats'], url: 'https://www.ubereats.com/', icon: siUbereats, category: 'Shopping' },
  { name: 'DoorDash', aliases: ['door dash'], url: 'https://www.doordash.com/', icon: siDoordash, category: 'Shopping' },
  { name: 'Airbnb', url: 'https://www.airbnb.com/', icon: siAirbnb, category: 'Shopping' },

  // Finance & payments
  { name: 'PayPal', aliases: ['pay pal'], url: 'https://www.paypal.com/', icon: siPaypal, category: 'Shopping' },
  { name: 'Stripe', url: 'https://dashboard.stripe.com/', domain: 'stripe.com', icon: siStripe, category: 'Work' },
  { name: 'Venmo', url: 'https://venmo.com/', icon: siVenmo, category: 'Shopping' },
  { name: 'Cash App', aliases: ['cashapp'], url: 'https://cash.app/', icon: siCashapp, category: 'Shopping' },
  { name: 'Revolut', url: 'https://www.revolut.com/', icon: siRevolut, color: 'var(--text)', category: 'Shopping' },
  { name: 'Wise', aliases: ['transferwise', 'wise com'], url: 'https://wise.com/', icon: siWise, category: 'Shopping', ambiguousName: true },
  { name: 'Klarna', url: 'https://www.klarna.com/', icon: siKlarna, category: 'Shopping' },
  { name: 'Coinbase', url: 'https://www.coinbase.com/', icon: siCoinbase, category: 'Shopping' },
  { name: 'Binance', url: 'https://www.binance.com/', icon: siBinance, category: 'Shopping' },
  { name: 'Kraken', aliases: ['kraken exchange'], url: 'https://www.kraken.com/', category: 'Shopping', ambiguousName: true },
  { name: 'Robinhood', url: 'https://robinhood.com/', icon: siRobinhood, category: 'Shopping' },

  // Productivity & developer tools
  { name: 'Google', aliases: ['google account'], url: 'https://myaccount.google.com/', domain: 'google.com', icon: siGoogle, category: 'Work' },
  { name: 'Google Drive', aliases: ['googledrive'], url: 'https://drive.google.com/', icon: siGoogledrive, category: 'Work' },
  { name: 'Apple', aliases: ['apple id', 'apple account'], url: 'https://account.apple.com/', domain: 'apple.com', icon: siApple, color: 'var(--text)', category: 'Work' },
  { name: 'Dropbox', url: 'https://www.dropbox.com/', icon: siDropbox, category: 'Work' },
  { name: 'Box', aliases: ['box com', 'box drive'], url: 'https://www.box.com/', icon: siBox, category: 'Work', ambiguousName: true },
  { name: 'MEGA', aliases: ['mega nz', 'mega io'], url: 'https://mega.io/', icon: siMega, category: 'Work', ambiguousName: true },
  { name: 'Notion', url: 'https://www.notion.so/', icon: siNotion, color: 'var(--text)', category: 'Work' },
  { name: 'Trello', url: 'https://trello.com/', icon: siTrello, category: 'Work' },
  { name: 'Asana', url: 'https://app.asana.com/', domain: 'asana.com', icon: siAsana, category: 'Work' },
  { name: 'Figma', url: 'https://www.figma.com/', icon: siFigma, category: 'Work' },
  { name: 'Canva', url: 'https://www.canva.com/', category: 'Work' },
  { name: 'Adobe', aliases: ['adobe account', 'creative cloud'], url: 'https://account.adobe.com/', domain: 'adobe.com', category: 'Work' },
  { name: 'Duolingo', url: 'https://www.duolingo.com/', icon: siDuolingo, category: 'Other' },
  { name: 'GitHub', aliases: ['git hub'], url: 'https://github.com/', icon: siGithub, color: 'var(--text)', category: 'Work' },
  { name: 'GitLab', url: 'https://gitlab.com/', icon: siGitlab, category: 'Work' },
  { name: 'Bitbucket', url: 'https://bitbucket.org/', icon: siBitbucket, category: 'Work' },
  { name: 'Vercel', url: 'https://vercel.com/', icon: siVercel, color: 'var(--text)', category: 'Work' },
  { name: 'Cloudflare', url: 'https://dash.cloudflare.com/', domain: 'cloudflare.com', icon: siCloudflare, category: 'Work' },
  { name: 'npm', aliases: ['npmjs'], url: 'https://www.npmjs.com/', icon: siNpm, category: 'Work', ambiguousName: true },

  // Password managers & VPNs
  { name: 'Bitwarden', url: 'https://vault.bitwarden.com/', domain: 'bitwarden.com', icon: siBitwarden, category: 'Work' },
  { name: '1Password', aliases: ['one password'], url: 'https://1password.com/', icon: si1password, color: 'var(--text)', category: 'Work' },
  { name: 'LastPass', aliases: ['last pass'], url: 'https://www.lastpass.com/', icon: siLastpass, category: 'Work' },
  { name: 'NordVPN', aliases: ['nord vpn'], url: 'https://nordvpn.com/', icon: siNordvpn, category: 'VPN' },
  { name: 'Proton VPN', aliases: ['protonvpn'], url: 'https://protonvpn.com/', icon: siProtonvpn, category: 'VPN' },
  { name: 'Surfshark', url: 'https://surfshark.com/', icon: siSurfshark, category: 'VPN' },
  { name: 'ExpressVPN', aliases: ['express vpn'], url: 'https://www.expressvpn.com/', icon: siExpressvpn, category: 'VPN' },
  { name: 'Mullvad', aliases: ['mullvad vpn'], url: 'https://mullvad.net/', icon: siMullvad, category: 'VPN' },
  { name: 'Private Internet Access', aliases: ['pia', 'pia vpn'], url: 'https://www.privateinternetaccess.com/', icon: siPrivateinternetaccess, category: 'VPN' },

  // Gaming (logos for launchers/games with local assets come from catalog.js / gameLogos.js)
  { name: 'Steam', aliases: ['steam account', 'steampowered'], url: 'https://store.steampowered.com/', domain: 'steampowered.com', category: 'Gaming' },
  { name: 'Epic Games', aliases: ['epicgames', 'epic games store', 'epic'], url: 'https://www.epicgames.com/', icon: siEpicgames, color: 'var(--text)', category: 'Gaming' },
  { name: 'Fortnite', url: 'https://www.fortnite.com/', category: 'Gaming' },
  { name: 'Rocket League', url: 'https://www.rocketleague.com/', category: 'Gaming' },
  { name: 'Minecraft', aliases: ['minecraft java', 'minecraft bedrock'], url: 'https://www.minecraft.net/', category: 'Gaming' },
  { name: 'Roblox', url: 'https://www.roblox.com/', category: 'Gaming' },
  { name: 'Valorant', url: 'https://playvalorant.com/', category: 'Gaming' },
  { name: 'Riot Games', aliases: ['riotgames', 'riot', 'riot account'], url: 'https://account.riotgames.com/', domain: 'riotgames.com', icon: siRiotgames, category: 'Gaming' },
  { name: 'League of Legends', aliases: ['leagueoflegends', 'lol'], url: 'https://www.leagueoflegends.com/', icon: siLeagueoflegends, category: 'Gaming' },
  { name: 'Battle.net', aliases: ['battlenet', 'battle net', 'blizzard'], url: 'https://account.battle.net/', domain: 'battle.net', category: 'Gaming' },
  { name: 'Xbox', aliases: ['xbox live', 'xbox account'], url: 'https://www.xbox.com/', category: 'Gaming' },
  { name: 'PlayStation', aliases: ['psn', 'playstation network', 'ps5', 'ps4'], url: 'https://www.playstation.com/', category: 'Gaming' },
  { name: 'Nintendo', aliases: ['nintendo account', 'nintendo switch'], url: 'https://accounts.nintendo.com/', domain: 'nintendo.com', category: 'Gaming' },
  { name: 'EA', aliases: ['electronic arts', 'ea games', 'ea app', 'origin'], url: 'https://www.ea.com/', icon: siEa, category: 'Gaming' },
  {
    name: 'Battlefield',
    aliases: ['battlefield 6', 'battlefield 2042', 'bf6', 'bf 6'],
    url: 'https://www.ea.com/games/battlefield',
    domain: 'ea.com',
    logo: '/brands/battlefield.svg',
    category: 'Gaming'
  },
  { name: 'Apex Legends', aliases: ['apex'], url: 'https://www.ea.com/games/apex-legends', domain: 'ea.com', category: 'Gaming' },
  { name: 'Ubisoft', aliases: ['ubisoft connect', 'uplay'], url: 'https://www.ubisoft.com/', icon: siUbisoft, category: 'Gaming' },
  { name: 'Rockstar Games', aliases: ['rockstar', 'social club', 'rockstar social club'], url: 'https://www.rockstargames.com/', icon: siRockstargames, category: 'Gaming' },
  { name: 'Grand Theft Auto', aliases: ['gta', 'gta 5', 'gta v', 'gta online', 'gta 6', 'gta vi'], url: 'https://www.rockstargames.com/gta-v', domain: 'rockstargames.com', icon: siRockstargames, category: 'Gaming' },
  { name: 'GOG', aliases: ['gog com', 'gog galaxy'], url: 'https://www.gog.com/', icon: siGogdotcom, category: 'Gaming' },
  { name: 'Activision', aliases: ['activision account'], url: 'https://www.activision.com/', icon: siActivision, color: 'var(--text)', category: 'Gaming' },
  { name: 'Call of Duty', aliases: ['cod', 'warzone', 'black ops'], url: 'https://www.callofduty.com/', category: 'Gaming' },
  { name: 'Counter-Strike 2', aliases: ['cs2', 'csgo', 'cs go', 'counter strike'], url: 'https://www.counter-strike.net/', icon: siCounterstrike, category: 'Gaming' },
  { name: 'Dota 2', aliases: ['dota'], url: 'https://www.dota2.com/', icon: siDota2, category: 'Gaming' },
  { name: 'PUBG', aliases: ['pubg battlegrounds'], url: 'https://pubg.com/', icon: siPubg, category: 'Gaming' },
  { name: 'Genshin Impact', aliases: ['genshin', 'hoyoverse'], url: 'https://genshin.hoyoverse.com/', category: 'Gaming' },
  { name: 'Overwatch', aliases: ['overwatch 2'], url: 'https://overwatch.blizzard.com/', category: 'Gaming' },
  { name: 'Humble Bundle', aliases: ['humble'], url: 'https://www.humblebundle.com/', icon: siHumblebundle, category: 'Gaming' },
  { name: 'itch.io', aliases: ['itch', 'itchio'], url: 'https://itch.io/', icon: siItchdotio, category: 'Gaming' },
  { name: 'CurseForge', aliases: ['curse forge'], url: 'https://www.curseforge.com/', icon: siCurseforge, category: 'Gaming' },
  { name: 'Chess.com', aliases: ['chess com', 'chesscom'], url: 'https://www.chess.com/', icon: siChessdotcom, category: 'Gaming' },
  { name: 'Lichess', url: 'https://lichess.org/', icon: siLichess, color: 'var(--text)', category: 'Gaming' },
  { name: 'FACEIT', url: 'https://www.faceit.com/', icon: siFaceit, category: 'Gaming' }
];

/** lowercase, & → and, punctuation → spaces, collapsed. */
export function normalizePlatformText(value) {
  return String(value ?? '')
    .toLowerCase()
    .replace(/&/g, ' and ')
    .replace(/\+/g, ' plus ')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

const compact = (value) => normalizePlatformText(value).replace(/ /g, '');

/** Hostname of a url, without www. */
export function platformDomain(entry) {
  if (entry.domain) return entry.domain;
  try {
    return new URL(entry.url).hostname.replace(/^www\./i, '');
  } catch {
    return '';
  }
}

function hostOf(input) {
  const raw = String(input || '').trim();
  if (!/^(https?:\/\/)?([a-z0-9-]+\.)+[a-z]{2,}(\/|$)/i.test(raw)) return '';
  try {
    return new URL(/^https?:\/\//i.test(raw) ? raw : `https://${raw}`).hostname.replace(/^www\./i, '').toLowerCase();
  } catch {
    return '';
  }
}

const byKey = new Map();
const byHost = [];
for (const entry of PLATFORMS) {
  for (const key of [entry.name, ...(entry.aliases || [])]) {
    const exact = normalizePlatformText(key);
    const squashed = compact(key);
    if (exact && !byKey.has(exact)) byKey.set(exact, entry);
    if (squashed && !byKey.has(squashed)) byKey.set(squashed, entry);
  }
  const hosts = [platformDomain(entry)];
  try {
    if (entry.url) hosts.push(new URL(entry.url).hostname.replace(/^www\./i, ''));
  } catch {
    /* ignore */
  }
  byHost.push({ entry, hosts: [...new Set(hosts.filter(Boolean).map((h) => h.toLowerCase()))] });
}

/**
 * Exact, case/punctuation-insensitive lookup by name, alias, or website
 * ("outlook", "Microsoft Outlook", "hotmail", "slack.com", "https://x.com/me").
 * No fuzzy matching: unknown names return null.
 * @param {string} input
 * @returns {PlatformEntry & { domain: string } | null}
 */
export function resolvePlatform(input) {
  const text = normalizePlatformText(input);
  if (!text) return null;
  const hit = byKey.get(text) || byKey.get(text.replace(/ /g, ''));
  if (hit) return { ...hit, domain: platformDomain(hit) };

  const host = hostOf(input);
  if (host) {
    const match = byHost.find(({ hosts }) => hosts.some((h) => host === h || host.endsWith(`.${h}`)));
    if (match) return { ...match.entry, domain: platformDomain(match.entry) };
  }
  return null;
}

/** Canonical website URL for a platform name, or ''. */
export function canonicalPlatformUrl(input) {
  return resolvePlatform(input)?.url || '';
}
