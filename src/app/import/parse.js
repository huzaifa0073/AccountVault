import { normalizeAccount } from '../accounts.js';
import { resolvePlatformBrand, shouldAdoptPlatformName } from '../platform-brand.js';
import { hostnameFromUrl, looksLikeEmail, parseCsv, rowsToRecords } from './csv.js';
import { parseEncryptedBackupText } from '../sync.js';

/**
 * @typedef {object} ImportPreviewItem
 * @property {string} key
 * @property {boolean} selected
 * @property {ReturnType<typeof normalizeAccount>} account
 * @property {string} title
 * @property {string} subtitle
 */

/**
 * @param {Record<string, string>} record
 * @param {string} sourceId
 */
export function recordToAccount(record, sourceId = 'csv') {
  const url = record.url || '';
  const host = hostnameFromUrl(url);
  const name = record.name || host || 'Imported login';
  const username = record.username || '';
  const emailField = record.email || '';
  const password = record.password || '';
  const notesParts = [];
  if (record.notes) notesParts.push(record.notes);
  if (record.folder) notesParts.push(`Folder: ${record.folder}`);
  if (record.totp) notesParts.push(`TOTP secret imported — add to your authenticator separately if needed.`);
  notesParts.push(`Imported from ${sourceLabel(sourceId)}.`);

  const loginEmail = emailField || (looksLikeEmail(username) ? username : '');
  const brand = resolvePlatformBrand({ name, url, host });
  const adoptName = Boolean(brand && shouldAdoptPlatformName(name, host, brand));
  const gameName = adoptName ? brand.label : name;

  return normalizeAccount({
    id: crypto.randomUUID(),
    gameName,
    iconUrl: brand?.logoUrl || '',
    // Hostnames are not tags. Keep a custom title's host only when we are not renaming to the platform.
    service: adoptName ? '' : host || sourceId,
    username: looksLikeEmail(username) && loginEmail === username ? '' : username,
    loginEmail,
    email: loginEmail,
    password,
    category: guessCategory(host || name, url),
    links: url
      ? [
          {
            id: crypto.randomUUID(),
            label: 'Login',
            url: /^[a-z]+:\/\//i.test(url) ? url : `https://${url}`
          }
        ]
      : [],
    notes: notesParts.filter(Boolean).join('\n'),
    status: 'Active',
    favorite: false,
    updatedAt: new Date().toISOString()
  });
}

/** @param {string} sourceId */
function sourceLabel(sourceId) {
  const labels = {
    google: 'Google Password Manager',
    apple: 'Apple Passwords',
    onepassword: '1Password',
    dashlane: 'Dashlane',
    bitwarden: 'Bitwarden',
    lastpass: 'LastPass',
    keepass: 'KeePass',
    csv: 'CSV',
    vault: 'LoginScout'
  };
  return labels[sourceId] || 'password manager';
}

/**
 * @param {string} name
 * @param {string} url
 */
function guessCategory(name, url) {
  const hay = `${name} ${url}`.toLowerCase();
  if (
    /steam|epic|xbox|playstation|nintendo|riot|ubisoft|battle\.net|fortnite|roblox|minecraft|discord\.gg|twitch/.test(
      hay
    )
  ) {
    return 'Gaming';
  }
  if (/github|gitlab|vercel|netlify|aws|cloudflare|digitalocean|heroku/.test(hay)) {
    return 'Work';
  }
  if (/facebook|instagram|twitter|x\.com|tiktok|linkedin|reddit|snapchat/.test(hay)) {
    return 'Social';
  }
  if (/netflix|spotify|hulu|disney|youtube|hbo|primevideo/.test(hay)) {
    return 'Streaming';
  }
  if (/bank|paypal|venmo|chase|wellsfargo|amex|coinbase/.test(hay)) {
    return 'Finance';
  }
  return 'Web';
}

/**
 * Detect whether a CSV looks like a password export.
 * @param {string[]} headers
 */
