import { automaticLogoRules, categoryOptions, platformOptions } from '../../../app/catalog.js';

const REQUIRED_FIELDS = ['platform', 'email', 'password'];
const FIELD_LABELS = {
  platform: 'game or platform',
  email: 'email address',
  password: 'password'
};

const CATEGORY_ALIASES = new Map(
  categoryOptions.flatMap((option) => [
    [option.value.toLowerCase(), option.value],
    [option.label.toLowerCase(), option.value]
  ])
);

const PLATFORM_ALIASES = new Map(
  [
    ...platformOptions
    .filter((platform) => platform.name !== 'Other / Custom')
    .flatMap((platform) => {
      const name = platform.name;
      const compact = name.toLowerCase().replace(/[^a-z0-9]/g, '');
      return [[name.toLowerCase(), name], [compact, name]];
    }),
    ...automaticLogoRules.flatMap((rule) =>
      (rule.aliases || []).flatMap((alias) => [
        [alias.toLowerCase(), rule.label],
        [alias.toLowerCase().replace(/[^a-z0-9]/g, ''), rule.label]
      ])
    )
  ]
);

const FIELD_BOUNDARY =
  '(?=\\s*(?:[,;]|\\n|\\r|$|(?:email|e-mail|username|user name|gamer tag|handle|account id|id|password|pass|display name|name|category|website|url|tags?|notes?)\\s*(?:is|=|:)))';

