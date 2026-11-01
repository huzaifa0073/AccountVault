/**
 * Build seo/keywords.csv from real Google Autocomplete suggestions.
 *
 *   node seo/tools/keyword-expand.mjs
 *
 * Autocomplete shows what people actually type, but not how often, so this
 * file has no search volumes. "priority" is our own estimate from intent fit
 * and who ranks today (see seo/competitors.csv), and is labelled as such.
 */
import { writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const seoDir = join(dirname(fileURLToPath(import.meta.url)), '..');
const CAPTURED = '2026-11-01';

/** Seed -> topic cluster. */
const SEEDS = {
  'Password manager for gamers': [
    'password manager for gamers',
    'password manager for games',
    'gaming password manager',
    'best password manager for gaming',
    'how to keep track of game accounts',
    'where to store game account passwords',
    'how to keep track of passwords',
    'save game account passwords',
    'game account manager app',
    'password manager vs spreadsheet',
    'password spreadsheet',
    'bitwarden for gaming',
    '1password for gaming'
  ],
  'Alt accounts': [
    'manage alt accounts',
    'how to manage multiple steam accounts',
    'multiple epic games accounts',
    'riot alt account',
    'roblox alt account',
    'discord alt account',
    'valorant smurf account rules'
  ],
  '2FA and backup codes': [
    '2fa for games',
    '2fa backup codes',
    'authenticator app for games',
    'how to enable 2fa on',
    'how to turn on 2fa on',
    'steam guard backup',
    'steam guard mobile authenticator',
    'how to enable steam guard',
    'steam 2fa',
    'epic games 2fa',
    'fortnite 2fa',
    'xbox 2fa',
    'ps5 2fa',
    'psn 2 step verification',
    'riot 2fa',
    'riot account mfa',
    'battle.net authenticator',
    'discord 2fa',
    'roblox 2 step verification',
    'ea 2fa',
    'activision 2fa',
    'rockstar 2fa',
    'minecraft 2fa'
  ],
  'Account recovery': [
    'roblox account recovery',
    'steam account recovery',
    'epic games account recovery',
    'riot account recovery',
    'minecraft account recovery',
    'fortnite account recovery',
    'xbox account recovery',
    'psn account recovery',
    'discord account recovery',
    'steam account hacked',
    'fortnite account hacked',
    'roblox account hacked'
  ],
  'Game account security': [
    'fortnite account security',
    'valorant account security',
    'roblox account security',
    'steam account security',
    'cs2 account security',
    'minecraft account security',
    'league of legends account security',
    'riot account security',
    'gta online account security',
    'genshin impact account security',
    'call of duty account security',
    'apex legends account security',
    'ea fc account security',
    'overwatch 2 account security'
  ],
  'GTA 6 launch': [
    'gta 6 release date',
    'gta 6 pre order',
    'gta 6 editions',
    'gta 6 pc',
    'gta 6 preload',
    'gta 6 rockstar account',
    'gta 6 account',
    'gta 6 online',
    'gta 6 price',
    'gta 6 file size',
    'do i need a rockstar account for gta 6'
  ]
};

/** Topics LoginScout can answer. Anything else is dropped as off-topic. */
const RELEVANT =
  /account|login|log in|sign in|password|2fa|mfa|two[- ]factor|2[- ]step|authenticator|steam guard|verification|verify|recover|hack|secur|backup|code|\balts?\b|smurf|manager|vault|spreadsheet|keep track|store|release|pre[- ]?order|preload|pre[- ]?load|edition|platform|\bpc\b|price|file size|online|rockstar|launcher/i;

/** Pages we will not make: buying/selling/sharing accounts, cracking, ban evasion. */
function isAvoid(k) {
  if (/accounts?\b/.test(k) && /\b(buy|sell|sale|cheap|g2g|eldorado|sharing|share)\b/.test(k)) return true;
  return /\b(free accounts?|account generator|crack|cracked|unban|ban evasion|hack (someone|into)|steal|login and password free)\b/.test(k);
}

function intentOf(keyword) {
  const k = keyword.toLowerCase();
  if (isAvoid(k)) return 'avoid';
  if (/\bvs\.?\b|versus|\bbest\b|alternative|compare|comparison|\breview\b|\btop\b|\bor\b/.test(k)) return 'comparison';
  if (/\blogin\b|log in|sign in|\bportal\b|\bpage\b|support number|phone number|contact|settings$/.test(k)) return 'navigational';
  if (/^how\b|how to|\benable\b|\bset ?up\b|\bturn (on|off)\b|\bactivate\b|\bget\b|\bfind\b|\bgenerate\b|\buse\b|\breset\b|\bchange\b|\bremove\b|\bdisable\b|\blink\b|\bunlink\b|\btransfer\b|\bmove\b|\badd\b|not (working|sending|showing)|\bfix\b|\berror\b|\blost\b|without|\bhacked\b|\brecover/.test(k))
    return 'how-to';
  if (/\bmanager\b|\bapp\b|\bvault\b|\btool\b|\bspreadsheet\b|\bauthenticator$/.test(k)) return 'product';
  return 'informational';
}

/** First matching rule wins: [pattern, target path, status]. */
const TARGETS = [
  [/\breddit\b/, '', 'skip: searcher wants Reddit threads'],
  [/steam.*google authenticator/, '/guides/enable-steam-guard', 'new in this PR'],
  [/spreadsheet|excel|google sheets/, '/compare/loginscout-vs-spreadsheet', 'new in this PR'],
  [/facebook|gmail|google|instagram|tiktok|snapchat|twitter|whatsapp|amazon|paypal/, '', 'skip: outside the gaming niche'],
  [/\bleaks?\b|rumou?r/, '', 'skip: leaks and rumors (official sources only)'],
  [/gta (6|vi)|grand theft auto (6|vi)/, '/games/upcoming/gta-6', 'new in this PR'],
  [/authenticat.*(epic|fortnite)/, '/guides/enable-fortnite-2fa', 'new in this PR'],
  [/authenticat.*riot/, '/guides/enable-riot-2fa', 'new in this PR'],
  [/2fa games store/, '/guides/enable-fortnite-2fa', 'new in this PR'],
  [/(2fa|two[- ]factor).*minecraft/, '/games/minecraft', 'new in this PR'],
  [/(make|create|get) a riot account/, '/how-to-make-a-valorant-account', 'existing'],
  [/keep (track|record) of .*passwords/, '/gaming-password-manager', 'existing'],
  [/(two|2|multiple|more than one|many) (epic|steam)|(epic|steam) .*(two|2|multiple) accounts|merge two epic|link two epic/, '/guides/organize-gaming-alt-accounts', 'existing'],
  [/^games 2fa$|2fa for games/, '/guides/back-up-2fa-codes', 'new in this PR'],
  [/steam guard.*(backup|recovery code)|steam (authenticator )?backup code|steam authenticator backup/, '/guides/steam-guard-backup-codes', 'new in this PR'],
  [/steam guard.*(lost|new phone|without)|lost steam guard|steam authenticator.*(lost|new phone)/, '/lost-steam-guard-authenticator', 'existing'],
  [/steam guard|steam 2fa|steam (mobile )?authenticator|steam two/, '/guides/enable-steam-guard', 'new in this PR'],
  [/(fortnite|epic games?|epic) .*(2fa|two[- ]factor|authenticat|mfa)|(2fa|two[- ]factor).*(fortnite|epic)/, '/guides/enable-fortnite-2fa', 'new in this PR'],
  [/(xbox|microsoft).*(2fa|two[- ]step|two[- ]factor|authenticat)|(2fa|two[- ]factor).*xbox/, '/guides/enable-xbox-2fa', 'new in this PR'],
  [/(ps5|psn|playstation).*(2fa|2[- ]step|two[- ]step|two[- ]factor|authenticat)|(2fa|two[- ]step).*(ps5|psn|playstation)/, '/guides/enable-psn-2fa', 'new in this PR'],
  [/riot.*(2fa|mfa|two[- ]factor|authenticat)|valorant.*(2fa|mfa)|league.*(2fa|mfa)/, '/guides/enable-riot-2fa', 'new in this PR'],
  [/battle\.?net.*authenticat|blizzard.*authenticat|battle\.?net.*2fa/, '/guides/set-up-battle-net-authenticator', 'new in this PR'],
  [/discord.*(2fa|two[- ]factor|authenticat|mfa)|(2fa|two[- ]factor).*discord/, '/guides/enable-discord-2fa', 'new in this PR'],
  [/2fa backup|backup codes?|recovery codes?/, '/guides/back-up-2fa-codes', 'new in this PR'],
  [/2fa for games|authenticator app for games|how to (enable|turn on) 2fa on$/, '/guides/back-up-2fa-codes', 'new in this PR'],
  [/roblox.*(hack|recover|2[- ]step|2fa|security|alt)|2fa on roblox/, '/games/roblox', 'new in this PR'],
  [/fortnite.*(hack|recover|security)/, '/games/fortnite', 'new in this PR'],
  [/minecraft.*(hack|recover|2fa|security)/, '/games/minecraft', 'new in this PR'],
  [/valorant.*(security|smurf|alt)/, '/games/valorant', 'new in this PR'],
  [/league.*security/, '/games/league-of-legends', 'new in this PR'],
  [/riot.*(security|alt)/, '/games/valorant', 'new in this PR'],
  [/riot.*recover/, '/how-to-recover-a-hacked-riot-account', 'existing'],
  [/(cs2|counter[- ]strike).*security/, '/games/counter-strike-2', 'new in this PR'],
  [/gta online|gta 5|gta v/, '/games/gta-5', 'new in this PR'],
  [/genshin/, '/games/genshin-impact', 'new in this PR'],
  [/call of duty|activision|warzone/, '/games/call-of-duty', 'new in this PR'],
  [/apex/, '/games/apex-legends', 'new in this PR'],
  [/ea fc|fc 2\d|ea sports fc|\bea\b.*(2fa|security)/, '/games/ea-sports-fc', 'new in this PR'],
  [/overwatch/, '/games/overwatch-2', 'new in this PR'],
  [/steam.*(hack|recover)/, '/how-to-recover-a-hacked-steam-account', 'existing'],
  [/steam.*(multiple|alt)|multiple steam/, '/guides/organize-gaming-alt-accounts', 'existing'],
  [/steam.*security/, '/guides/enable-steam-guard', 'new in this PR'],
  [/epic.*(hack|recover)/, '/how-to-recover-a-hacked-epic-games-account', 'existing'],
  [/epic.*(multiple|alt)/, '/guides/organize-gaming-alt-accounts', 'existing'],
  [/xbox.*(hack|recover)/, '/how-to-recover-a-hacked-xbox-account', 'existing'],
  [/(psn|playstation).*(hack|recover)/, '/how-to-recover-a-hacked-playstation-account', 'existing'],
  [/discord.*(hack|recover)/, '/how-to-recover-a-hacked-discord-account', 'existing'],
  [/discord.*alt/, '/blog/discord-alt-account-same-email', 'existing'],
  [/rockstar/, '/games/gta-5', 'new in this PR'],
  [/spreadsheet|excel|google sheets/, '/compare/loginscout-vs-spreadsheet', 'new in this PR'],
  [/bitwarden/, '/compare/loginscout-vs-bitwarden', 'existing'],
  [/1password/, '/compare/loginscout-vs-1password', 'existing'],
  [/alt accounts?|smurf|multiple accounts/, '/guides/organize-gaming-alt-accounts', 'existing'],
  [/keep track of (game )?(accounts|passwords)|store game account|save game account|where to store/, '/gaming-password-manager', 'existing'],
  [/password manager|game account manager/, '/gaming-password-manager', 'existing']
];

const SERP_NOTES = {
  'gaming account manager': 'Do not target: every result is a job listing for an account manager role.',
  'store game logins': 'Do not target: results are login pages of shops called Game Store.',
  'manage alt accounts': 'Reddit, Facebook groups and anti-detect browser vendors rank. No gamer-focused guide in the top 10.',
  '2fa for games': 'Official help pages (Epic, Activision, Twitch, Riot, EA) plus one cross-platform blog post (TypingDNA). Room for a per-platform comparison.',
  'password manager for gamers': 'Mixed intent (Neal.fun Password Game ranks #1). Bitwarden/1Password roundups and Reddit.',
  'steam guard backup codes': 'Steam Support (156-word FAQ), Steam Community threads, YouTube. Third-party pages are thin (286-345 words).',
  'epic games 2fa': 'Epic help articles hold 5 of 10 spots. Tech-Insider ranks #10 with a long 2026 guide.',
  'riot account security': 'Riot pages and support articles dominate; Reddit and a Facebook AI answer fill the rest.',
  'roblox account recovery': 'Roblox recovery page and help center, Reddit, DevForum, YouTube.'
};

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
async function suggest(q) {
  const url = `https://suggestqueries.google.com/complete/search?client=firefox&hl=en&gl=us&q=${encodeURIComponent(q)}`;
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      const res = await fetch(url, { headers: { 'user-agent': 'Mozilla/5.0' } });
      if (res.ok) {
        const data = await res.json();
        return Array.isArray(data?.[1]) ? data[1] : [];
      }
    } catch {
      /* retry */
    }
    await sleep(800 * (attempt + 1));
  }
  return [];
}

