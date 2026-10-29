import { isValidEmail } from '../../../app/accounts.js';
import { assistantPlanAccess } from './billing-gate.js';
import { COPY } from './copy.js';
import {
  buildAssistantDraft,
  generateAssistantPassword,
  saveDraftToVault,
  savedAccountId,
  suggestAiUsernames,
  suggestLocalUsernames
} from './draft.js';
import { applyAiIntentHint, intentRequestBody, parseAssistantIntent } from './intent.js';
import { mintBurnerIfPaid, mintInboxIfPaid } from './mint.js';
import { isLoginScoutInbox } from './extract.js';
import { markVaultEntryVerified } from './verified.js';

export async function requestIntentEnhancement(text, platform, credentials, fetcher = globalThis.fetch) {
  const response = await fetcher('/api/assistant/intent', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    credentials: 'same-origin',
    body: JSON.stringify({
      ...intentRequestBody(text, platform),
      username: credentials?.username || '',
      authHash: credentials?.authHash || ''
    })
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    const error = /** @type {Error & { status?: number, code?: string }} */ (
      new Error(data.error || 'Assistant is unavailable.')
    );
    error.status = response.status;
    error.code = data.code || '';
    throw error;
  }
  return data;
}

export async function resolveAssistantIntent(text, { credentials, fetcher, hintPlatform = '' } = {}) {
  const local = parseAssistantIntent(text, { platform: hintPlatform });
  if (local.refused || local.ok) return local;
  try {
    const remote = await requestIntentEnhancement(text, hintPlatform, credentials, fetcher);
    if (remote.refused) {
      return { ...local, refused: true, reason: remote.reason || COPY.refusal, ok: false };
    }
    if (remote.platform?.name) {
      return applyAiIntentHint(local, remote.platform.name);
    }
  } catch {
    /* Deterministic parse already ran. Missing AI or a 429 is not fatal. */
  }
  return local;
}

/**
 * Name-idea prompt for the AI generator. Only the user's words go out, with every
 * login value replaced by a placeholder, so a typed password can never be sent.
 */
export function aiNamePrompt(intent = {}) {
  const platformName = String(intent.platform?.name || '').trim();
  const redacted = String(intent.redacted || '')
    .replace(/\[(?:username|email|password|phone|notes|login)\]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  return redacted || platformName;
}

export async function prepareAssistantDraft({
  intent,
  access,
  credentials,
  displayName = '',
  identityEmail = '',
  mintInbox = false,
  keepInbox = false,
  /** False skips AI name ideas (the Android app); local suggestions still show. */
  aiNames: useAiNames = true,
  /** 'save' keeps exactly what the user typed; 'create' fills gaps for a new login. */
  mode = 'create',
  /** Values the user typed for this account (read on this device). */
  details = {},
  fetcher = globalThis.fetch
}) {
  const platform = intent.platform;
  const typed = details || {};
  if (mode === 'save') {
    return {
      draft: buildAssistantDraft({ ...typed, platform, mode: 'save' }),
      mailbox: null,
      mintSkipped: ''
    };
  }

  const password = typed.password || generateAssistantPassword();
  let suggestions = [];
  if (!typed.username) {
    suggestions = suggestLocalUsernames(platform.usernameId);
    const aiNames = useAiNames
      ? await suggestAiUsernames({ platformId: platform.usernameId, prompt: aiNamePrompt(intent) }, fetcher)
      : [];
    if (aiNames.length) suggestions = aiNames;
  }

  let email = String(typed.email || '').trim();
  let mailbox = null;
  let mintSkipped = '';
  if (mintInbox && !email) {
    const minted = await mintInboxIfPaid(access, credentials, {
      keep: keepInbox,
      displayName,
      fetcher
    });
    mintSkipped = minted.code || '';
    mailbox = minted.mailbox;
    email = mailbox?.address || '';
  }
  if (!email && !access?.isFree && identityEmail && isValidEmail(identityEmail)) {
    email = identityEmail;
  }
  if (email === COPY.sampleInbox) email = '';

  return {
    draft: buildAssistantDraft({
      ...typed,
      platform,
      suggestions,
      email,
      password,
      keepInbox,
      notes: typed.notes || '',
      mode: 'create'
    }),
    mailbox,
    mintSkipped
  };
}

export async function offerBurner(access, credentials, platformName, fetcher = globalThis.fetch) {
  return mintBurnerIfPaid(access, credentials, { platformName, fetcher });
}

export async function confirmSave(vault, draft) {
  const email = String(draft?.email || '').trim();
  if (email === COPY.sampleInbox) {
    draft = { ...draft, email: '' };
  } else if (email && !isValidEmail(email)) {
    throw new Error(draft?.mode === 'save' ? COPY.emailInvalid : COPY.needEmail);
  }
  // Check here so the vault's add form never opens its own pickers for us.
  if (!String(draft?.platform || '').trim()) throw new Error(COPY.askPlatformForDetails);
  if (!draft?.password) throw new Error(COPY.needPassword);
  await saveDraftToVault(vault, draft);
  return savedAccountId(vault);
}

export function planFromVaultSnap(snap) {
  return assistantPlanAccess({
    billingReady: snap?.billingReady,
    billingStatusError: snap?.billingStatusError,
    billing: snap?.billing
  });
}

export function draftCanWatch(draft) {
  return Boolean(isLoginScoutInbox(draft?.email) || String(draft?.burnerOrderId || '').trim());
}

export function markSavedEntryVerified(vault, accountId, payload) {
  return markVaultEntryVerified(vault, accountId, payload);
}
