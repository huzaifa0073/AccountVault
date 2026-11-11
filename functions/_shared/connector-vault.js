/**
 * Server-side vault access for the AI connector.
 *
 * Only signed-in vaults (keyMode 'google') can be opened here: their AES key
 * lives in vault_google_keys (see functions/api/vault.js). PIN vaults are
 * encrypted with the user's PIN, which the server never has.
 *
 * Existing accounts are passed through untouched; the app normalizes them when
 * it decrypts. Writes use the same optimistic revision check as /api/vault, so
 * an open app gets a 409 on its next save and merges the AI's change in.
 */
import { canStoreAccountCount, recordVaultUsage } from './billing.js';
import { googleKeyFor } from './vault-keys.js';
import { finishVaultSignup } from './vault-signup.js';
import { parseAccountTags, serializeAccountTags } from '../../src/app/tags.js';

export const CATEGORIES = Object.freeze(['Gaming', 'Email', 'VPN', 'Social', 'Shopping', 'Work', 'Other']);
export const STATUSES = Object.freeze(['Active', 'Obsolete', 'Expired']);

export class VaultAccessError extends Error {
  constructor(message, code) {
    super(message);
    this.code = code;
  }
}

function bytesToBase64(bytes) {
  const chunkSize = 0x8000;
  let binary = '';
  for (let i = 0; i < bytes.length; i += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
  }
  return btoa(binary);
}

function base64ToBytes(base64) {
  return Uint8Array.from(atob(base64), (char) => char.charCodeAt(0));
}

async function vaultKey(env, userId) {
  const row = await env.DB.prepare('SELECT key_b64 FROM vault_google_keys WHERE user_id = ?').bind(userId).first();
  if (!row?.key_b64) return null;
  return crypto.subtle.importKey('raw', base64ToBytes(row.key_b64), { name: 'AES-GCM' }, false, [
    'encrypt',
    'decrypt'
  ]);
}

async function openVault(env, userId) {
  const row = await env.DB.prepare('SELECT vault_json, updated_at FROM vault_users WHERE username = ?')
    .bind(userId)
    .first();
  if (!row?.vault_json) {
    throw new VaultAccessError('This LoginScout account has no vault yet. Open loginscout.com/app once to create it.', 'no_vault');
  }
  const stored = JSON.parse(row.vault_json);
  if (stored.keyMode !== 'google') {
    throw new VaultAccessError(
      'This vault is locked with a PIN, which LoginScout cannot open for AI apps. Open loginscout.com/app to finish moving it to your sign-in.',
      'pin_vault'
    );
  }
  const key = await vaultKey(env, userId);
  if (!key) throw new VaultAccessError('This vault cannot be opened right now. Try again in a moment.', 'no_key');
  const plain = await crypto.subtle.decrypt(
    { name: 'AES-GCM', iv: base64ToBytes(stored.iv) },
    key,
    base64ToBytes(stored.ciphertext)
  );
  const parsed = JSON.parse(new TextDecoder().decode(plain));
  const payload = Array.isArray(parsed)
    ? { accounts: parsed, profile: { displayName: '', avatarUrl: '' } }
    : { ...parsed, accounts: Array.isArray(parsed?.accounts) ? parsed.accounts : [] };
  return { payload, stored, key, revision: row.updated_at };
}

async function sealVault(payload, stored, key) {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const ciphertext = await crypto.subtle.encrypt(
    { name: 'AES-GCM', iv },
    key,
    new TextEncoder().encode(JSON.stringify(payload))
  );
  return {
    version: 1,
    keyMode: 'google',
    kdf: 'SERVER-MANAGED-RANDOM-KEY',
    cipher: 'AES-GCM-256',
    salt: stored.salt,
    iv: bytesToBase64(iv),
    ciphertext: bytesToBase64(new Uint8Array(ciphertext)),
    updatedAt: new Date().toISOString()
  };
}

function nextRevision() {
  return `${new Date().toISOString()}#${crypto.randomUUID()}`;
}