function cleanValue(value = '') {
  return String(value)
    .trim()
    .replace(/^['"`]|['"`]$/g, '')
    .trim();
}

function labeledValue(input, labels) {
  const labelPattern = labels.join('|');
  const quoted = new RegExp(`(?:${labelPattern})\\s*(?:is|=|:)\\s*(["'\`])(.+?)\\1`, 'i');
  const quotedMatch = input.match(quoted);
  if (quotedMatch) return cleanValue(quotedMatch[2]);
  const plain = new RegExp(`(?:${labelPattern})\\s*(?:is|=|:)\\s*(.+?)${FIELD_BOUNDARY}`, 'i');
  return cleanValue(input.match(plain)?.[1] || '');
}

function labeledListValue(input, labels) {
  const labelPattern = labels.join('|');
  const boundary =
    '(?=\\s*(?:;|\\n|\\r|$|(?:email|e-mail|username|user name|gamer tag|handle|account id|password|pass|display name|category|website|url|notes?)\\s*(?:is|=|:)))';
  const match = input.match(new RegExp(`(?:${labelPattern})\\s*(?:is|=|:)\\s*(.+?)${boundary}`, 'i'));
  return cleanValue(match?.[1] || '');
}

function canonicalPlatform(value = '') {
  const cleaned = cleanValue(value).replace(/\s+(?:account|login)$/i, '').trim();
  if (!cleaned) return '';
  const lower = cleaned.toLowerCase();
  const compact = lower.replace(/[^a-z0-9]/g, '');
  return PLATFORM_ALIASES.get(lower) || PLATFORM_ALIASES.get(compact) || cleaned.replace(/\b\w/g, (letter) => letter.toUpperCase());
}

function escapePattern(value = '') {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function knownPlatformMention(input = '') {
  const value = String(input);
  const candidates = [...PLATFORM_ALIASES.entries()]
    .filter(([alias]) => alias.length > 1)
    .sort(([left], [right]) => right.length - left.length);

  for (const [alias, platform] of candidates) {
    const pattern = new RegExp(`(^|[^a-z0-9])${escapePattern(alias)}(?=$|[^a-z0-9])`, 'i');
    if (pattern.test(value)) return platform;
  }

  return '';
}

function inferredCategory(platform = '') {
  const value = platform.toLowerCase();
  if (/gmail|outlook|proton|icloud|mail/.test(value)) return 'Email';
  if (/discord|instagram|facebook|reddit|tiktok|snapchat|telegram|signal|twitter|\bx\b/.test(value)) return 'Social';
  if (/github|gitlab|slack|notion|dropbox|drive|microsoft 365/.test(value)) return 'Work';
  if (/amazon|ebay|paypal|shop|store/.test(value)) return 'Shopping';
  if (/vpn|netflix|spotify|subscription/.test(value)) return 'VPN';
  return 'Gaming';
}

export function isAccountCreationIntent(value) {
  const input = String(value || '');
  return /\b(?:add|save|store|create)\b[\s\S]{0,80}\b(?:account|login|credentials?)\b/i.test(input);
}

export function parseAccountDraft(value, { expectedField = '', base = {} } = {}) {
  const input = String(value || '').trim();
  const next = { ...base };

  // A recognized product name is more reliable than sentence filler in phrases
  // such as "add an account for Steam".
  let platform = knownPlatformMention(input) || labeledValue(input, ['platform', 'service', 'game']);
  if (!platform) {
    // Keep the article outside the captured platform. A single optional group here
    // lets the lazy platform capture settle on "an" in phrases like
    // "add an Steam account".
    const intentMatch = input.match(/\b(?:add|save|store|create)\s+(?:(?:an?|my)\s+([a-z0-9][a-z0-9 .+_-]{0,38}?)|([a-z0-9][a-z0-9 .+_-]{0,38}?))\s+(?:account|login|credentials?)\b/i);
    platform = intentMatch?.[1] || intentMatch?.[2] || '';
  }
  const email = input.match(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i)?.[0] || labeledValue(input, ['email', 'e-mail']);
  const password = labeledValue(input, ['password', 'pass']);
  const username = labeledValue(input, ['username', 'user name', 'gamer tag', 'handle', 'account id', 'id']);
  const displayName = labeledValue(input, ['display name']);
  const website = labeledValue(input, ['website', 'url']) || input.match(/https?:\/\/[^\s,;]+/i)?.[0] || '';
  const categoryValue = labeledValue(input, ['category']);
  const tagsValue = labeledListValue(input, ['tags?', 'labels?']);
  const notes = labeledValue(input, ['notes?']);

  if (platform) next.platform = canonicalPlatform(platform);
  if (email) next.email = cleanValue(email);
  if (password) next.password = cleanValue(password);
  if (username) next.username = cleanValue(username);
  if (displayName) next.displayName = cleanValue(displayName);
  if (website) next.websiteUrl = cleanValue(website);
  if (categoryValue) next.category = CATEGORY_ALIASES.get(categoryValue.toLowerCase()) || cleanValue(categoryValue);
  if (tagsValue) next.tags = tagsValue.split(/[,|]/).map(cleanValue).filter(Boolean).slice(0, 12);
  if (notes) next.notes = cleanValue(notes);

  const extractedExpected = {
    platform,
    email,
    password,
    username,
    displayName,
    websiteUrl: website,
    category: categoryValue,
    tags: tagsValue,
    notes
  }[expectedField];
  if (expectedField && !extractedExpected) {
    const direct = cleanValue(input);
    if (expectedField === 'platform') next.platform = canonicalPlatform(direct);
    else next[expectedField] = direct;
  }

  if (next.platform && !next.category) next.category = inferredCategory(next.platform);
  if (!next.category) next.category = 'Gaming';
  next.username = next.username || '';
  next.tags = Array.isArray(next.tags) ? next.tags : [];
  next.websiteUrl = next.websiteUrl || '';
  next.notes = next.notes || '';
  next.displayName = next.displayName || '';
  return next;
}

export function missingAccountDraftField(draft = {}) {
  return REQUIRED_FIELDS.find((field) => !String(draft[field] || '').trim()) || '';
}

export function missingAccountDraftPrompt(field) {
  const prompts = {
    platform: 'Sure — which game or platform is this for?',
    email: 'Got it. What email address should I use?',
    password: 'And what password should I save?'
  };
  return prompts[field] || (field ? `What ${FIELD_LABELS[field] || field} should I use?` : '');
}

export function publicAccountDraft(draft = {}) {
  return {
    platform: String(draft.platform || '').trim(),
    email: String(draft.email || '').trim(),
    username: String(draft.username || '').trim(),
    displayName: String(draft.displayName || '').trim(),
    category: String(draft.category || 'Gaming').trim(),
    websiteUrl: String(draft.websiteUrl || '').trim(),
    tags: Array.isArray(draft.tags) ? draft.tags.map(String).slice(0, 12) : [],
    notes: String(draft.notes || '').trim(),
    hasPassword: Boolean(draft.password)
  };
}

export function duplicateAccount(accounts = [], draft = {}) {
  const platform = String(draft.platform || '').trim().toLowerCase();
  const email = String(draft.email || '').trim().toLowerCase();
  const username = String(draft.username || draft.displayName || '').trim().toLowerCase();
  return accounts.find((account) => {
    const accountPlatform = String(account.gameName || account.platform || account.title || '').trim().toLowerCase();
    if (!platform || accountPlatform !== platform) return false;
    const accountEmail = String(account.loginEmail || account.email || '').trim().toLowerCase();
    const accountUsername = String(account.username || account.displayName || '').trim().toLowerCase();
    return (email && accountEmail === email) || (username && accountUsername === username);
  }) || null;
}
