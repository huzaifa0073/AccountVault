import { isValidEmail } from '../../../app/accounts.js';
import { generateStrongPassword } from '../../../app/credentials.js';
import { generateUsernames } from '../../free-tools/usernames.js';
import { requestAiNames } from '../../free-tools/ai-usernames.js';
import { toAddForm } from '../account-adapter.js';
import { assistantNotes, COPY } from './copy.js';
import { officialSignupUrl } from './signup-links.js';

export const SUGGESTED_NAME_COUNT = 6;

export function generateAssistantPassword() {
  return generateStrongPassword(20);
}

export function suggestLocalUsernames(platformId, count = SUGGESTED_NAME_COUNT) {
  return generateUsernames({
    platform: platformId || 'any',
    vibe: 'sweaty',
    numbers: true,
    count
  });
}

/**
 * Existing AI gamertag generator. Failures fall back to local names.
 * @param {{ platformId: string, prompt?: string }} options
 * @param {typeof fetch} [fetcher]
 */
export async function suggestAiUsernames({ platformId, prompt = '' }, fetcher = globalThis.fetch) {
  try {
    const names = await requestAiNames(
      {
        prompt: prompt || `${platformId} gamer name`,
        platform: platformId || 'any',
        vibe: 'sweaty',
        numbers: true
      },
      fetcher
    );
    return Array.isArray(names) ? names.slice(0, SUGGESTED_NAME_COUNT) : [];
  } catch {
    return [];
  }
}

/**
 * A card for the chat.
 * - mode 'create' (default): a new login. Missing username and password are
 *   suggested and generated on this device.
 * - mode 'save': a login the user already has. Only what they typed is used;
 *   nothing is invented, and a missing password is asked for.
 */
export function buildAssistantDraft({
  platform,
  username = '',
  suggestions = [],
  email = '',
  password = '',
  notes = '',
  phone = '',
  website = '',
  burnerOrderId = '',
  keepInbox = false,
  mode = 'create',
  guessed = {},
  provided = []
}) {
  const name = String(platform?.name || platform || '').trim();
  const create = mode !== 'save';
  const chosen = String(username || (create ? suggestions[0] : '') || '').trim();
  const signupUrl = officialSignupUrl(name);
  return {
    mode: create ? 'create' : 'save',
    platform: name,
    usernameId: platform?.usernameId || 'any',
    category: platform?.category || 'Gaming',
    username: chosen,
    suggestions: create && !username ? suggestions.filter(Boolean) : [],
    email: String(email || '').trim(),
    password: password || (create ? generateAssistantPassword() : ''),
    notes: notes || (create ? assistantNotes(name) : ''),
    phone: String(phone || '').trim(),
    burnerOrderId: String(burnerOrderId || '').trim(),
    keepInbox: Boolean(keepInbox),
    mintedInbox: false,
    websiteUrl: create ? signupUrl : String(website || platform?.url || '').trim(),
    signupUrl,
    guessed: { ...guessed },
    provided: [...provided]
  };
}

/**
 * What still blocks saving this card, if anything.
 * @returns {'' | 'platform' | 'password' | 'email'}
 */
export function missingForSave(draft = {}) {
  if (!String(draft.platform || '').trim()) return 'platform';
  if (!draft.password) return 'password';
  const email = String(draft.email || '').trim();
  if (email && email !== COPY.sampleInbox && !isValidEmail(email)) return 'email';
  return '';
}

function norm(value) {
  return String(value || '').trim().toLowerCase();
}

/**
 * An account already in the vault for the same platform and login.
 * @param {any[]} accounts vault accounts
 * @param {{ platform?: string, username?: string, email?: string }} draft
 */
export function findDuplicateAccount(accounts = [], draft = {}) {
  const platform = norm(draft.platform);
  const username = norm(draft.username);
  const email = norm(draft.email);
  if (!platform || (!username && !email)) return null;
  return (
    (Array.isArray(accounts) ? accounts : []).find((account) => {
      if (!account || norm(account.gameName || account.platform || account.title) !== platform) return false;
      const theirUsername = norm(account.username || account.displayName);
      const theirEmail = norm(account.loginEmail || account.email);
      if (username && theirUsername && username !== theirUsername) return false;
      return Boolean((username && username === theirUsername) || (email && email === theirEmail));
    }) || null
  );
}

/** Safe view for UI persistence / tests. Password stays on the live draft only. */
export function draftSaveControl({ busy = false, saved = false, missing = '', duplicate = false } = {}) {
  if (saved) return { disabled: true, label: COPY.savedLabel };
  if (busy) return { disabled: true, label: COPY.savingLabel };
  if (missing === 'platform') return { disabled: true, label: COPY.needPlatformLabel };
  if (missing === 'password') return { disabled: true, label: COPY.addPasswordLabel };
  if (missing === 'email') return { disabled: true, label: COPY.fixEmailLabel };
  return { disabled: false, label: duplicate ? COPY.saveAnywayLabel : COPY.saveLabel };
}

export function publicAssistantDraft(draft = {}) {
  return {
    platform: draft.platform || '',
    username: draft.username || '',
    email: draft.email || '',
    phone: draft.phone || '',
    burnerOrderId: draft.burnerOrderId || '',
    notes: draft.notes || '',
    signupUrl: draft.signupUrl || '',
    hasPassword: Boolean(draft.password)
  };
}

export function draftToAddForm(draft) {
  const phone = String(draft.phone || '').trim();
  const email = String(draft.email || '').trim() === COPY.sampleInbox ? '' : String(draft.email || '').trim();
  return {
    ...toAddForm({
      title: draft.platform,
      platform: draft.platform,
      username: draft.username,
      email,
      password: draft.password,
      category: draft.category || 'Gaming',
      notes: draft.notes,
      // A saved login keeps the site the user gave (or the platform's home page);
      // a new one points at the official signup page.
      websiteUrl: draft.mode === 'save' ? draft.websiteUrl || '' : draft.signupUrl || draft.websiteUrl || '',
      status: 'Active',
      recovery: phone
    }),
    allowEmptyEmail: true
  };
}

/**
 * Save through the existing client-side addAccount path so encryption stays on device.
 * @param {{ form: { set: (value: any) => void }, addAccount: () => Promise<any>, selectedIdStore?: { subscribe: Function } | { get?: Function }, get?: Function }} vault
 * @param {any} draft
 */
export async function saveDraftToVault(vault, draft) {
  if (!vault?.addAccount || !vault?.form?.set) {
    throw new Error('Vault save path is not available.');
  }
  vault.form.set(draftToAddForm(draft));
  const saved = await vault.addAccount();
  if (saved === false) {
    // addAccount reports why on these stores ("Password is required.", a bad email).
    // Only fall back to the account-limit message when it gave no reason.
    const reason = readStore(vault.accountCredentialError) || readStore(vault.platformFieldError);
    throw new Error(reason || COPY.limitPrompt);
  }
  return saved;
}

function readStore(store) {
  if (!store || typeof store.subscribe !== 'function') return '';
  let value = '';
  const unsub = store.subscribe((next) => {
    value = next;
  });
  if (typeof unsub === 'function') unsub();
  return String(value || '');
}

export function savedAccountId(vault) {
  const store = vault?.selectedIdStore;
  if (store && typeof store.subscribe === 'function') {
    let value = '';
    const unsub = store.subscribe((next) => {
      value = next;
    });
    unsub();
    return value || '';
  }
  return String(vault?.selectedId || '');
}
