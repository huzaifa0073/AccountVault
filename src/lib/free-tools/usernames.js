/**
 * Gamertag and username ideas that already fit each platform's naming rules.
 * Word lists + patterns, generated in the browser. Availability is not checked:
 * only the platform can say whether a name is taken.
 */
import { pick, randomInt } from './random.js';

/**
 * @typedef {{
 *   id: string,
 *   label: string,
 *   min: number,
 *   max: number,
 *   separators: string[],
 *   lowercase?: boolean,
 *   startsWithLetter?: boolean,
 *   maxUnderscores?: number,
 *   rules: string[],
 *   check: (name: string) => boolean
 * }} Platform
 */

/** Rules as published by each platform, checked September 2026. */
/** @type {Record<string, Platform>} */
export const PLATFORMS = {
  any: {
    id: 'any',
    label: 'Any platform',
    min: 3,
    max: 16,
    separators: ['', '_'],
    rules: ['3–16 characters', 'Letters, numbers, and underscores', 'Fits most games and apps'],
    check: (name) => /^[A-Za-z0-9_]{3,16}$/.test(name) && !/^_|_$|__/.test(name)
  },
  roblox: {
    id: 'roblox',
    label: 'Roblox',
    min: 3,
    max: 20,
    separators: ['', '_'],
    maxUnderscores: 1,
    rules: ['3–20 characters', 'Letters, numbers, and one underscore', 'The underscore cannot be first or last'],
    check: (name) =>
      /^[A-Za-z0-9_]{3,20}$/.test(name) && (name.match(/_/g) || []).length <= 1 && !/^_|_$/.test(name)
  },
  fortnite: {
    id: 'fortnite',
    label: 'Fortnite (Epic Games)',
    min: 3,
    max: 16,
    separators: ['', '_', '-', '.'],
    rules: ['3–16 characters', 'Letters, numbers, dashes, underscores, and periods', 'Can be changed every 14 days'],
    check: (name) => /^[A-Za-z0-9_.-]{3,16}$/.test(name) && !/^[_.-]|[_.-]$|[_.-]{2}/.test(name)
  },
  xbox: {
    id: 'xbox',
    label: 'Xbox gamertag',
    min: 3,
    max: 12,
    separators: ['', ' '],
    startsWithLetter: true,
    rules: ['Up to 12 characters (Xbox adds a number suffix if the name is taken)', 'Letters, numbers, and spaces', 'Must start with a letter'],
    check: (name) => /^[A-Za-z][A-Za-z0-9 ]{2,11}$/.test(name) && !/ $|  /.test(name)
  },
  playstation: {
    id: 'playstation',
    label: 'PlayStation (PSN)',
    min: 3,
    max: 16,
    separators: ['', '_', '-'],
    startsWithLetter: true,
    rules: ['3–16 characters', 'Letters, numbers, hyphens, and underscores', 'Must start with a letter'],
    check: (name) => /^[A-Za-z][A-Za-z0-9_-]{2,15}$/.test(name) && !/[_-]$|[_-]{2}/.test(name)
  },
  discord: {
    id: 'discord',
    label: 'Discord',
    min: 2,
    max: 32,
    separators: ['', '_', '.'],
    lowercase: true,
    rules: ['2–32 characters', 'Lowercase letters, numbers, underscores, and periods', 'No two periods in a row'],
    check: (name) => /^[a-z0-9_.]{2,32}$/.test(name) && !/\.\.|^\.|\.$/.test(name)
  },
  minecraft: {
    id: 'minecraft',
    label: 'Minecraft',
    min: 3,
    max: 16,
    separators: ['', '_'],
    rules: ['3–16 characters', 'Letters, numbers, and underscores'],
    check: (name) => /^[A-Za-z0-9_]{3,16}$/.test(name)
  },
  twitch: {
    id: 'twitch',
    label: 'Twitch',
    min: 4,
    max: 25,
    separators: ['', '_'],
    rules: ['4–25 characters', 'Letters, numbers, and underscores'],
    check: (name) => /^[A-Za-z0-9_]{4,25}$/.test(name) && !/^_/.test(name)
  }
};