export function scorePasswordCsv(headers) {
  const set = new Set(headers);
  let score = 0;
  if (set.has('password')) score += 3;
  if (set.has('username') || set.has('email')) score += 2;
  if (set.has('url')) score += 2;
  if (set.has('name')) score += 1;
  return score;
}

/**
 * @param {string} text
 * @param {string} sourceId
 * @returns {{ ok: true, items: ImportPreviewItem[], format: string } | { ok: false, error: string }}
 */
export function parsePasswordManagerCsv(text, sourceId = 'csv') {
  const { headers, records } = rowsToRecords(parseCsv(text));
  if (!headers.length) {
    return { ok: false, error: 'That CSV looks empty.' };
  }

  if (scorePasswordCsv(headers) < 3) {
    return {
      ok: false,
      error:
        'Could not find password columns. Need at least a password column plus username/email or URL.'
    };
  }

  const items = [];
  for (const record of records) {
    const type = String(record.type || '').toLowerCase();
    if (type && type !== 'login' && type !== 'password' && type !== 'entry') continue;
    if (!record.password && !record.username && !record.email) continue;
    if (!record.password && !record.username && !record.url) continue;
    const account = recordToAccount(record, sourceId);
    if (!account.password && !account.username && !account.loginEmail) continue;
    items.push({
      key: account.id,
      selected: true,
      account,
      title: account.gameName || 'Untitled',
      subtitle: [account.loginEmail || account.username, hostnameFromUrl(account.links?.[0]?.url || '')]
        .filter(Boolean)
        .join(' · ')
    });
  }

  if (!items.length) {
    return { ok: false, error: 'No login rows were found in that file.' };
  }

  return { ok: true, items, format: detectFormatLabel(headers, sourceId) };
}

/**
 * @param {string[]} headers
 * @param {string} sourceId
 */
function detectFormatLabel(headers, sourceId) {
  if (sourceId && sourceId !== 'csv' && sourceId !== 'vault') return sourceId;
  const set = new Set(headers);
  if (set.has('loginuri') || set.has('loginusername')) return 'bitwarden';
  if (set.has('grouping') || set.has('extra')) return 'lastpass';
  if (set.has('title') && set.has('location')) return 'onepassword';
  if (set.has('name') && set.has('url') && set.has('username')) return 'google';
  return sourceId || 'csv';
}

/**
 * @param {File} file
 * @param {string} sourceId
 */
export async function parseImportFile(file, sourceId) {
  if (!file) return { ok: false, error: 'Choose a file to import.' };
  const text = await file.text();
  const name = (file.name || '').toLowerCase();

  if (sourceId === 'vault' || name.endsWith('.json') || file.type === 'application/json') {
    const backup = parseEncryptedBackupText(text);
    if (backup.ok) {
      return { ok: true, kind: 'vault-backup', vault: backup.vault };
    }
    // If user picked vault source but file isn't a backup, surface the error
    if (sourceId === 'vault') return backup;
  }

  return { ...parsePasswordManagerCsv(text, sourceId), kind: 'accounts' };
}

/**
 * Deduplicate against existing vault accounts.
 * @param {ImportPreviewItem[]} items
 * @param {Array<{ username?: string, loginEmail?: string, email?: string, password?: string, gameName?: string, links?: Array<{ url?: string }> }>} existing
 */
export function markDuplicates(items, existing = []) {
  const keys = new Set(
    existing.map((a) =>
      [
        (a.loginEmail || a.email || '').toLowerCase(),
        (a.username || '').toLowerCase(),
        a.password || '',
        hostnameFromUrl(a.links?.[0]?.url || '')
      ].join('|')
    )
  );

  return items.map((item) => {
    const a = item.account;
    const key = [
      (a.loginEmail || a.email || '').toLowerCase(),
      (a.username || '').toLowerCase(),
      a.password || '',
      hostnameFromUrl(a.links?.[0]?.url || '')
    ].join('|');
    const duplicate = keys.has(key);
    return {
      ...item,
      duplicate,
      selected: duplicate ? false : item.selected
    };
  });
}
