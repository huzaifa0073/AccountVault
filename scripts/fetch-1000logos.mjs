import https from 'node:https';
import { mkdirSync, writeFileSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const rootDir = join(__dirname, '..');
const brandsDir = join(rootDir, 'public', 'brands');
const catalogPath = join(rootDir, 'src', 'lib', 'gameLogos.js');

mkdirSync(brandsDir, { recursive: true });
mkdirSync(join(rootDir, 'src', 'lib'), { recursive: true });

const manualOverrides = {
  'apex-legends': 'https://1000logos.net/wp-content/uploads/2021/06/Apex-Legends-Logo-2019.png',
  'among-us': 'https://1000logos.net/wp-content/uploads/2020/10/Among-Us-Logo.png',
  'fall-guys': 'https://1000logos.net/wp-content/uploads/2020/08/Fall-Guys-Logo.png',
  'destiny-2': 'https://1000logos.net/wp-content/uploads/2021/04/Destiny-2-Logo.png',
  'league-of-legends': 'https://1000logos.net/wp-content/uploads/2017/08/League-of-Legends-Logo.png',
  'epic-games': 'https://1000logos.net/wp-content/uploads/2020/09/Epic-Games-Logo.png',
  'grand-theft-auto': 'https://1000logos.net/wp-content/uploads/2017/05/GTA-Logo.png',
  'clash-royale': 'https://1000logos.net/wp-content/uploads/2020/03/Clash-Royale-Logo.png',
  'clash-of-clans': 'https://1000logos.net/wp-content/uploads/2017/06/Clash-of-Clans-Logo.png',
  'brawl-stars': 'https://1000logos.net/wp-content/uploads/2020/03/Brawl-Stars-Logo.png',
  'escape-from-tarkov': 'https://1000logos.net/wp-content/uploads/2021/03/Escape-from-Tarkov-Logo.png',
  'ea-games': 'https://1000logos.net/wp-content/uploads/2017/05/EA-Games-Logo.png',
  'borderlands': 'https://1000logos.net/wp-content/uploads/2017/05/Borderlands-Logo.png',
  'assassins-creed': 'https://1000logos.net/wp-content/uploads/2017/08/Assassins-Creed-Logo.png',
  'madden-nfl': 'https://1000logos.net/wp-content/uploads/2021/02/Madden-Logo.png',
  'zelda': 'https://1000logos.net/wp-content/uploads/2017/05/The-Legend-of-Zelda-Logo.png',
  'final-fantasy': 'https://1000logos.net/wp-content/uploads/2017/05/Final-Fantasy-Logo.png',
  'rust': 'https://1000logos.net/wp-content/uploads/2021/03/Rust-Logo.png',
  'genshin-impact': 'https://1000logos.net/wp-content/uploads/2021/08/Genshin-Impact-Logo.png',
  'honkai-star-rail': 'https://1000logos.net/wp-content/uploads/2023/03/Honkai-Star-Rail-Logo.png'
};

const alternateSlugs = {
  'grand-theft-auto': ['gta-v', 'gta'],
  'madden-nfl': ['madden'],
  'zelda': ['the-legend-of-zelda', 'legend-of-zelda'],
  'final-fantasy': ['ff'],
  'honkai-star-rail': ['honkai']
};

const gameCatalog = [
  { slug: 'apex-legends', aliases: ['apex legends', 'apex'] },
  { slug: 'call-of-duty', aliases: ['call of duty', 'cod', 'warzone', 'modern warfare', 'black ops'] },
  { slug: 'csgo', aliases: ['counter strike 2', 'counter strike', 'cs2', 'csgo', 'cs go'] },
  { slug: 'overwatch', aliases: ['overwatch 2', 'overwatch'] },
  { slug: 'pubg', aliases: ['pubg', 'playerunknowns battlegrounds', 'playerunknown'] },
  { slug: 'world-of-warcraft', aliases: ['world of warcraft', 'wow'] },
  { slug: 'runescape', aliases: ['runescape', 'old school runescape', 'osrs'] },
  { slug: 'dota-2', aliases: ['dota 2', 'dota2'] },
  { slug: 'halo', aliases: ['halo', 'halo infinite'] },
  { slug: 'rocket-league', aliases: ['rocket league'] },
  { slug: 'among-us', aliases: ['among us'] },
  { slug: 'fall-guys', aliases: ['fall guys'] },
  { slug: 'destiny-2', aliases: ['destiny 2', 'destiny'] },
  { slug: 'minecraft', aliases: ['minecraft'] },
  { slug: 'fortnite', aliases: ['fortnite'] },
  { slug: 'valorant', aliases: ['valorant'] },
  { slug: 'roblox', aliases: ['roblox'] },
  { slug: 'league-of-legends', aliases: ['league of legends', 'leagueoflegends', 'lol'] },
  { slug: 'steam', aliases: ['steam'] },
  { slug: 'epic-games', aliases: ['epic games', 'epicgames'] },
  { slug: 'battle-net', aliases: ['battle net', 'battlenet', 'battle.net'] },
  { slug: 'xbox', aliases: ['xbox'] },
  { slug: 'playstation', aliases: ['playstation', 'ps5', 'ps4'] },
  { slug: 'nintendo', aliases: ['nintendo', 'switch'] },
  { slug: 'rainbow-six-siege', aliases: ['rainbow six siege', 'rainbow six', 'r6 siege', 'siege'] },
  { slug: 'grand-theft-auto', aliases: ['grand theft auto', 'gta', 'gta 5', 'gta v', 'gta online'] },
  { slug: 'elden-ring', aliases: ['elden ring'] },
  { slug: 'cyberpunk-2077', aliases: ['cyberpunk 2077', 'cyberpunk'] },
  { slug: 'clash-royale', aliases: ['clash royale'] },
  { slug: 'clash-of-clans', aliases: ['clash of clans'] },
  { slug: 'brawl-stars', aliases: ['brawl stars'] },
  { slug: 'dead-by-daylight', aliases: ['dead by daylight', 'dbd'] },
  { slug: 'escape-from-tarkov', aliases: ['escape from tarkov', 'tarkov', 'eft'] },
  { slug: 'ea-games', aliases: ['electronic arts', 'ea games', 'ea app', 'ea'] },
  { slug: 'borderlands', aliases: ['borderlands'] },
  { slug: 'diablo-3', aliases: ['diablo', 'diablo 3', 'diablo 4', 'diablo iv'] },
  { slug: 'assassins-creed', aliases: ['assassins creed', 'assassin creed'] },
  { slug: 'fifa', aliases: ['fifa', 'ea fc', 'ea sports fc'] },
  { slug: 'madden-nfl', aliases: ['madden', 'madden nfl'] },
  { slug: 'pokemon', aliases: ['pokemon', 'pokémon'] },
  { slug: 'super-mario', aliases: ['super mario', 'mario'] },
  { slug: 'zelda', aliases: ['zelda', 'legend of zelda'] },
  { slug: 'final-fantasy', aliases: ['final fantasy', 'ffxiv', 'ff14'] },
  { slug: 'warframe', aliases: ['warframe'] },
  { slug: 'rust', aliases: ['rust'] },
  { slug: 'terraria', aliases: ['terraria'] },
  { slug: 'genshin-impact', aliases: ['genshin impact', 'genshin'] },
  { slug: 'honkai-star-rail', aliases: ['honkai star rail', 'star rail'] }
];

function fetchBuffer(url) {
  return new Promise((resolve, reject) => {
    https
      .get(url, { headers: { 'User-Agent': 'AccountVaultLogoBot/1.0' } }, (res) => {
        if (res.statusCode >= 300 && res.statusCode < 400 && res.headers.location) {
          fetchBuffer(res.headers.location).then(resolve).catch(reject);
          return;
        }

        const chunks = [];
        res.on('data', (chunk) => chunks.push(chunk));
        res.on('end', () => {
          if (res.statusCode && res.statusCode >= 400) {
            reject(new Error(`HTTP ${res.statusCode} for ${url}`));
            return;
          }
          resolve(Buffer.concat(chunks));
        });
      })
      .on('error', reject);
  });
}

function fetchHtml(url) {
  return fetchBuffer(url).then((buffer) => buffer.toString('utf8'));
}

function slugTokens(slug) {
  return slug.split('-').filter((token) => token.length >= 2 && !['of', 'the', 'and'].includes(token));
}

function pickLogoUrl(html, slug) {
  const urls = [...html.matchAll(/https:\/\/1000logos\.net\/wp-content\/uploads\/[^"'\\s<>]+/g)].map((match) =>
    match[0].replace(/&amp;/g, '&')
  );

  const tokens = slugTokens(slug);
  const candidates = urls.filter((url) => {
    const lower = url.toLowerCase().replace(/[^a-z0-9]+/g, '');
    return tokens.every((token) => lower.includes(token));
  });

  const ranked = candidates
    .filter((url) => !/-tumb|-font|-icon|-symbol|-history|-evolution|-banner|-wallpaper|-color|-colours|-colors/i.test(url))
    .sort((a, b) => {
      const score = (url) => {
        let value = 0;
        if (/\.png$/i.test(url)) value += 5;
        if (/logo\.png$/i.test(url) || /-logo\.png$/i.test(url)) value += 8;
        if (/\.jpg$/i.test(url)) value += 3;
        if (/present|2019|2020|2021|2022|2023|2024|2025/i.test(url)) value += 2;
        if (/\d{3,4}x\d{3,4}/i.test(url)) value -= 4;
        if (/font/i.test(url)) value -= 10;
        return value;
      };
      return score(b) - score(a);
    });

  return ranked[0] ?? candidates[0] ?? '';
}

function extensionFromUrl(url) {
  const match = url.match(/\.(png|jpe?g|svg|webp)(?:\?|$)/i);
  return match ? `.${match[1].toLowerCase().replace('jpeg', 'jpg')}` : '.png';
}

const exportedRules = [];

for (const entry of gameCatalog) {
  const slugCandidates = [entry.slug, ...(alternateSlugs[entry.slug] ?? [])];
  let sourceUrl = manualOverrides[entry.slug] ?? '';
  let localPath = '';

  for (const slug of slugCandidates) {
    if (sourceUrl) break;

    const pageUrl = `https://1000logos.net/${slug}-logo/`;
    try {
      const html = await fetchHtml(pageUrl);
      sourceUrl = pickLogoUrl(html, slug);
    } catch {
      sourceUrl = '';
    }
  }

  if (!sourceUrl) {
    console.log(`skip ${entry.slug}: no logo found`);
    continue;
  }

  try {
    const ext = extensionFromUrl(sourceUrl);
    const filename = `${entry.slug}${ext}`;
    const diskPath = join(brandsDir, filename);
    const buffer = await fetchBuffer(sourceUrl);
    writeFileSync(diskPath, buffer);
    localPath = `/brands/${filename}`;
    console.log(`saved ${entry.slug} -> ${localPath}`);
  } catch (error) {
    console.log(`skip ${entry.slug}: ${error.message}`);
    continue;
  }

  exportedRules.push({
    slug: entry.slug,
    aliases: entry.aliases,
    logoUrl: localPath,
    sourceUrl
  });
}

const fileContents = `// Generated by scripts/fetch-1000logos.mjs — do not edit by hand.
// Logo artwork sourced from https://1000logos.net/ and cached locally in /public/brands.

export const GAME_LOGO_RULES = ${JSON.stringify(exportedRules, null, 2)};

export function normalizeLogoText(value) {
  return String(value ?? '')
    .toLowerCase()
    .replace(/&/g, ' and ')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

function logoRuleMatches(text, alias) {
  const normalizedAlias = normalizeLogoText(alias);
  return normalizedAlias && \` \${text} \`.includes(\` \${normalizedAlias} \`);
}

export function gameLogoForText(value) {
  const text = normalizeLogoText(value);
  if (!text) return null;

  return (
    GAME_LOGO_RULES.find((rule) => rule.aliases.some((alias) => logoRuleMatches(text, alias))) ?? null
  );
}
`;

writeFileSync(catalogPath, fileContents);
console.log(`Wrote ${exportedRules.length} rules to ${catalogPath}`);