/** Decrypt, change, re-encrypt and save. Retries when another device saved in between. */
async function changeVault(env, userId, mutate) {
  for (let attempt = 0; attempt < 3; attempt += 1) {
    const vault = await openVault(env, userId);
    const result = await mutate(vault.payload);
    const sealed = await sealVault(vault.payload, vault.stored, vault.key);
    const update = await env.DB.prepare(
      'UPDATE vault_users SET vault_json = ?, updated_at = ? WHERE username = ? AND updated_at = ?'
    )
      .bind(JSON.stringify(sealed), nextRevision(), userId, vault.revision)
      .run();
    if (Number(update.meta?.changes ?? 0) > 0) {
      await recordVaultUsage(env, userId, vault.payload.accounts.length);
      return result;
    }
  }
  throw new VaultAccessError('The vault was busy saving on another device. Try again.', 'conflict');
}

/**
 * Someone connecting an AI app before ever opening LoginScout: create the same empty
 * signed-in vault /app would create on first visit (key in vault_google_keys, blob in
 * vault_users), plus the usual signup records. Returns false if a vault already exists.
 */
export async function createSignedInVault(env, { userId, displayName = '', provider = 'google', attribution, referral, waitUntil }) {
  const key = await crypto.subtle.importKey('raw', base64ToBytes(await googleKeyFor(env, userId)), { name: 'AES-GCM' }, false, [
    'encrypt',
    'decrypt'
  ]);
  const salt = bytesToBase64(crypto.getRandomValues(new Uint8Array(16)));
  const sealed = await sealVault(
    { accounts: [], profile: { displayName: text(displayName, 80), avatarUrl: '' }, deleted: [] },
    { salt },
    key
  );
  const insert = await env.DB.prepare(
    `INSERT OR IGNORE INTO vault_users (username, auth_hash, vault_json, created_at, updated_at) VALUES (?, ?, ?, ?, ?)`
  )
    .bind(userId, 'google-managed', JSON.stringify(sealed), new Date().toISOString(), nextRevision())
    .run();
  if (Number(insert.meta?.changes ?? 0) === 0) return false;
  await finishVaultSignup(env, waitUntil, { username: userId, accountCount: 0, provider, attribution, referral });
  return true;
}

function text(value, max = 500) {
  return String(value ?? '').trim().slice(0, max);
}

