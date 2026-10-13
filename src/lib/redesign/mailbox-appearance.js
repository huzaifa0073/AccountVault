import {
  IconBolt,
  IconCode,
  IconCompass,
  IconCrown,
  IconDeviceGamepad2,
  IconLifebuoy,
  IconMail,
  IconShield,
  IconShoppingBag,
  IconSpeakerphone,
  IconStar,
  IconUser
} from './icons.js';

/** Keys match MAILBOX_ICONS / MAILBOX_COLORS on the server. */
export const MAILBOX_ICON_OPTIONS = [
  { key: 'mail', label: 'Mail', icon: IconMail },
  { key: 'crown', label: 'Crown', icon: IconCrown },
  { key: 'user', label: 'Person', icon: IconUser },
  { key: 'lifebuoy', label: 'Support', icon: IconLifebuoy },
  { key: 'compass', label: 'Compass', icon: IconCompass },
  { key: 'shield', label: 'Shield', icon: IconShield },
  { key: 'bolt', label: 'Bolt', icon: IconBolt },
  { key: 'gamepad', label: 'Gaming', icon: IconDeviceGamepad2 },
  { key: 'star', label: 'Star', icon: IconStar },
  { key: 'bag', label: 'Shop', icon: IconShoppingBag },
  { key: 'megaphone', label: 'Announcements', icon: IconSpeakerphone },
  { key: 'code', label: 'Developer', icon: IconCode }
];

export const MAILBOX_COLOR_OPTIONS = [
  { key: 'green', label: 'Green', from: '#37bb3d', to: '#1b6b1f', ink: '#ffffff' },
  { key: 'blue', label: 'Blue', from: '#4c8dff', to: '#2148a8', ink: '#ffffff' },
  { key: 'violet', label: 'Violet', from: '#9a6cff', to: '#5530b8', ink: '#ffffff' },
  { key: 'amber', label: 'Amber', from: '#f5b544', to: '#b86a10', ink: '#ffffff' },
  { key: 'rose', label: 'Rose', from: '#ff6b8b', to: '#b02a4c', ink: '#ffffff' },
  { key: 'teal', label: 'Teal', from: '#2fd1c0', to: '#127f74', ink: '#ffffff' },
  { key: 'slate', label: 'Slate', from: '#7d8b95', to: '#3b4650', ink: '#ffffff' },
  { key: 'ink', label: 'Light', from: '#f3faee', to: '#a9b8a0', ink: '#0a1404' }
];

const KNOWN = {
  main: { icon: 'crown', color: 'green', name: 'Main' },
  huz: { icon: 'user', color: 'blue', name: 'Huz' },
  support: { icon: 'lifebuoy', color: 'amber', name: 'Support' },
  scoutark: { icon: 'compass', color: 'violet', name: 'Scout Ark' }
};

export function localPartOf(address = '') {
  return String(address).split('@')[0] || '';
}

function hashIndex(value, size) {
  let hash = 0;
  for (const char of String(value)) hash = (hash * 31 + char.charCodeAt(0)) >>> 0;
  return hash % size;
}

/** Saved choice first, then a sensible default so every inbox looks distinct. */
export function resolveAppearance(box) {
  const local = localPartOf(box?.address).toLowerCase();
  const saved = box?.appearance || {};
  const known = KNOWN[local];
  const fallbackColor = MAILBOX_COLOR_OPTIONS[hashIndex(local, MAILBOX_COLOR_OPTIONS.length - 1)].key;
  return {
    icon: saved.icon || known?.icon || 'mail',
    color: saved.color || known?.color || fallbackColor,
    image: saved.image || ''
  };
}

export function iconFor(key) {
  return (MAILBOX_ICON_OPTIONS.find((option) => option.key === key) || MAILBOX_ICON_OPTIONS[0]).icon;
}

export function colorFor(key) {
  return MAILBOX_COLOR_OPTIONS.find((option) => option.key === key) || MAILBOX_COLOR_OPTIONS[0];
}

/** "Login Scout main" or a bare local part reads as "Main"; a real custom label is kept. */
export function displayName(box) {
  const local = localPartOf(box?.address);
  const label = String(box?.label || '').trim();
  const stripped = label.replace(/^login\s*scout\s+/i, '').trim();
  if (!label || stripped.toLowerCase() === local.toLowerCase()) {
    const known = KNOWN[local.toLowerCase()];
    if (known) return known.name;
    const base = stripped || local;
    return base.charAt(0).toUpperCase() + base.slice(1);
  }
  return label;
}

/** Shrink an uploaded image to a 128px square data URL that fits the server's size cap. */
export async function shrinkImage(file, { size = 128, maxLength = 60_000 } = {}) {
  if (!file || !/^image\/(png|jpeg|webp|gif)$/.test(file.type)) {
    throw new Error('Choose a PNG, JPG, WebP or GIF image.');
  }
  const url = URL.createObjectURL(file);
  try {
    const image = await new Promise((resolve, reject) => {
      const element = new Image();
      element.onload = () => resolve(element);
      element.onerror = () => reject(new Error('That image could not be read.'));
      element.src = url;
    });
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const context = canvas.getContext('2d');
    const side = Math.min(image.naturalWidth, image.naturalHeight);
    const sx = (image.naturalWidth - side) / 2;
    const sy = (image.naturalHeight - side) / 2;
    context.drawImage(image, sx, sy, side, side, 0, 0, size, size);
    for (const quality of [0.9, 0.8, 0.65, 0.5]) {
      const data = canvas.toDataURL('image/webp', quality);
      if (data.startsWith('data:image/webp') && data.length <= maxLength) return data;
      const jpeg = canvas.toDataURL('image/jpeg', quality);
      if (jpeg.length <= maxLength) return jpeg;
    }
    throw new Error('That image is too detailed. Try a simpler logo.');
  } finally {
    URL.revokeObjectURL(url);
  }
}