export const VIBES = {
  sweaty: {
    label: 'Sweaty / competitive',
    adjectives: `Silent Swift Lethal Cold Rapid Feral Clutch Toxic Savage Brutal Sharp Crisp Prime Elite Hyper Turbo Zero Frozen
      Stealth Rogue Fatal Grim Wild Rabid Iron Steel Nitro Vicious Ruthless Raw Pure Apex Alpha Omega Flash Blitz Ultra`,
    nouns: `Ghost Viper Reaper Nova Vex Shadow Frost Blaze Venom Phantom Havoc Rift Pulse Nyx Onyx Wraith Sniper Specter
      Fang Talon Striker Hunter Raptor Cobra Falcon Hawk Wolf Jaguar Panther Titan Surge Bolt Storm Cipher Vortex Recon
      Kairo Axel Ryze Zyn Hex Riot Fury Scope Trigger Ace Rook Dagger Blade Edge Crypt Grid`
  },
  funny: {
    label: 'Funny',
    adjectives: `Soggy Sneaky Chunky Grumpy Wobbly Spicy Crispy Salty Sleepy Chaotic Confused Sweaty Moist Tiny Loud Awkward
      Clumsy Hangry Suspicious Unhinged Crusty Fluffy Bouncy Nervous Dizzy Lazy Greasy Cursed Feral Budget Discount`,
    nouns: `Potato Noodle Waffle Pickle Goose Toaster Burrito Nugget Raccoon Llama Walrus Penguin Hamster Pigeon Muffin
      Taco Donut Spud Bagel Meatball Sock Cabbage Turnip Banana Crouton Pancake Gremlin Possum Duckling Sandwich Lasagna
      Frog Capybara Cheeto Biscuit Dumpling`
  },
  cute: {
    label: 'Cute / aesthetic',
    adjectives: `Soft Honey Velvet Cloudy Pastel Sugar Moon Peachy Dreamy Starry Rosy Misty Lilac Cozy Sunny Sweet Lucky
      Tiny Pixel Glitter Cherry Lunar Petal Minty Sleepy Fuzzy Cotton Bubbly Silky Golden`,
    nouns: `Bunny Mochi Petal Kitten Bloom Cherry Daisy Boba Luna Clover Blossom Latte Muffin Sprout Pebble Bean Honey
      Star Moth Fawn Lily Willow Peach Plum Berry Cookie Panda Otter Duckie Button Cupcake Marshmallow Dewdrop Seashell`
  },
  dark: {
    label: 'Dark / edgy',
    adjectives: `Grim Hollow Cursed Wicked Void Ashen Obsidian Silent Broken Fallen Lost Ruined Bleak Pale Crimson Ebon
      Shadow Forsaken Haunted Frozen Blind Nameless Sinister Midnight Eternal`,
    nouns: `Wraith Specter Raven Omen Abyss Revenant Hex Shade Requiem Ghoul Reaper Crypt Night Soul Thorn Ash Ember
      Echo Veil Rune Dusk Moth Widow Harbinger Oblivion Nocturne Phantom Grave Mourn Sorrow`
  },
  fantasy: {
    label: 'Fantasy',
    adjectives: `Arcane Mystic Elder Runic Ancient Golden Silver Emerald Wild Noble Brave Enchanted Storm Frost Sun Moon
      Iron Dragon Crystal Star Shadow Thorn Oak Ember`,
    nouns: `Drake Wizard Knight Rune Ember Oracle Paladin Griffin Druid Ranger Warden Sage Bard Phoenix Wyvern Golem
      Sprite Titan Valkyrie Sorcerer Archer Mage Shaman Warlock Sentinel Herald Seeker Blade Crown Grove Hollow Keep`
  },
  scifi: {
    label: 'Sci-fi / tech',
    adjectives: `Quantum Neon Cyber Orbital Stellar Pixel Glitch Hyper Nano Laser Plasma Chrome Binary Solar Lunar Void
      Digital Atomic Cosmic Photon Turbo Static Retro Synth Vector Proto`,
    nouns: `Byte Mech Nova Vector Photon Droid Nebula Circuit Pulse Core Matrix Module Nexus Signal Rocket Comet Orbit
      Cipher Reactor Drone Sector Zenith Vertex Protocol Kernel Beacon Glitch Pixel Quasar Axis Node`
  }
};

/** @param {string} text */
function words(text) {
  return text.split(/\s+/).filter(Boolean);
}

const SUFFIXES = ['X', 'YT', 'TV', 'TTV', 'GG', 'HD', 'Z', 'Pro', 'Plays', 'Live', 'OP', 'FX'];
const PREFIXES = ['The', 'Its', 'Not', 'Just', 'Mr', 'Lil', 'Big', 'Real', 'Only'];

const SYLLABLE_START = 'b c d f g h j k l m n p r s t v w z br cr dr fr gr kr pr tr vr zr bl cl fl gl kl pl sl st sk sp th sh ch'.split(' ');
const SYLLABLE_VOWEL = 'a e i o u y ae ai ea ia io ou'.split(' ');
const SYLLABLE_END = ['', '', '', 'n', 'r', 'x', 'k', 's', 'l', 'th', 'nt', 'rk', 'ze', 'yn', 'ix', 'ox'];

