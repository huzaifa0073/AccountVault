import { resolvePlatform } from '../../../app/platform-registry.js';
import { PLATFORMS as USERNAME_PLATFORMS } from '../../free-tools/usernames.js';
import { COPY } from './copy.js';

export const INTENT_TEXT_MAX = 400;

const REFUSAL_PATTERNS = [
  /\bsmurf(?:s|ing)?\b/,
  /\bban\s*evas/,
  /\bevade\b.{0,24}\bban/,
  /\bdodge\b.{0,24}\bban/,
  /\bbypass\b.{0,24}\bban/,
  /\bunban\b/,
  /\bgot\s+banned\b/,
  /\bi\s+got\s+banned\b/,
  /\balt\s*farm/,
  /\bfarm(?:ing)?\s+alts?\b/,
  /\balt(?:ernate)?\s+accounts?\b/,
  /\bbecause\s+i\s+(?:was|got)\s+banned\b/,
  /\bget\s+around\s+(?:my\s+|a\s+|the\s+)?ban\b/,
  /\bsecond\s+account\s+to\s+avoid\s+(?:a\s+|the\s+)?ban\b/,
  /\bavoid(?:ing)?\s+(?:a\s+|the\s+)?ban\b/,
  /\baround\s+(?:a\s+|the\s+|my\s+)?ban\b/,
  /\bmass\s*(?:creat|regist|sign)/,
  /\bbotted\b/,
  /\bbotting\b/
];

const USERNAME_PLATFORM_BY_NAME = Object.fromEntries(
  Object.values(USERNAME_PLATFORMS)
    .filter((item) => item.id !== 'any')
    .flatMap((item) => {
      const keys = [item.id, item.label, item.label.replace(/\s*\(.*\)\s*/g, '')];
      return keys.map((key) => [normalize(key), item.id]);
    })
);

const EXTRA_ALIASES = {
  epic: 'fortnite',
  'epic games': 'fortnite',
  psn: 'playstation',
  ps5: 'playstation',
  ps4: 'playstation',
  xbox: 'xbox',
  gamertag: 'xbox'
};

