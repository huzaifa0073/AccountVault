const CHAT_KEY = 'loginscout.assistant.session.v5';
const TEASER_KEY = 'loginscout.assistant.teaser-dismissed.v2';
const ATTENTION_KEY = 'loginscout.assistant.attention.v1';

export const ATTENTION_DELAY_MS = 10_000;

export function loadAttentionState() {
  try {
    const value = sessionStorage.getItem(ATTENTION_KEY);
    return value === 'shown' || value === 'dismissed' ? value : '';
  } catch (_) {
    return '';
  }
}

export function saveAttentionState(state) {
  try {
    if (state === 'shown' || state === 'dismissed') {
      sessionStorage.setItem(ATTENTION_KEY, state);
    }
  } catch (_) {
    /* Session memory is optional when storage is unavailable. */
  }
}

export function attentionBadgeVisible({ state = '', open = false, suppressed = false } = {}) {
  return state === 'shown' && !open && !suppressed;
}

export function loadChatSession() {
  try {
    const raw = sessionStorage.getItem(CHAT_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed.messages) || typeof parsed.nodeId !== 'string') return null;
    return {
      messages: parsed.messages.slice(-80),
      nodeId: parsed.nodeId,
      context: parsed.context && typeof parsed.context === 'object' ? parsed.context : {},
      introduced: Boolean(parsed.introduced),
      open: Boolean(parsed.open)
    };
  } catch (_) {
    return null;
  }
}

export function saveChatSession(state) {
  try {
    // Account drafts can include credential-derived UI state. Never persist
    // confirmation cards or their secrets outside the unlocked vault flow.
    const safeMessages = state.messages.filter((message) => message?.kind !== 'account-draft');
    sessionStorage.setItem(
      CHAT_KEY,
      JSON.stringify({
        messages: safeMessages.slice(-80),
        nodeId: state.nodeId,
        context: state.context,
        introduced: state.introduced,
        open: Boolean(state.open)
      })
    );
  } catch (_) {
    /* Session memory is optional when storage is unavailable. */
  }
}

export function clearChatSession() {
  try {
    sessionStorage.removeItem(CHAT_KEY);
  } catch (_) {
    /* Session memory is optional when storage is unavailable. */
  }
}

export function isTeaserDismissed() {
  try {
    return sessionStorage.getItem(TEASER_KEY) === '1';
  } catch (_) {
    return false;
  }
}

export function dismissTeaserForSession() {
  try {
    sessionStorage.setItem(TEASER_KEY, '1');
  } catch (_) {
    /* Session memory is optional when storage is unavailable. */
  }
}
