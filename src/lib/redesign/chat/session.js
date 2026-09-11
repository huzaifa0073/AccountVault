const CHAT_KEY = 'loginscout.assistant.session.v4';
const TEASER_KEY = 'loginscout.assistant.teaser-dismissed.v2';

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
    sessionStorage.setItem(
      CHAT_KEY,
      JSON.stringify({
        messages: state.messages.slice(-80),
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