/** Short brandable name like "Kyro" or "Zenth". */
export function shortName(maxLength = 6) {
  for (let attempt = 0; attempt < 50; attempt += 1) {
    let name = pick(SYLLABLE_START) + pick(SYLLABLE_VOWEL);
    if (randomInt(2)) name += pick(SYLLABLE_START.filter((s) => s.length === 1)) + pick(SYLLABLE_VOWEL.filter((v) => v.length === 1));
    name += pick(SYLLABLE_END);
    if (name.length >= 4 && name.length <= maxLength && !/(.)\1\1/.test(name)) return name[0].toUpperCase() + name.slice(1);
  }
  return 'Kyro';
}

/** @param {string} value */
export function cleanKeyword(value) {
  const cleaned = String(value || '')
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^A-Za-z0-9]/g, '')
    .slice(0, 12);
  return cleaned ? cleaned[0].toUpperCase() + cleaned.slice(1) : '';
}

/** @param {string} a @param {string} b @param {Platform} platform */
function join(a, b, platform) {
  return `${a}${pick(platform.separators)}${b}`;
}

/**
 * @param {{ platform: Platform, adjectives: string[], nouns: string[], keyword: string, numbers: boolean, short: boolean }} ctx
 */
function candidate({ platform, adjectives, nouns, keyword, numbers, short }) {
  const adj = pick(adjectives);
  const noun = pick(nouns);
  const otherNoun = pick(nouns.filter((n) => n !== noun));
  const digits = () => String(randomInt(90) + 10);
  let name;
  if (short) {
    name = shortName(Math.min(platform.max, randomInt(3) + 4));
    if (numbers && randomInt(3) === 0) name += String(randomInt(10));
  } else if (keyword && randomInt(10) < 7) {
    // A keyword the user typed should show up in most ideas.
    const style = randomInt(5);
    if (style === 0) name = join(adj, keyword, platform);
    else if (style === 1) name = join(keyword, noun, platform);
    else if (style === 2) name = `${keyword}${pick(SUFFIXES)}`;
    else if (style === 3) name = `${pick(PREFIXES)}${keyword}`;
    else name = join(keyword, adj, platform);
  } else {
    const style = randomInt(5);
    if (style === 0 || style === 3) name = join(adj, noun, platform);
    else if (style === 1) name = `${noun}${pick(SUFFIXES)}`;
    else if (style === 2) name = join(noun, otherNoun, platform);
    else name = `${pick(PREFIXES)}${noun}`;
  }
  if (numbers && !short && randomInt(2) === 0) name += digits();
  if (platform.lowercase) name = name.toLowerCase();
  return name;
}

/**
 * @param {{ platform?: string, vibe?: string, keyword?: string, numbers?: boolean, short?: boolean, count?: number }} options
 */
export function generateUsernames(options = {}) {
  const platform = PLATFORMS[options.platform || 'any'] || PLATFORMS.any;
  const vibe = VIBES[/** @type {keyof typeof VIBES} */ (options.vibe || 'sweaty')] || VIBES.sweaty;
  const adjectives = words(vibe.adjectives);
  const nouns = words(vibe.nouns);
  const keyword = cleanKeyword(options.keyword || '');
  const count = Math.min(Math.max(options.count ?? 12, 1), 40);
  const numbers = options.numbers ?? false;
  const short = options.short ?? false;
  const seen = new Set();
  const out = [];
  for (let attempt = 0; attempt < count * 60 && out.length < count; attempt += 1) {
    const name = candidate({ platform, adjectives, nouns, keyword, numbers, short });
    const key = name.toLowerCase();
    // Skip echoes like "MidnightNight" and anything the platform would reject.
    if (seen.has(key) || /([a-z]{4,}).*\1/.test(key) || !platform.check(name)) continue;
    seen.add(key);
    out.push(name);
  }
  return out;
}

/**
 * Explain why a name fails a platform's rules, or return '' when it fits.
 * @param {string} name
 * @param {string} platformId
 */
export function explainName(name, platformId) {
  const platform = PLATFORMS[platformId] || PLATFORMS.any;
  const value = String(name || '');
  if (platform.check(value)) return '';
  if (value.length < platform.min) return `Too short for ${platform.label} (minimum ${platform.min}).`;
  if (value.length > platform.max) return `Too long for ${platform.label} (maximum ${platform.max}).`;
  if (platform.startsWithLetter && !/^[A-Za-z]/.test(value)) return `${platform.label} names must start with a letter.`;
  if (platform.lowercase && /[A-Z]/.test(value)) return `${platform.label} usernames are lowercase only.`;
  return `Uses a character or pattern ${platform.label} does not allow.`;
}
