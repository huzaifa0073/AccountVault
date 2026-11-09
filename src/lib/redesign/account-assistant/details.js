/**
 * Reads account details out of what the user types into Account Assistant:
 * labels ("Username: x", "**Password:** y"), plain sentences ("my password is y"),
 * user:pass pairs, and several accounts in one message.
 *
 * Runs only in the browser. Nothing here calls the network. Passwords and emails
 * found here must never be sent anywhere; use redactDetails() before any text
 * leaves the device.
 */
import { findPlatformMention, platformFromName, platformFromUrl } from './intent.js';

export const ASSISTANT_INPUT_MAX = 4000;
export const MAX_ACCOUNTS_PER_MESSAGE = 10;

const EMAIL_RE = /[A-Z0-9._%+-]+@[A-Z0-9-]+(?:\.[A-Z0-9-]+)*\.[A-Z]{2,}/i;
const EMAIL_RE_G = /[A-Z0-9._%+-]+@[A-Z0-9-]+(?:\.[A-Z0-9-]+)*\.[A-Z]{2,}/gi;
const URL_RE = /\bhttps?:\/\/[^\s<>"']+/i;
const PHONE_RE = /\+?\d[\d\s().-]{5,18}\d/;

/**
 * Labels, keyed by the label with spaces, hyphens and underscores removed.
 * Weak labels are common words, so they need a ":" (or "is") after them, or a
 * value that looks like a login (has a digit or symbol).
 */
const LABELS = {
  username: ['username', 'userid', 'loginname', 'loginid', 'gamertag', 'ingamename', 'riotid', 'epicid', 'psnid', 'accountname'],
  usernameWeak: ['user', 'login', 'handle', 'ign', 'name'],
  email: ['email', 'emailaddress', 'loginemail', 'accountemail'],
  emailWeak: ['mail', 'gmail'],
  password: ['password', 'passwd', 'passcode', 'pwd', 'pword'],
  passwordWeak: ['pass', 'pw'],
  notes: ['notes'],
  notesWeak: ['note', 'comment', 'comments', 'memo'],
  phone: ['phonenumber', 'recoveryphone'],
  phoneWeak: ['phone', 'mobile'],
  website: ['website', 'loginurl'],
  websiteWeak: ['url', 'site'],
  platform: ['platform'],
  platformWeak: ['service', 'game', 'app'],
  extra: [
    'recoveryemail', 'backupemail', 'backupcodes', 'recoverycodes', '2fa', '2fakey', '2fasecret', '2facodes',
    '2fabackupcodes', '2farecoverycodes',
    'authenticatorkey', 'securityquestion', 'securityanswer', 'displayname', 'dateofbirth', 'birthday'
  ],
  extraWeak: ['nickname', 'pin', 'dob']
};

/** Labels as typed, longest first so "user name" wins over "user". */
const LABEL_WORDS = [
  'user name', 'username', 'user id', 'login name', 'login id', 'gamer tag', 'gamertag', 'in game name', 'riot id',
  'epic id', 'psn id', 'account name', 'user', 'login', 'handle', 'ign', 'name',
  'email address', 'e mail address', 'login email', 'account email', 'email', 'e mail', 'mail', 'gmail',
  'pass word', 'password', 'passwd', 'passcode', 'pwd', 'pword', 'pass', 'pw',
  'notes', 'note', 'comments', 'comment', 'memo',
  'phone number', 'recovery phone', 'phone', 'mobile',
  'website', 'login url', 'url', 'site',
  'platform', 'service', 'game', 'app',
  'recovery email', 'backup email', 'backup codes', 'recovery codes', '2fa backup codes', '2fa recovery codes',
  '2fa key', '2fa secret', '2fa codes', '2fa',
  'authenticator key', 'security question', 'security answer', 'display name', 'date of birth', 'birthday',
  'nickname', 'pin', 'dob'
].sort((a, b) => b.length - a.length);

const LABEL_FIELD = new Map();
for (const [group, keys] of Object.entries(LABELS)) {
  const field = group.replace(/Weak$/, '');
  for (const key of keys) LABEL_FIELD.set(key, { field, weak: group.endsWith('Weak') });
}

const LABEL_ALT = LABEL_WORDS.map((label) =>
  label
    .split(' ')
    .map((part) => part.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'))
    .join('[\\s_-]?')
).join('|');

// Optional markdown around labels: **Username:**, *Email*, `Password`.
const MD = '(?:\\*\\*|\\*|`)?';
const SEPARATOR =
  '(\\s*(?:[:=\\uFF1A]|->|=>|\\u2013|\\u2014)\\s*|\\s+-\\s+|\\s+(?:is|are|was|will\\s+be|should\\s+be|to|as)\\s+|\\s*)';
const LABEL_RE = new RegExp(
  `(?<![\\p{L}\\p{N}@._'/:?=&#%+~-])${MD}(?:(?:my|the|your|their|its|account|acc)\\s+)?${MD}(${LABEL_ALT})(?![\\p{L}\\p{N}_'-])${MD}${SEPARATOR}${MD}`,
  'giu'
);

const ACCOUNT_MARKER_RE =
  /(?:^|\n|(?<=[\s,;.]))[ \t]*(?:[-*\u2022][ \t]*)?(?:\*\*|__)?(?:account|acc|acct)[ \t]*(?:#|no\.?|number)?[ \t]*(\d{1,3})(?![\p{L}\p{N}@])(?:\*\*|__)?[ \t]*[:.)\-\u2013\u2014]?(?:\*\*|__)?/giu;
const RULE_LINE_RE = /\n[ \t]*(?:-{3,}|={3,}|\*{3,}|_{3,})[ \t]*(?=\n|$)/g;

/** Filler that is never a login value on its own. */
const STOPWORDS = new Set([
  'a', 'an', 'the', 'is', 'are', 'was', 'be', 'and', 'or', 'to', 'for', 'of', 'on', 'in', 'with', 'my', 'your',
  'our', 'their', 'this', 'that', 'these', 'those', 'it', 'its', "it's", 'i', 'me', 'we', 'you', 'account', 'accounts',
  'login', 'logins', 'details', 'info', 'here', 'below', 'above', 'same', 'new', 'please', 'pls', 'thanks', 'thank',
  'save', 'add', 'create', 'make', 'panel', 'vault', 'wallet', 'library', 'card', 'as', 'from', 'at', 'by', 'will',
  'should', 'would', 'can', 'could', 'also', 'then', 'too', 'plus', 'just', 'none', 'n/a', 'na', 'null', 'blank',
  'empty', 'unknown', 'idk', 'not', 'no', 'yes', 'set', 'sure', 'one', 'manager', 'reset', 'change', 'changed',
  'field', 'there', 'they', 'them', 'he', 'she', 'his', 'her', 'him', 'use', 'uses', 'used', 'using', 'have', 'has',
  'had', 'got', 'get', 'need', 'want', 'like', 'whatever', 'something', 'any', 'all', 'both', 'each', 'every'
]);

/** Words that end a value when the user writes in sentences. */
const CUT_RE =
  /\s+(?:and|&|plus|also|then|please|pls|thanks|thank\s+you|thx|but|so|because|for|on|in|with|from|at|to|which|that|it'?s|its|if|when|or)\s+[\s\S]*$/i;

const CREATE_RE = /\b(?:create|make|new|sign\s?up|register|generate|set\s?up|setup|open\s+(?:a|an|me)\b)/i;
const SAVE_RE = /\b(?:save|add|store|keep|remember|import|put|record|existing|already|have)\b/i;

function looksLikeLogin(value) {
  const text = String(value || '');
  return /[\d@._\-!#$%^&*+=?~]/.test(text) || /[a-z][A-Z]/.test(text);
}

function isStopword(value) {
  return STOPWORDS.has(String(value || '').toLowerCase().replace(/[.,;:!?]+$/, ''));
}

const LABEL_PLATFORM_HINT = { riotid: 'Riot Games', psnid: 'PlayStation', epicid: 'Epic Games', gamertag: 'Xbox' };

function labelKey(raw) {
  return String(raw || '')
    .toLowerCase()
    .replace(/[\s_-]+/g, '');
}

function labelInfo(raw) {
  return LABEL_FIELD.get(labelKey(raw)) || null;
}

function prettyLabel(raw) {
  const text = String(raw || '').replace(/[_-]+/g, ' ').replace(/\s+/g, ' ').trim();
  if (/^2fa/i.test(text)) return text.replace(/^2fa/i, '2FA');
  if (/^dob$/i.test(text)) return 'Date of birth';
  if (/^pin$/i.test(text)) return 'PIN';
  return text.charAt(0).toUpperCase() + text.slice(1);
}

function isExplicit(separator) {
  const sep = String(separator || '');
  return /[:=\uff1a>\u2013\u2014]|\s-\s|\b(?:is|are|was|will\s+be|should\s+be)\b/.test(sep);
}

/** "password is x." reads like a sentence, so a final period is not part of x. */
function isSentenceSeparator(separator) {
  return !/[:=\uff1a>\u2013\u2014]|\s-\s/.test(String(separator || ''));
}

function escapeRegExp(value) {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/** Replace a value only where it stands on its own, never inside another word. */
function replaceToken(text, value, placeholder) {
  if (!value) return text;
  const pattern = new RegExp(`(?<![\\p{L}\\p{N}])${escapeRegExp(value)}(?![\\p{L}\\p{N}])`, 'gu');
  return text.replace(pattern, () => placeholder);
}

const WRAP_PAIRS = { '"': '"', "'": "'", '`': '`', '\u201c': '\u201d', '\u2018': '\u2019', '**': '**', '*': '*' };

/** A value wrapped in quotes, backticks or bold is taken exactly as written. */
function unwrapValue(text) {
  const value = String(text || '');
  for (const [open, close] of Object.entries(WRAP_PAIRS).sort((a, b) => b[0].length - a[0].length)) {
    if (!value.startsWith(open)) continue;
    const end = value.indexOf(close, open.length);
    if (end > open.length) {
      const after = value.slice(end + close.length);
      if (!after || /^[\s,;.)]/.test(after)) return value.slice(open.length, end);
    }
  }
  return null;
}

function tidy(value) {
  return String(value || '')
    .replace(/\s+[-\u2013\u2014|\u2022\u00b7]+\s*$/, '')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Turn the text after a label into a value for that field.
 * @param {string} field
 * @param {string} region text between this label and the next one
 * @param {{ explicit: boolean, lineMode: boolean, sentence?: boolean }} options
 */
function valueFor(field, region, { explicit, lineMode, sentence = false }) {
  let text = String(region || '').replace(/^[\s:=\uff1a>\u2013\u2014-]+/, '');
  const wrapped = unwrapValue(text.trimStart());
  if (wrapped != null && field !== 'notes' && field !== 'extra') return wrapped.trim() ? wrapped : '';

  if (field === 'notes' || field === 'extra') {
    return text
      .replace(/^\s*[-*\u2022]\s+/, '')
      .replace(/\s+[-\u2013\u2014|\u2022\u00b7]+\s*$/, '')
      .replace(/[ \t]+\n/g, '\n')
      .trim();
  }

  // One line only, up to an inline list separator or ", ".
  text = text.split('\n')[0];
  text = text.split(/\s+[-\u2013\u2014|\u2022\u00b7]+\s+/)[0];
  text = text.split(/[,;]\s+/)[0];
  text = text.replace(/\*\*$/, '');

  if (field === 'email') {
    const match = text.match(EMAIL_RE);
    return match ? match[0] : '';
  }
  if (field === 'website') {
    const url = text.match(URL_RE);
    if (url) return url[0].replace(/[.,;)]+$/, '');
    const domain = text.trim().split(/\s+/)[0] || '';
    return /^[\w-]+(\.[\w-]+)+(\/\S*)?$/.test(domain) ? domain : '';
  }
  if (field === 'phone') {
    const match = text.match(PHONE_RE);
    return match ? match[0].trim() : '';
  }

  const structured = explicit && lineMode;
  if (!(field === 'password' && structured)) text = text.replace(CUT_RE, '');
  text = tidy(text);
  if (!text) return '';

  if (field === 'password') {
    if (!structured && /\s/.test(text)) text = text.split(/\s+/)[0];
    text = text.replace(/[,;]+$/, '');
    if (sentence) text = text.replace(/(?<=.)[.!?]$/, '');
    return text;
  }
  if (field === 'platform') return text.replace(/[.,;:!?]+$/, '');
  // username
  text = text.replace(/[.,;:!?)\]]+$/, '');
  if (!lineMode && !explicit && /\s/.test(text)) text = text.split(/\s+/)[0];
  return text;
}

function blankAccount() {
  return {
    platform: null,
    platformLabeled: false,
    username: '',
    email: '',
    password: '',
    notes: '',
    phone: '',
    website: '',
    extras: [],
    guessed: {},
    provided: []
  };
}

function lineStartBefore(text, index) {
  const lineStart = text.lastIndexOf('\n', index - 1) + 1;
  return /^[\s>*\-\u2022\d.)#]*$/.test(text.slice(lineStart, index));
}

/**
 * Every label in the text that reads like a real field.
 * @param {string} text
 */
function findLabels(text) {
  const found = [];
  LABEL_RE.lastIndex = 0;
  let match;
  while ((match = LABEL_RE.exec(text))) {
    const info = labelInfo(match[1]);
    if (!info) continue;
    found.push({
      field: info.field,
      weak: info.weak,
      label: match[1],
      start: match.index,
      valueStart: match.index + match[0].length,
      explicit: isExplicit(match[2]),
      sentence: isSentenceSeparator(match[2]),
      lineMode: lineStartBefore(text, match.index)
    });
    if (match[0].length === 0) LABEL_RE.lastIndex += 1;
  }
  // A quoted value is taken as written, so label words inside it
  // (Password: "my pass phrase") are not labels.
  const quoted = [];
  for (const label of found) {
    const rest = text.slice(label.valueStart);
    const open = rest.match(/^\s*(["'`\u201c\u2018])/);
    if (!open) continue;
    const close = { '"': '"', "'": "'", '`': '`', '\u201c': '\u201d', '\u2018': '\u2019' }[open[1]];
    const from = label.valueStart + open[0].length;
    const end = text.indexOf(close, from);
    const newline = text.indexOf('\n', from);
    if (end > from && (newline === -1 || end < newline)) quoted.push({ start: from, end });
  }
  return found.filter((label) => !quoted.some((span) => label.start >= span.start && label.start < span.end));
}

/**
 * Pick the labels that really carry a value, with each value.
 * @param {string} text
 */
function readFields(text) {
  const labels = findLabels(text);
  const fields = [];
  // Only a real sentence ends with punctuation worth dropping; a short list keeps "Pass#1!" whole.
  const sentenceShaped = text.trim().split(/\s+/).length >= 6;
  for (let i = 0; i < labels.length; i += 1) {
    const label = labels[i];
    if (label.weak && !label.explicit && ['platform', 'notes', 'website', 'phone', 'extra'].includes(label.field)) {
      continue;
    }
    if (label.field === 'notes' || label.field === 'extra') {
      // Notes run until the next label with a ":" (or similar), a blank line, or the end.
      let next = labels.length;
      for (let j = i + 1; j < labels.length; j += 1) {
        if (labels[j].explicit) {
          next = j;
          break;
        }
      }
      let end = next < labels.length ? labels[next].start : text.length;
      const blank = text.slice(label.valueStart, end).search(/\n[ \t]*\n/);
      if (blank !== -1) end = label.valueStart + blank;
      if (label.field === 'extra') {
        const newline = text.slice(label.valueStart, end).indexOf('\n');
        if (newline !== -1) end = label.valueStart + newline;
      }
      const value = valueFor(label.field, text.slice(label.valueStart, end), label);
      if (value) {
        fields.push({ ...label, end, value, ranges: [{ start: label.start, end }] });
      }
      i = next - 1;
      continue;
    }

    const end = i + 1 < labels.length ? labels[i + 1].start : text.length;
    const region = text.slice(label.valueStart, end);
    const lineEnd = region.indexOf('\n');
    const lineMode = label.lineMode && (lineEnd !== -1 || end === text.length);
    let value = valueFor(label.field, region, { explicit: label.explicit, lineMode, sentence: label.sentence && sentenceShaped });
    let valueAt = value ? region.indexOf(value) : -1;

    if (value && !label.explicit) {
      const firstWord = value.split(/\s+/)[0];
      if (isStopword(firstWord) || (label.weak && !looksLikeLogin(value))) value = '';
    }
    if (!value && !label.weak && !label.explicit) {
      // "password for my discord is x", "email I use is x"
      const later = region.slice(0, 48).match(/^(?:[^\n:=]{0,40}?)\s(?:is|=|:)\s+(\S+)/i);
      if (later && !isStopword(later[1])) {
        value = valueFor(label.field, later[1], { explicit: true, lineMode: false, sentence: sentenceShaped });
        valueAt = value ? region.indexOf(later[1]) : -1;
      }
    }
    if (!value) continue;
    // The field ends right after its value, so a platform named later in the
    // sentence ("... password x for my steam") is still found.
    const fallbackEnd = lineEnd === -1 ? region.length : lineEnd;
    const fieldEnd = valueAt === -1 ? fallbackEnd : valueAt + value.length;
    // Only the label and the value are "used up"; words between them
    // ("password for my discord is x") still count when looking for the platform.
    const ranges =
      valueAt === -1
        ? [{ start: label.start, end: label.valueStart + fieldEnd }]
        : [
            { start: label.start, end: label.valueStart },
            { start: label.valueStart + valueAt, end: label.valueStart + fieldEnd }
          ];
    fields.push({ ...label, end: label.valueStart + fieldEnd, value, ranges });
  }
  return fields;
}

const COMBO_RE = /(?<![^\s,;])([^\s:@,;]{2,64}|[^\s:,;]+@[^\s:,;]+\.[a-z]{2,}):([^\s]{2,128})(?![^\s,;])/gi;

function readCombos(text) {
  const combos = [];
  COMBO_RE.lastIndex = 0;
  let match;
  while ((match = COMBO_RE.exec(text))) {
    const left = match[1];
    const right = match[2].replace(/[,;]+$/, '');
    if (labelInfo(left) || /^https?$/i.test(left) || /^\/\//.test(right)) continue;
    if (/^\d{1,2}$/.test(left) && /^\d{2}/.test(right)) continue;
    combos.push({ start: match.index, end: match.index + match[0].length, left, right });
  }
  return combos;
}

function removeRanges(text, ranges) {
  let out = text;
  for (const { start, end } of [...ranges].sort((a, b) => b.start - a.start)) {
    out = `${out.slice(0, start)} ${out.slice(end)}`;
  }
  return out;
}

/** Split on "Account 1", "Account 2" markers and --- lines. */
function splitSegments(text) {
  const cuts = [];
  ACCOUNT_MARKER_RE.lastIndex = 0;
  let match;
  while ((match = ACCOUNT_MARKER_RE.exec(text))) {
    cuts.push({ start: match.index, bodyStart: match.index + match[0].length });
  }
  RULE_LINE_RE.lastIndex = 0;
  while ((match = RULE_LINE_RE.exec(text))) {
    cuts.push({ start: match.index, bodyStart: match.index + match[0].length });
  }
  cuts.sort((a, b) => a.start - b.start);
  if (!cuts.length) return { preamble: '', segments: [text] };
  const preamble = text.slice(0, cuts[0].start);
  const segments = cuts.map((cut, i) => text.slice(cut.bodyStart, i + 1 < cuts.length ? cuts[i + 1].start : text.length));
  return { preamble, segments };
}

const CORE = ['username', 'email', 'password'];

/** Group fields into accounts: a repeated username, email or password starts a new one. */
function groupFields(fields) {
  const groups = [];
  let current = null;
  for (const field of fields) {
    const isCore = CORE.includes(field.field) || field.field === 'platform';
    if (!current || (isCore && current.seen.has(field.field))) {
      current = { start: field.start, fields: [], seen: new Set() };
      groups.push(current);
    }
    current.fields.push(field);
    current.seen.add(field.field);
  }
  return groups;
}

/**
 * Split pasted details into tokens. Lists use commas, newlines, a middle dot, "|" or
 * a spaced "/" or "-". Wrapping quotes and brackets come off; a trailing
 * ".", "!" or "?" stays unless it ends a sentence (6+ words), since passwords
 * often end in one.
 */
function credentialTokens(text) {
  const raw = String(text || '').replace(/\s[\/\-\u2013\u2014]\s/g, ' ');
  const sentence = raw.replace(/[|\u00b7\u2022,;]/g, ' ').trim().split(/\s+/).length >= 6;
  const tokens = raw.split(/[\s,;|\u00b7\u2022]+/).filter(Boolean);
  return tokens
    .map((token, index) => {
      let out = token.replace(/^[("'`*]+|[)"'`*]+$/g, '').replace(/[,;:]+$/, '');
      if (sentence && index === tokens.length - 1) out = out.replace(/[.!?]+$/, '');
      return out;
    })
    .filter(Boolean);
}

/** Of two bare tokens, the one with more digits and symbols is the password. */
function passwordLikeness(token) {
  const value = String(token || '');
  return (value.match(/[^a-z]/gi) || []).length * 2 + value.length / 8;
}

function platformIn(text) {
  return findPlatformMention(String(text || '').replace(EMAIL_RE_G, ' ').replace(URL_RE, ' '));
}

/**
 * Read one block of text (one account, or a list of user:pass lines).
 * @returns {ReturnType<typeof blankAccount>[]}
 */
function readBlock(text, { inheritedPlatform = null, saveIntent = false } = {}) {
  const fields = readFields(text);
  const accounts = [];

  if (fields.some((field) => CORE.includes(field.field))) {
    const groups = groupFields(fields);
    let previousEnd = 0;
    for (const group of groups) {
      const account = blankAccount();
      const valueRanges = [];
      for (const field of group.fields) {
        valueRanges.push(...field.ranges);
        if (field.field === 'platform') {
          account.platform = platformFromName(field.value);
          account.platformLabeled = Boolean(account.platform);
        } else if (field.field === 'extra') {
          account.extras.push(`${prettyLabel(field.label)}: ${field.value}`);
        } else if (field.field === 'username' && EMAIL_RE.test(field.value) && !account.email) {
          account.email = field.value.match(EMAIL_RE)[0];
        } else if (field.field === 'notes') {
          account.notes = account.notes ? `${account.notes}\n${field.value}` : field.value;
        } else if (!account[field.field]) {
          account[field.field] = field.value;
        }
      }
      const groupEnd = Math.max(...group.fields.map((field) => field.end));
      if (!account.platform) {
        const around = removeRanges(text.slice(previousEnd, groupEnd), valueRanges.map((r) => ({
          start: r.start - previousEnd,
          end: r.end - previousEnd
        })).filter((r) => r.start >= 0));
        account.platform = platformIn(around);
      }
      previousEnd = groupEnd;
      accounts.push(account);
    }
    // A platform named only after the details ("... (it's for steam)").
    const leftover = removeRanges(text, fields.flatMap((field) => field.ranges));
    for (const account of accounts) {
      if (!account.platform && account.website) account.platform = platformFromUrl(account.website);
      if (!account.platform && accounts.length === 1) account.platform = platformIn(leftover);
    }
    // One account with some labels and some bare parts: "Discord, NightOwl7, x@y.com, password Hunter#2049".
    if (accounts.length === 1) {
      const [account] = accounts;
      if (!account.email) account.email = leftover.match(EMAIL_RE)?.[0] || '';
      if (!account.username) {
        const platformWords = new Set(String(account.platform?.name || '').toLowerCase().split(/\s+/));
        const bare = credentialTokens(leftover.replace(EMAIL_RE_G, ' ').replace(URL_RE, ' ')).filter((token) => {
          const lower = token.toLowerCase();
          return !isStopword(lower) && !platformWords.has(lower) && !labelInfo(lower) && !CREATE_RE.test(token) && !SAVE_RE.test(token) && looksLikeLogin(token);
        });
        if (bare.length === 1 && bare[0] !== account.password) {
          account.username = bare[0];
          account.guessed = { ...(account.guessed || {}), username: true };
        }
      }
    }
  } else {
    const combos = readCombos(text);
    if (combos.length) {
      let previousEnd = 0;
      combos.forEach((combo, index) => {
        const account = blankAccount();
        if (EMAIL_RE.test(combo.left)) account.email = combo.left;
        else account.username = combo.left;
        account.password = combo.right;
        const nextStart = index + 1 < combos.length ? combos[index + 1].start : text.length;
        account.platform =
          platformIn(text.slice(previousEnd, combo.start)) || platformIn(text.slice(combo.end, nextStart).split('\n')[0]);
        previousEnd = combo.end;
        accounts.push(account);
      });
      for (const field of fields) {
        if (field.field === 'notes' && accounts.length === 1) accounts[0].notes = field.value;
        if (field.field === 'platform' && accounts.length === 1) accounts[0].platform = platformFromName(field.value);
      }
    } else {
      // No labels: an email anywhere, plus a careful guess for "discord name123 Pass@word".
      const account = blankAccount();
      const email = text.match(EMAIL_RE);
      if (email) account.email = email[0];
      for (const field of fields) {
        if (field.field === 'platform') {
          account.platform = platformFromName(field.value);
          account.platformLabeled = Boolean(account.platform);
        }
        if (field.field === 'notes') account.notes = field.value;
        if (field.field === 'phone') account.phone = field.value;
        if (field.field === 'website') account.website = field.value;
        if (field.field === 'extra') account.extras.push(`${prettyLabel(field.label)}: ${field.value}`);
      }
      const consumed = removeRanges(text, fields.flatMap((field) => field.ranges));
      if (!account.platform) account.platform = platformIn(consumed);
      if (!account.platform && account.website) account.platform = platformFromUrl(account.website);
      if (saveIntent && (account.platform || inheritedPlatform)) {
        const platformWords = new Set(
          String(account.platform?.name || inheritedPlatform?.name || '')
            .toLowerCase()
            .split(/\s+/)
        );
        let leftovers = credentialTokens(consumed.replace(EMAIL_RE_G, ' ')).filter((token) => {
          const lower = token.toLowerCase();
          return !isStopword(lower) && !platformWords.has(lower) && !labelInfo(lower) && !CREATE_RE.test(token) && !SAVE_RE.test(token);
        });
        if (leftovers.length > 2) leftovers = leftovers.filter(looksLikeLogin);
        if (leftovers.length === 2) {
          // "discord NightOwl7 Pass@word1" or, with an email too, "Discord, NightOwl7, x@y.com, Pass@word1" with dots between.
          const [first, second] = leftovers;
          const swap = account.email && passwordLikeness(first) > passwordLikeness(second);
          account.username = swap ? second : first;
          account.password = swap ? first : second;
          account.guessed = { username: true, password: true };
        } else if (leftovers.length === 1 && account.email && looksLikeLogin(leftovers[0])) {
          account.password = leftovers[0];
          account.guessed = { password: true };
        }
      }
      if (account.email || account.password || account.username || account.platform || account.notes) {
        accounts.push(account);
      }
    }
  }

  // "Riot ID: x" names the platform even when the user never says "Riot".
  const hinted = fields.find((field) => LABEL_PLATFORM_HINT[labelKey(field.label)]);
  let carry = inheritedPlatform;
  for (const account of accounts) {
    if (!account.platform && hinted) account.platform = platformFromName(LABEL_PLATFORM_HINT[labelKey(hinted.label)]);
    // Logins listed under one platform heading share it.
    if (!account.platform && carry) account.platform = carry;
    if (account.platform) carry = account.platform;
  }
  return accounts;
}

function finishAccount(account) {
  const notes = [account.notes, ...account.extras].filter(Boolean).join('\n');
  const provided = ['username', 'email', 'password', 'phone', 'website'].filter((key) => account[key]);
  if (notes) provided.push('notes');
  return {
    platform: account.platform,
    platformLabeled: account.platformLabeled,
    username: account.username,
    email: account.email,
    password: account.password,
    notes,
    phone: account.phone,
    website: account.website,
    guessed: account.guessed,
    provided
  };
}

function hasDetails(account) {
  return Boolean(account.username || account.email || account.password || account.notes || account.phone);
}

/**
 * Read every account in a message.
 * @param {string} input
 * @returns {{
 *   accounts: ReturnType<typeof finishAccount>[],
 *   wantsNew: boolean,
 *   wantsSave: boolean,
 *   truncated: boolean
 * }}
 */
export function parseAccountMessage(input) {
  const text = String(input ?? '')
    .slice(0, ASSISTANT_INPUT_MAX)
    .replace(/\r\n?/g, '\n')
    .replace(/[\u00a0\u2007\u202f]/g, ' ')
    .replace(/[\u200b-\u200d\ufeff\u2060]/g, '');
  const wantsNew = CREATE_RE.test(text);
  const wantsSave = SAVE_RE.test(text);
  const { preamble, segments } = splitSegments(text);
  const preamblePlatform = preamble ? platformIn(removeRanges(preamble, readFields(preamble))) : null;

  let accounts = [];
  let previous = preamblePlatform;
  for (const segment of segments) {
    const read = readBlock(segment, { inheritedPlatform: previous, saveIntent: wantsSave || !wantsNew });
    for (const account of read) {
      accounts.push(account);
      if (account.platform) previous = account.platform;
    }
    if (!read.length && segments.length > 1) {
      // A marker with only a platform still counts, so "Account 2: Steam" is not lost.
      const platform = platformIn(segment);
      if (platform) previous = platform;
    }
  }
  if (preamble && (readFields(preamble).some((field) => CORE.includes(field.field)) || readCombos(preamble).length)) {
    const fromPreamble = readBlock(preamble, { saveIntent: wantsSave || !wantsNew });
    accounts = [...fromPreamble, ...accounts];
  }

  const finished = accounts.map(finishAccount).filter((account) => hasDetails(account) || account.platform);
  const withDetails = finished.filter(hasDetails);
  const list = withDetails.length ? withDetails : finished.slice(0, 1);
  return {
    accounts: list.slice(0, MAX_ACCOUNTS_PER_MESSAGE),
    wantsNew,
    wantsSave,
    truncated: list.length > MAX_ACCOUNTS_PER_MESSAGE || String(input ?? '').length > ASSISTANT_INPUT_MAX
  };
}

function secretValues(parsed) {
  const values = [];
  for (const account of parsed?.accounts || []) {
    for (const key of ['password', 'username', 'email', 'phone', 'notes']) {
      if (account[key]) values.push({ key, value: String(account[key]) });
    }
  }
  return values.sort((a, b) => b.value.length - a.value.length);
}

/**
 * Text that is safe to send to the server: every value the user typed is
 * replaced with a placeholder, and any other email address is removed.
 * @param {string} text
 * @param {ReturnType<typeof parseAccountMessage>} [parsed]
 */
export function redactDetails(text, parsed = parseAccountMessage(text)) {
  let out = String(text ?? '');
  for (const { key, value } of secretValues(parsed)) {
    out = key === 'notes' ? out.split(value).join('[notes]') : replaceToken(out, value, `[${key}]`);
  }
  out = out.replace(EMAIL_RE_G, '[email]');
  for (const combo of readCombos(out)) out = out.split(`${combo.left}:${combo.right}`).join('[login]');
  return out;
}

/**
 * The user's own message as shown in the chat, with passwords hidden.
 * @param {string} text
 * @param {ReturnType<typeof parseAccountMessage>} [parsed]
 */
export function maskSecrets(text, parsed = parseAccountMessage(text)) {
  let out = String(text ?? '');
  const secrets = (parsed?.accounts || [])
    .map((account) => String(account.password || ''))
    .filter(Boolean)
    .sort((a, b) => b.length - a.length);
  for (const secret of secrets) out = replaceToken(out, secret, '\u2022'.repeat(8));
  return out;
}

/**
 * The message is a plain value for the field the assistant just asked for,
 * like "Owl#2049" after "What is the password?".
 * @param {string} text
 * @param {string} field
 */
export function answerForField(text, field) {
  let value = String(text ?? '').trim();
  if (!value || value.length > 200) return '';
  const wrapped = unwrapValue(value);
  if (wrapped != null) return wrapped;
  value = value.replace(/^(?:it'?s|it\s+is|its|use|try|the\s+\w+\s+is|my\s+\w+\s+is|\w+\s+is)\s+/i, '');
  if (field === 'platform') {
    return value.split('\n')[0].replace(/[.!?]+$/, '').trim().split(/\s+/).length <= 4 ? value.replace(/[.!?]+$/, '').trim() : '';
  }
  if (field === 'email') return value.match(EMAIL_RE)?.[0] || '';
  if (field === 'notes') return value;
  if (/\s/.test(value)) return '';
  return field === 'password' ? value : value.replace(/[.,;!?]+$/, '');
}
