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

function parseHex(hex) {
  const raw = String(hex || '')
    .trim()
    .replace(/^#/, '');
  if (!/^[0-9a-fA-F]{6}$/.test(raw)) return null;
  return {
    r: Number.parseInt(raw.slice(0, 2), 16),
    g: Number.parseInt(raw.slice(2, 4), 16),
    b: Number.parseInt(raw.slice(4, 6), 16)
  };
}

export function relativeLuminance(hex) {
  const rgb = parseHex(hex);
  if (!rgb) return 0.5;
  const toLinear = (channel) => {
    const value = channel / 255;
    return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * toLinear(rgb.r) + 0.7152 * toLinear(rgb.g) + 0.0722 * toLinear(rgb.b);
}

export function isDarkBrandColor(hex) {
  return relativeLuminance(hex) < 0.18;
}

export function fallbackBrandMarkStyle() {
  return {
    iconColor: 'var(--color-ink)',
    background: 'color-mix(in oklab, var(--color-ink) 10%, var(--color-paper-2))',
    border: 'color-mix(in oklab, var(--color-ink) 18%, var(--color-line))',
    glow: '0 0 0 1px color-mix(in oklab, var(--color-ink) 6%, transparent)'
  };
}

/**
 * Contrast-safe tile for a platform mark, in the dark and the light theme.
 * Dark/monochrome glyphs get a lifted pad and the text color; bright brands
 * get a tinted pad with a dark glyph; colorful brands keep a soft tint.
 */
export function brandMarkStyle(brand) {
  if (!brand) return fallbackBrandMarkStyle();

  if (brand.label === 'TikTok') {
    return {
      iconColor: 'var(--color-ink)',
      background:
        'linear-gradient(145deg, color-mix(in oklab, #25F4EE 24%, var(--color-paper-2)), color-mix(in oklab, #FE2C55 20%, var(--color-paper-2)))',
      border: 'color-mix(in oklab, #25F4EE 36%, var(--color-line))',
      glow: '0 0 14px -6px color-mix(in oklab, #FE2C55 48%, transparent)'
    };
  }

  const hex = brandColor(brand);
  if (!hex || isDarkBrandColor(hex)) {
    return {
      iconColor: 'var(--color-ink)',
      background: 'color-mix(in oklab, var(--color-ink) 13%, var(--color-paper-2))',
      border: 'color-mix(in oklab, var(--color-ink) 24%, var(--color-line))',
      glow: '0 0 12px -6px color-mix(in oklab, var(--color-ink) 38%, transparent)'
    };
  }

  if (relativeLuminance(hex) > 0.72) {
    return {
      iconColor: '#18181B',
      background: `color-mix(in oklab, ${hex} 70%, var(--color-paper-2))`,
      border: `color-mix(in oklab, ${hex} 52%, var(--color-line))`,
      glow: `0 0 12px -6px color-mix(in oklab, ${hex} 46%, transparent)`
    };
  }

  return {
    iconColor: hex,
    background: `color-mix(in oklab, ${hex} 18%, var(--color-paper-2))`,
    border: `color-mix(in oklab, ${hex} 38%, var(--color-line))`,
    glow: `0 0 12px -6px color-mix(in oklab, ${hex} 42%, transparent)`
  };
}