const rows = new Map();
for (const [cluster, seeds] of Object.entries(SEEDS)) {
  for (const seed of seeds) {
    const list = [seed, ...(await suggest(seed))];
    for (const raw of list) {
      const keyword = raw.trim().toLowerCase();
      if (!keyword || rows.has(keyword)) continue;
      if (!RELEVANT.test(keyword) && keyword !== seed) continue;
      rows.set(keyword, { keyword, cluster, seed, autocomplete: keyword === seed ? 'seed' : 'suggested' });
    }
    await sleep(250);
  }
}

for (const row of rows.values()) {
  row.intent = intentOf(row.keyword);
  if (row.intent === 'avoid') {
    row.target_url = '';
    row.status = 'skip: buying, selling, sharing or cracking accounts';
  } else if (SERP_NOTES[row.keyword]?.startsWith('Do not target')) {
    row.target_url = '';
    row.status = 'skip: intent mismatch';
  } else {
    const hit = TARGETS.find(([re]) => re.test(row.keyword));
    row.target_url = hit ? hit[1] : '';
    row.status = hit ? hit[2] : 'backlog: no page yet';
  }
  const newPage = row.status === 'new in this PR';
  row.priority_estimate =
    row.intent === 'avoid' || row.status.startsWith('skip')
      ? '-'
      : row.intent === 'navigational'
        ? 'low'
        : newPage && /gta 6|gta vi|2fa|steam guard|backup code|authenticator/.test(row.keyword)
          ? 'high'
          : newPage || row.intent === 'how-to'
            ? 'medium'
            : 'low';
  row.serp_note = SERP_NOTES[row.keyword] || '';
  row.source = `Google Autocomplete en-US, ${CAPTURED}`;
}

const order = ['product', 'comparison', 'how-to', 'informational', 'navigational', 'avoid'];
const sorted = [...rows.values()].sort(
  (a, b) => order.indexOf(a.intent) - order.indexOf(b.intent) || a.cluster.localeCompare(b.cluster) || a.keyword.localeCompare(b.keyword)
);
const columns = ['intent', 'cluster', 'keyword', 'target_url', 'status', 'priority_estimate', 'serp_note', 'seed', 'autocomplete', 'source'];
const cell = (v) => {
  const t = String(v ?? '');
  return /[",\n]/.test(t) ? `"${t.replace(/"/g, '""')}"` : t;
};
writeFileSync(
  join(seoDir, 'keywords.csv'),
  [columns.join(','), ...sorted.map((r) => columns.map((c) => cell(r[c])).join(','))].join('\n') + '\n'
);
const count = (fn) => sorted.filter(fn).length;
console.log(
  `Wrote seo/keywords.csv: ${sorted.length} keywords | ` +
    order.map((i) => `${i} ${count((r) => r.intent === i)}`).join(', ') +
    ` | mapped to a page: ${count((r) => r.target_url)}`
);
