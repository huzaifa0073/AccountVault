import {
  siCloudflare,
  siDiscord,
  siFacebook,
  siGithub,
  siGmail,
  siGoogle,
  siInstagram,
  siReddit,
  siSnapchat,
  siStripe,
  siTelegram,
  siThreads,
  siTiktok,
  siWhatsapp,
  siX,
  siYoutube
} from 'simple-icons';

function normalize(value) {
  return String(value || '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '');
}

const BRANDS = [
  { aliases: ['instagram', 'ig'], icon: siInstagram, label: 'Instagram' },
  { aliases: ['discord'], icon: siDiscord, label: 'Discord' },
  { aliases: ['gmail', 'googlemail'], icon: siGmail, label: 'Gmail' },
  { aliases: ['google'], icon: siGoogle, label: 'Google' },
  { aliases: ['amazon', 'aws'], letter: 'a', hex: 'FF9900', label: 'Amazon' },
  { aliases: ['twitter', 'xtwitter'], icon: siX, label: 'X' },
  { aliases: ['tiktok'], icon: siTiktok, label: 'TikTok' },
  { aliases: ['youtube'], icon: siYoutube, label: 'YouTube' },
  { aliases: ['facebook', 'fb', 'meta'], icon: siFacebook, label: 'Facebook' },
  { aliases: ['telegram'], icon: siTelegram, label: 'Telegram' },
  { aliases: ['whatsapp'], icon: siWhatsapp, label: 'WhatsApp' },
  { aliases: ['snapchat'], icon: siSnapchat, label: 'Snapchat' },
  { aliases: ['threads'], icon: siThreads, label: 'Threads' },
  { aliases: ['reddit'], icon: siReddit, label: 'Reddit' },
  { aliases: ['github'], icon: siGithub, label: 'GitHub' },
  { aliases: ['linkedin'], letter: 'in', hex: '0A66C2', label: 'LinkedIn' },
  { aliases: ['slack'], letter: 'S', hex: '4A154B', label: 'Slack' },
  { aliases: ['stripe'], icon: siStripe, label: 'Stripe' },
  { aliases: ['cloudflare'], icon: siCloudflare, label: 'Cloudflare' }
];

function aliasMatches(key, alias) {
  if (alias.length <= 2) return key === alias;
  return key === alias || key.includes(alias);
}

export function brandForPlatform(platform) {
  const key = normalize(platform);
  if (!key) return null;
  if (key === 'x') {
    return BRANDS.find((brand) => brand.label === 'X') || null;
  }
  return BRANDS.find((brand) => brand.aliases.some((alias) => aliasMatches(key, alias))) || null;
}

export function brandColor(brand) {
  const hex = brand?.icon?.hex || brand?.hex;
  return hex ? `#${hex}` : '';
}