function normalize(value) {
  return String(value || '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

export function cleanIntentText(value, max = INTENT_TEXT_MAX) {
  return String(value ?? '')
    .replace(/[\u0000-\u001f\u007f]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, max);
}

/** Fold lookalikes before refusal matching. */
export function normalizeRefusalText(value) {
  return String(value ?? '')
    .normalize('NFKC')
    .replace(/[\u200B-\u200D\uFEFF\u2060]/g, '')
    .toLowerCase()
    .replace(/[-_]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function isRefusalRequest(text) {
  const value = normalizeRefusalText(text);
  if (!value) return false;
  return REFUSAL_PATTERNS.some((pattern) => pattern.test(value));
}

export function usernamePlatformId(platformName) {
  const key = normalize(platformName);
  if (!key) return 'any';
  if (USERNAME_PLATFORMS[key]) return key;
  if (EXTRA_ALIASES[key]) return EXTRA_ALIASES[key];
  if (USERNAME_PLATFORM_BY_NAME[key]) return USERNAME_PLATFORM_BY_NAME[key];
  return 'any';
}

function platformFromResolved(entry) {
  if (!entry?.name) return null;
  return {
    name: entry.name,
    usernameId: usernamePlatformId(entry.name),
    url: entry.url || '',
    category: entry.category || 'Gaming'
  };
}

// Words that are never a platform on their own, even if a short alias matches.
const NOT_A_PLATFORM = new Set([
  'a', 'an', 'the', 'my', 'your', 'new', 'account', 'accounts', 'login', 'logins', 'user', 'username',
  'email', 'mail', 'password', 'pass', 'notes', 'note', 'phone', 'site', 'website', 'link', 'app', 'game',
  'service', 'platform', 'panel', 'vault', 'wallet', 'library', 'card', 'save', 'add', 'create', 'make'
]);

function resolveSlice(slice) {
  const resolved = resolvePlatform(slice);
  if (resolved) return platformFromResolved(resolved);
  const id = usernamePlatformId(slice);
  if (id !== 'any' && USERNAME_PLATFORMS[id]) {
    const label = USERNAME_PLATFORMS[id].label.replace(/\s*\(.*\)\s*/g, '').trim();
    const known = resolvePlatform(label) || resolvePlatform(id);
    return platformFromResolved(known) || { name: label, usernameId: id, url: '', category: 'Gaming' };
  }
  return null;
}

/**
 * First platform named in free text, reading left to right. Single letters and
 * filler words ("my account", "the app") never count as a platform.
 * @param {string} text
 */
export function findPlatformMention(text) {
  const value = cleanIntentText(text, 4000).replace(/[^\p{L}\p{N}.+&' -]+/gu, ' ');
  const words = value.split(' ').filter(Boolean);
  for (let i = 0; i < words.length; i += 1) {
    for (let size = Math.min(4, words.length - i); size >= 1; size -= 1) {
      const parts = words.slice(i, i + size);
      const first = parts[0].toLowerCase();
      const last = parts[parts.length - 1].toLowerCase();
      if (NOT_A_PLATFORM.has(first) || NOT_A_PLATFORM.has(last)) continue;
      const slice = parts.join(' ').replace(/[.'&+-]+$/, '');
      if (slice.length < 2) continue;
      const found = resolveSlice(slice);
      if (found) return found;
    }
  }
  return null;
}

/**
 * Known platform for a website link, like https://discord.com/login.
 * @param {string} url
 */
export function platformFromUrl(url) {
  const value = String(url || '').trim();
  if (!value) return null;
  return platformFromResolved(resolvePlatform(value));
}

/**
 * Platform for a name the user typed. Unknown names are kept as typed so a
 * login for any app can still be saved.
 * @param {string} name
 */
export function platformFromName(name) {
  const value = cleanIntentText(name, 80).replace(/^[\s:=-]+|[\s.,;:!?]+$/g, '');
  if (!value) return null;
  const known = resolvePlatform(value) ? platformFromResolved(resolvePlatform(value)) : findPlatformMention(value);
  if (known) return known;
  return { name: value, usernameId: 'any', url: '', category: 'Gaming', custom: true };
}

function scanForPlatform(text) {
  const value = cleanIntentText(text);
  if (!value) return null;

  const direct = resolvePlatform(value);
  if (direct) return platformFromResolved(direct);

  const words = value.split(' ').filter(Boolean);
  for (let size = Math.min(4, words.length); size >= 1; size -= 1) {
    for (let i = 0; i <= words.length - size; i += 1) {
      const slice = words.slice(i, i + size).join(' ');
      const resolved = resolvePlatform(slice);
      if (resolved) return platformFromResolved(resolved);
      const id = usernamePlatformId(slice);
      if (id !== 'any' && USERNAME_PLATFORMS[id]) {
        const label = USERNAME_PLATFORMS[id].label.replace(/\s*\(.*\)\s*/g, '').trim();
        const known = resolvePlatform(label) || resolvePlatform(id);
        return (
          platformFromResolved(known) || {
            name: label,
            usernameId: id,
            url: '',
            category: 'Gaming'
          }
        );
      }
    }
  }
  return null;
}

/**
 * Deterministic parse of a free-text request. Never looks at passwords.
 * @param {string} text
 * @param {{ platform?: string }} [hint]
 */
export function parseAssistantIntent(text, hint = {}) {
  const cleaned = cleanIntentText(text);
  if (isRefusalRequest(cleaned) || isRefusalRequest(hint.platform)) {
    return {
      ok: false,
      refused: true,
      reason: COPY.refusal,
      platform: null,
      text: cleaned,
      usedAi: false
    };
  }

  const hinted = hint.platform ? scanForPlatform(hint.platform) || platformFromResolved(resolvePlatform(hint.platform)) : null;
  const found = hinted || scanForPlatform(cleaned);
  if (!found) {
    return {
      ok: false,
      refused: false,
      reason: cleaned ? COPY.unknownPlatform : COPY.askPlatform,
      platform: null,
      text: cleaned,
      usedAi: false
    };
  }

  return {
    ok: true,
    refused: false,
    reason: '',
    platform: found,
    text: cleaned,
    usedAi: false
  };
}

/** Body sent to POST /api/assistant/intent. Password and vault fields never belong here. */
export function intentRequestBody(text, platform = '') {
  return {
    text: cleanIntentText(text),
    platform: cleanIntentText(platform).slice(0, 80)
  };
}

export function applyAiIntentHint(base, aiPlatform) {
  if (!aiPlatform || base.refused || base.ok) return base;
  const next = parseAssistantIntent(aiPlatform, { platform: aiPlatform });
  if (!next.ok) return base;
  return { ...next, usedAi: true, text: base.text };
}
