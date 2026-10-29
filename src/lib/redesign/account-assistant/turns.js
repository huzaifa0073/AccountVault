/**
 * Decides what one chat message means for Account Assistant:
 * - a command for the cards on screen ("save it", "new password", "cancel"),
 * - more details for the card on screen ("password is x", "add a note: y"),
 * - the answer to a question the assistant just asked ("Steam"),
 * - or a new request (one or more accounts).
 * Pure and on-device. Passwords never leave this module except inside the plan.
 */
import { isRefusalRequest } from './intent.js';
import { answerForField, maskSecrets, parseAccountMessage, redactDetails } from './details.js';

const SAVE_COMMAND =
  /^(?:yes|yep|yeah|yup|y|ok|okay|sure|confirm(?:ed)?|do it|go ahead|looks good|lgtm|perfect|correct|that'?s right|all good|save|save (?:it|that|this|them|all|both|everything|these|those)(?: (?:to|in) (?:my |the )?(?:vault|panel|library|wallet|loginscout))?|save (?:to|in) (?:my |the )?(?:vault|panel|library|wallet|loginscout))$/;
const CANCEL_COMMAND = /^(?:cancel|stop|never ?mind|nvm|start over|reset|clear|discard|no|nope|forget it|don'?t save(?: it)?)$/;
const PASSWORD_COMMAND =
  /^(?:(?:please |pls )?(?:generate|make|give me|create|suggest|pick)(?: me)?(?: a| one| another)?(?: (?:new|strong|stronger|random|different|secure))*(?: (?:password|pass|pw|one))?|(?:new|another|different|stronger|random) (?:password|pass|pw)|use a (?:strong |random |generated )?password)$/;

/** @param {string} text */
export function detectCommand(text) {
  const value = String(text || '')
    .trim()
    .toLowerCase()
    .replace(/[.!?\s]+$/g, '')
    .replace(/\s+/g, ' ');
  if (!value || value.length > 60) return '';
  if (SAVE_COMMAND.test(value)) return 'save';
  if (CANCEL_COMMAND.test(value)) return 'cancel';
  if (PASSWORD_COMMAND.test(value)) return 'new-password';
  return '';
}

/**
 * Save the login exactly as typed, or set up a new one?
 * A typed password always means "save what I have".
 * @param {{ password?: string, username?: string, email?: string }} account
 * @param {{ wantsNew?: boolean, wantsSave?: boolean }} parsed
 * @returns {'save' | 'create'}
 */
export function accountMode(account = {}, { wantsNew = false, wantsSave = false } = {}) {
  if (account.password) return 'save';
  if (account.username || account.email) return wantsNew ? 'create' : 'save';
  if (wantsSave && !wantsNew) return 'save';
  return 'create';
}

function sameName(a, b) {
  const norm = (value) => String(value || '').toLowerCase().replace(/[^a-z0-9]+/g, '');
  return Boolean(norm(a)) && norm(a) === norm(b);
}

/** Field values from a parsed account, only the ones the user typed. */
export function typedFields(account = {}) {
  const fields = {};
  for (const key of ['username', 'email', 'password', 'notes', 'phone', 'website']) {
    if (account[key]) fields[key] = account[key];
  }
  return fields;
}

const BULLETS = '\u2022'.repeat(8);

/**
 * @param {string} text the message as typed
 * @param {{
 *   pending?: Array<{ id: string, platform: string }>,
 *   expect?: { field: string, draftId?: string } | null
 * }} [context] unsaved cards from the latest reply, and the question just asked
 */
export function planAssistantTurn(text, { pending = [], expect = null } = {}) {
  const raw = String(text ?? '');
  const parsed = parseAccountMessage(raw);
  const base = { parsed, display: maskSecrets(raw, parsed), redacted: redactDetails(raw, parsed) };

  if (isRefusalRequest(base.redacted)) return { ...base, type: 'refuse' };

  if (pending.length || expect?.draftId) {
    const command = detectCommand(raw);
    if (command) return { ...base, type: 'command', command };
  }

  const first = parsed.accounts[0] || null;
  const typed = parsed.accounts.some((account) => account.provided.length);
  const single = pending.length === 1 ? pending[0] : null;

  // The answer to the question just asked.
  if (expect?.field === 'platform') {
    if (first?.platform && !typed) {
      return { ...base, type: 'platform', platform: first.platform, draftId: expect.draftId || '' };
    }
    if (!typed) {
      const name = answerForField(raw, 'platform');
      if (name) return { ...base, type: 'platform', platformName: name, draftId: expect.draftId || '' };
    }
  } else if (expect?.field && expect.draftId && !typed) {
    // A one-word answer is the value that was asked for, even when it contains
    // a platform name: "Steam!2049" is a password, not a request for Steam.
    const value = answerForField(raw, expect.field);
    if (value) {
      return {
        ...base,
        display: expect.field === 'password' ? BULLETS : base.display,
        redacted: `[${expect.field}]`,
        type: 'fill',
        draftId: expect.draftId,
        fields: { [expect.field]: value }
      };
    }
  }

  // More details for the one card on screen.
  if (
    single &&
    typed &&
    parsed.accounts.length === 1 &&
    (!first.platform || sameName(first.platform.name, single.platform))
  ) {
    return { ...base, type: 'fill', draftId: single.id, fields: typedFields(first) };
  }

  if (!parsed.accounts.length) return { ...base, type: 'new', accounts: [], wantsNew: parsed.wantsNew, wantsSave: parsed.wantsSave };
  return {
    ...base,
    type: 'new',
    accounts: parsed.accounts,
    wantsNew: parsed.wantsNew,
    wantsSave: parsed.wantsSave,
    truncated: parsed.truncated
  };
}
