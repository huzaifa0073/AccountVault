/** Shared CSV helpers for password-manager imports. */

/**
 * @param {string} text
 * @returns {string[][]}
 */
export function parseCsv(text) {
  const rows = [];
  let row = [];
  let cell = '';
  let inQuotes = false;

  const pushCell = () => {
    row.push(cell);
    cell = '';
  };
  const pushRow = () => {
    // Ignore trailing empty lines
    if (row.length === 1 && row[0] === '' && rows.length > 0) {
      row = [];
      return;
    }
    rows.push(row);
    row = [];
  };

  const input = String(text || '').replace(/^\uFEFF/, '');
  for (let i = 0; i < input.length; i += 1) {
    const ch = input[i];
    const next = input[i + 1];

    if (inQuotes) {
      if (ch === '"' && next === '"') {
        cell += '"';
        i += 1;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        cell += ch;
      }
      continue;
    }

    if (ch === '"') {
      inQuotes = true;
    } else if (ch === ',') {
      pushCell();
    } else if (ch === '\n') {
      pushCell();
      pushRow();
    } else if (ch === '\r') {
      // skip CR; LF handles the row break
    } else {
      cell += ch;
    }
  }

  if (cell.length || row.length) {
    pushCell();
    pushRow();
  }

  return rows;
}

/**
 * @param {string[][]} rows
 * @returns {{ headers: string[], records: Record<string, string>[] }}
 */
export function rowsToRecords(rows) {
  if (!rows.length) return { headers: [], records: [] };
  const headers = rows[0].map((h) => String(h || '').trim());
  const normalizedHeaders = headers.map(normalizeHeaderKey);
  const records = [];

  for (let i = 1; i < rows.length; i += 1) {
    const raw = rows[i];
    if (!raw || raw.every((c) => !String(c || '').trim())) continue;
    /** @type {Record<string, string>} */
    const record = {};
    for (let c = 0; c < normalizedHeaders.length; c += 1) {
      const key = normalizedHeaders[c];
      if (!key) continue;
      const value = String(raw[c] ?? '').trim();
      if (!(key in record) || !record[key]) record[key] = value;
    }
    records.push(record);
  }

  return { headers: normalizedHeaders, records };
}

/** @param {string} header */
export function normalizeHeaderKey(header) {
  const h = String(header || '')
    .trim()
    .toLowerCase()
    .replace(/[\s_-]+/g, '');

  const map = {
    name: 'name',
    title: 'name',
    account: 'name',
    accountname: 'name',
    itemname: 'name',
    url: 'url',
    uri: 'url',
    loginuri: 'url',
    website: 'url',
    webSite: 'url',
    site: 'url',
    location: 'url',
    hostname: 'url',
    username: 'username',
    user: 'username',
    login: 'username',
    loginusername: 'username',
    loginname: 'username',
    userName: 'username',
    email: 'email',
    login_email: 'email',
    loginemail: 'email',
    password: 'password',
    pass: 'password',
    loginpassword: 'password',
    passwd: 'password',
    notes: 'notes',
    note: 'notes',
    extrainfo: 'notes',
    extra: 'notes',
    comments: 'notes',
    loginnotes: 'notes',
    totp: 'totp',
    otpauth: 'totp',
    onetimepassword: 'totp',
    logintotp: 'totp',
    grouping: 'folder',
    folder: 'folder',
    group: 'folder',
    category: 'folder',
    vault: 'folder',
    type: 'type'
  };

  return map[h] || h;
}

/**
 * @param {string} url
 * @returns {string}
 */
export function hostnameFromUrl(url) {
  const raw = String(url || '').trim();
  if (!raw) return '';
  try {
    const withProtocol = /^[a-z]+:\/\//i.test(raw) ? raw : `https://${raw}`;
    return new URL(withProtocol).hostname.replace(/^www\./i, '');
  } catch {
    return raw.replace(/^https?:\/\//i, '').split('/')[0] || raw;
  }
}

/**
 * @param {string} value
 */
export function looksLikeEmail(value) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(value || '').trim());
}