function hostOf(url) {
  try {
    return new URL(/^[a-z]+:\/\//i.test(url) ? url : `https://${url}`).hostname.replace(/^www\./, '');
  } catch {
    return '';
  }
}

export function accountName(account) {
  return text(account.gameName || account.service || hostOf(account.websiteUrl || '') || 'Untitled login', 120);
}

/** What search returns: enough to pick the right login, never a secret. */
export function loginSummary(account) {
  return {
    id: String(account.id || ''),
    name: accountName(account),
    username: text(account.username, 200),
    email: text(account.loginEmail || account.email, 200),
    website: text(account.websiteUrl, 300),
    category: text(account.category || 'Gaming', 40),
    tags: parseAccountTags(account.service && account.service !== account.gameName ? account.service : ''),
    status: text(account.status || 'Active', 20),
    favorite: Boolean(account.favorite),
    has_password: Boolean(account.password),
    updated_at: text(account.updatedAt, 40)
  };
}

/** Everything the app shows for one login, including the password. */
export function loginDetails(account) {
  return {
    ...loginSummary(account),
    password: String(account.password ?? ''),
    recovery: String(account.recovery ?? ''),
    notes: String(account.notes ?? ''),
    links: (Array.isArray(account.links) ? account.links : []).map((link) => ({
      label: text(link?.label, 120),
      url: text(link?.url, 500)
    })),
    linked_accounts: (Array.isArray(account.linkedAccounts) ? account.linkedAccounts : []).map((item) => ({
      type: text(item?.type, 60),
      label: text(item?.label, 120),
      value: text(item?.value, 300)
    }))
  };
}

function searchableText(account) {
  const summary = loginSummary(account);
  return [summary.name, summary.username, summary.email, summary.website, hostOf(summary.website), ...summary.tags]
    .join(' ')
    .toLowerCase();
}

export function searchAccounts(accounts, query = '', limit = 20) {
  const words = String(query || '')
    .toLowerCase()
    .split(/\s+/)
    .filter(Boolean);
  const q = words.join(' ');
  const matches = accounts.filter((account) => {
    const haystack = searchableText(account);
    return words.every((word) => haystack.includes(word));
  });
  const rank = (account) => {
    const name = accountName(account).toLowerCase();
    if (q && name === q) return 0;
    if (q && name.startsWith(q)) return 1;
    return 2;
  };
  matches.sort(
    (a, b) =>
      rank(a) - rank(b) ||
      Number(Boolean(b.favorite)) - Number(Boolean(a.favorite)) ||
      String(b.updatedAt || '').localeCompare(String(a.updatedAt || ''))
  );
  return { total: matches.length, logins: matches.slice(0, limit).map(loginSummary) };
}

export async function searchLogins(env, userId, { query = '', limit = 20 } = {}) {
  const { payload } = await openVault(env, userId);
  const size = Math.min(Math.max(Number.parseInt(limit, 10) || 20, 1), 50);
  return { vault_size: payload.accounts.length, ...searchAccounts(payload.accounts, query, size) };
}

export async function getLogin(env, userId, id) {
  const { payload } = await openVault(env, userId);
  const account = payload.accounts.find((item) => String(item.id) === String(id || ''));
  if (!account) throw new VaultAccessError('No login has that id. Use search_logins to find the right id.', 'not_found');
  return loginDetails(account);
}

/** Fields an AI app may set. Each one is optional on update; name is required on add. */
function editableFields(input = {}) {
  const fields = {};
  if (input.name !== undefined) fields.gameName = text(input.name, 120);
  if (input.username !== undefined) fields.username = text(input.username, 200);
  if (input.email !== undefined) {
    fields.loginEmail = text(input.email, 200);
    fields.email = fields.loginEmail;
  }
  if (input.password !== undefined) fields.password = String(input.password ?? '').slice(0, 1000);
  if (input.website !== undefined) fields.websiteUrl = text(input.website, 300);
  if (input.recovery !== undefined) fields.recovery = String(input.recovery ?? '').slice(0, 5000);
  if (input.notes !== undefined) fields.notes = String(input.notes ?? '').slice(0, 10000);
  if (input.tags !== undefined) {
    const tags = Array.isArray(input.tags) ? input.tags.join(',') : String(input.tags ?? '');
    fields.service = serializeAccountTags(parseAccountTags(tags));
  }
  if (input.category !== undefined) {
    if (!CATEGORIES.includes(input.category)) {
      throw new VaultAccessError(`category must be one of: ${CATEGORIES.join(', ')}.`, 'invalid_input');
    }
    fields.category = input.category;
  }
  if (input.status !== undefined) {
    if (!STATUSES.includes(input.status)) {
      throw new VaultAccessError(`status must be one of: ${STATUSES.join(', ')}.`, 'invalid_input');
    }
    fields.status = input.status;
  }
  return fields;
}

export async function addLogin(env, userId, input = {}) {
  const fields = editableFields(input);
  if (!fields.gameName) throw new VaultAccessError('name is required, for example "Steam" or "Epic Games".', 'invalid_input');

  return changeVault(env, userId, async (payload) => {
    const storage = await canStoreAccountCount(env, userId, payload.accounts.length + 1);
    if (!storage.allowed) {
      throw new VaultAccessError(
        `The vault is full: the ${storage.entitlement.plan} plan holds ${storage.entitlement.limit} logins. The user can upgrade at loginscout.com/pricing.`,
        'account_limit'
      );
    }
    const now = new Date().toISOString();
    const account = {
      gameName: '',
      iconUrl: '',
      service: '',
      displayName: '',
      username: '',
      loginEmail: '',
      email: '',
      password: '',
      category: 'Gaming',
      linkedAccounts: [],
      links: [],
      websiteUrl: '',
      logoManual: false,
      status: 'Active',
      expiresAt: '',
      recovery: '',
      notes: '',
      verifiedAt: '',
      favorite: false,
      ...fields,
      createdAt: now,
      updatedAt: now,
      id: crypto.randomUUID()
    };
    payload.accounts.push(account);
    return loginSummary(account);
  });
}

export async function updateLogin(env, userId, id, input = {}) {
  const fields = editableFields(input);
  if (fields.gameName === '') throw new VaultAccessError('name cannot be empty.', 'invalid_input');
  if (!Object.keys(fields).length) throw new VaultAccessError('Give at least one field to change.', 'invalid_input');

  return changeVault(env, userId, async (payload) => {
    const index = payload.accounts.findIndex((item) => String(item.id) === String(id || ''));
    if (index === -1) throw new VaultAccessError('No login has that id. Use search_logins to find the right id.', 'not_found');
    const account = { ...payload.accounts[index], ...fields, updatedAt: new Date().toISOString() };
    payload.accounts[index] = account;
    return loginSummary(account);
  });
}
