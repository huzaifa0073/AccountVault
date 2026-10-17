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

export function buildAssistantDraft({
  platform,
  username = '',
  suggestions = [],
  email = '',
  password = '',
  notes = '',
  phone = '',
  burnerOrderId = '',
  keepInbox = false
}) {
  const name = String(platform?.name || platform || '').trim();
  const chosen = String(username || suggestions[0] || '').trim();
  return {
    platform: name,
    usernameId: platform?.usernameId || 'any',
    category: platform?.category || 'Gaming',
    username: chosen,
    suggestions: suggestions.filter(Boolean),
    email: String(email || '').trim(),
    password: password || generateAssistantPassword(),
    notes: notes || assistantNotes(name),
    phone: String(phone || '').trim(),
    burnerOrderId: String(burnerOrderId || '').trim(),
    keepInbox: Boolean(keepInbox),
    mintedInbox: false,
    websiteUrl: officialSignupUrl(name),
    signupUrl: officialSignupUrl(name)
  };
}

/** Safe view for UI persistence / tests. Password stays on the live draft only. */
export function draftSaveControl({ busy = false, saved = false } = {}) {
  return {
    disabled: Boolean(busy || saved),
    label: saved ? COPY.savedLabel : busy ? COPY.savingLabel : COPY.saveLabel
  };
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
      websiteUrl: draft.signupUrl || draft.websiteUrl || '',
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
    throw new Error(COPY.limitPrompt);
  }
  return saved;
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
