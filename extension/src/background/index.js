/* global __LS_DEV__ */
import { bytesToBase64 } from '../../../src/app/crypto.js';
import { API_BASE, APP_URL, PRICING_URL, TEMP_MAIL_URL } from '../shared/config.js';
import { ApiError } from './api.js';
import { generateCredentials } from './generate.js';
import { applyCapture, applyUndo, newLoginAccount } from './logins.js';
import { accountLabel, hostFromUrl, matchAccounts, platformForUrl, siteKey } from './match.js';
import {
  NotReadyError,
  connectionStatus,
  currentPlan,
  disconnect,
  loadVault,
  lock,
  mutateVault,
  refreshSiteSession,
  tempMail,
  unlockWithPin
} from './vault.js';

/** Notices stay up across the redirect that follows a sign-in; prompts stay longer. */
const TOAST_TTL_MS = 9_000;
const PROMPT_TTL_MS = 45_000;
const PROMPT_KINDS = new Set(['connect', 'limit', 'ask', 'error']);
const UNDO_TTL_MS = 10 * 60_000;
const IDENTIFIER_TTL_MS = 10 * 60_000;
const PENDING_TTL_MS = 15 * 60_000;
const CODE_WATCH_MS = 15 * 60_000;
const API_ORIGIN = new URL(API_BASE).origin;

/* ---------- small storage helpers ---------- */

async function sessionGet(key, fallback = null) {
  return (await chrome.storage.session.get(key))[key] ?? fallback;
}

async function sessionSet(key, value) {
  await chrome.storage.session.set({ [key]: value });
}

/**
 * Per-tab memory (pending toast, the username from step one of a sign-in, …).
 * Reads and writes for a tab run in order, so a quick "Next, then Sign in"
 * never reads the tab before the first step was written.
 */
const tabQueues = new Map();

function inTabQueue(tabId, task) {
  const run = (tabQueues.get(tabId) || Promise.resolve()).then(task);
  const settled = run.catch(() => undefined);
  tabQueues.set(tabId, settled);
  settled.then(() => {
    if (tabQueues.get(tabId) === settled) tabQueues.delete(tabId);
  });
  return run;
}

function tabState(tabId) {
  if (tabId == null || tabId < 0) return Promise.resolve({});
  return inTabQueue(tabId, () => sessionGet(`tab:${tabId}`, {}));
}

function patchTabState(tabId, patch) {
  if (tabId == null || tabId < 0) return Promise.resolve();
  return inTabQueue(tabId, async () => {
    const current = await sessionGet(`tab:${tabId}`, {});
    await sessionSet(`tab:${tabId}`, { ...current, ...patch });
  });
}

async function settings() {
  const stored = (await chrome.storage.local.get('settings')).settings || {};
  return { autoSave: stored.autoSave !== false };
}

function token() {
  return crypto.randomUUID();
}

function hostLabel(url) {
  return hostFromUrl(url) || 'this site';
}

/* ---------- toasts (shown by the page's top frame, and again after a redirect) ---------- */

async function showToast(tabId, toast) {
  if (tabId == null || tabId < 0) return;
  const ttl = toast.ttlMs || (PROMPT_KINDS.has(toast.kind) ? PROMPT_TTL_MS : TOAST_TTL_MS);
  const tab = await chrome.tabs.get(tabId).catch(() => null);
  // Re-shown after a sign-in redirect, but never on some other site the user moved on to.
  const site = siteKey(hostFromUrl(tab?.url));
  const full = { id: token(), ...toast, site, expiresAt: Date.now() + ttl };
  await patchTabState(tabId, { toast: full });
  chrome.tabs.sendMessage(tabId, { type: 'SHOW_TOAST', toast: full }, { frameId: 0 }).catch(() => undefined);
}

async function clearToast(tabId, id) {
  const state = await tabState(tabId);
  if (state.toast && (!id || state.toast.id === id)) await patchTabState(tabId, { toast: null });
}

async function rememberUndo(undo) {
  const id = token();
  await sessionSet(`undo:${id}`, { undo, expiresAt: Date.now() + UNDO_TTL_MS });
  return id;
}

function accountLine(account) {
  const label = accountLabel(account);
  return label ? `${account.gameName} · ${label}` : account.gameName;
}

function limitToast(error) {
  const limit = error?.data?.limit;
  return {
    kind: 'limit',
    title: 'Your vault is full',
    detail: limit
      ? `Your plan holds ${limit} logins. Upgrade to keep saving new ones.`
      : 'Upgrade your plan to keep saving new logins.',
    actions: [{ id: 'upgrade', label: 'Upgrade', primary: true }]
  };
}

/* ---------- logins waiting for the vault to be connected ---------- */

async function queuePending(capture, tabId) {
  const now = Date.now();
  const pending = (await sessionGet('pendingCaptures', [])).filter((item) => now - item.at < PENDING_TTL_MS);
  pending.push({ capture, tabId, at: now });
  await sessionSet('pendingCaptures', pending.slice(-5));
}

async function flushPending() {
  const pending = await sessionGet('pendingCaptures', []);
  if (!pending.length) return;
  const status = await connectionStatus();
  if (status.state !== 'ready') return;
  await sessionSet('pendingCaptures', []);
  const now = Date.now();
  for (const item of pending) {
    if (now - item.at < PENDING_TTL_MS) await saveCapture(item.capture, item.tabId);
  }
}

/* ---------- saving submitted logins ---------- */

async function saveCapture(capture, tabId) {
  try {
    const outcome = await mutateVault((draft) => applyCapture(draft, capture));
    if (outcome.status === 'completed') {
      // A generated login, now with whatever the user changed before signing up.
      await showToast(tabId, { kind: 'saved', title: 'Saved to LoginScout', detail: accountLine(outcome.account) });
    } else if (outcome.changed) {
      const undoToken = await rememberUndo(outcome.undo);
      await showToast(tabId, {
        kind: outcome.status,
        title: outcome.status === 'saved' ? 'Saved to LoginScout' : 'Password updated in LoginScout',
        detail: accountLine(outcome.account),
        token: undoToken,
        actions: [{ id: 'undo', label: 'Undo' }]
      });
    }
    return { ok: true, status: outcome.status };
  } catch (error) {
    if (error instanceof NotReadyError) {
      await queuePending(capture, tabId);
      await showToast(tabId, connectToast(capture.url));
      return { ok: false, status: 'needs_connect' };
    }
    if (error instanceof ApiError && error.code === 'account_limit') {
      await showToast(tabId, limitToast(error));
      return { ok: false, status: 'limit' };
    }
    const retryToken = token();
    await sessionSet(`retry:${retryToken}`, { capture, expiresAt: Date.now() + PENDING_TTL_MS });
    await showToast(tabId, {
      kind: 'error',
      title: 'This login was not saved',
      detail: error.message || 'LoginScout could not save it.',
      token: retryToken,
      actions: [{ id: 'retry', label: 'Try again', primary: true }]
    });
    return { ok: false, status: 'error', error: error.message };
  }
}

function connectToast(url) {
  return {
    kind: 'connect',
    title: 'Connect LoginScout to save this login',
    detail: `We'll save it for ${hostLabel(url)} as soon as you're connected.`,
    actions: [{ id: 'connect', label: 'Connect', primary: true }]
  };
}

async function onCapture(capture, sender) {
  const tabId = sender.tab?.id;
  // Trust the browser's idea of where the form lives, not the page's.
  const url = sender.url || capture.url;
  const next = { ...capture, url };
  const state = await tabState(tabId);
  const key = siteKey(hostFromUrl(url));

  if (!next.username && !next.email && state.identifier?.siteKey === key) {
    if (Date.now() - state.identifier.at < IDENTIFIER_TTL_MS) next.username = state.identifier.value;
  }
  if (!next.generatedId && state.generated?.siteKey === key && Date.now() - state.generated.at < PENDING_TTL_MS) {
    next.generatedId = state.generated.accountId;
  }

  const status = await connectionStatus();
  if (status.state !== 'ready') {
    await queuePending(next, tabId);
    await showToast(tabId, connectToast(url));
    return { ok: false, status: 'needs_connect' };
  }

  const { autoSave } = await settings();
  if (!autoSave && !next.generatedId) {
    let preview;
    try {
      const { payload } = await loadVault();
      preview = applyCapture(structuredClone(payload), next);
    } catch (error) {
      return { ok: false, error: error.message };
    }
    if (!preview.changed) return { ok: true, status: preview.status };
    const askToken = token();
    await sessionSet(`ask:${askToken}`, { capture: next, expiresAt: Date.now() + PENDING_TTL_MS });
    await showToast(tabId, {
      kind: 'ask',
      title: preview.status === 'updated' ? 'Update the saved password?' : 'Save this login to LoginScout?',
      detail: accountLine(preview.account),
      token: askToken,
      actions: [
        { id: 'save', label: preview.status === 'updated' ? 'Update' : 'Save', primary: true },
        { id: 'dismiss', label: 'Not now' }
      ]
    });
    return { ok: true, status: 'asked' };
  }

  return saveCapture(next, tabId);
}

async function onIdentifier({ value }, sender) {
  const clean = String(value || '').trim();
  if (!clean || clean.length > 200) return { ok: false };
  await patchTabState(sender.tab?.id, {
    identifier: { siteKey: siteKey(hostFromUrl(sender.url)), value: clean, at: Date.now() }
  });
  return { ok: true };
}

/* ---------- accounts for a page ---------- */

function logoUrl(account) {
  const icon = String(account.iconUrl || '').trim();
  if (!icon) return '';
  if (icon.startsWith('/')) return `${API_BASE}${icon}`;
  if (/^(https:|data:image\/)/i.test(icon)) return icon;
  return '';
}

function summary(account) {
  return { id: account.id, name: account.gameName || 'Login', label: accountLabel(account), logo: logoUrl(account) };
}

async function updateBadge(tabId, count) {
  if (tabId == null || tabId < 0) return;
  await chrome.action.setBadgeBackgroundColor({ tabId, color: '#37bb3d' }).catch(() => undefined);
  await chrome.action.setBadgeText({ tabId, text: count ? String(count) : '' }).catch(() => undefined);
}

async function accountsForUrl(url) {
  const status = await connectionStatus();
  if (status.state !== 'ready') return { ok: true, state: status.state, accounts: [], site: platformForUrl(url).name };
  try {
    const { payload } = await loadVault();
    return {
      ok: true,
      state: 'ready',
      site: platformForUrl(url).name,
      accounts: matchAccounts(payload.accounts, url).map(summary)
    };
  } catch (error) {
    return { ok: true, state: error.state || 'error', error: error.message, accounts: [], site: platformForUrl(url).name };
  }
}

const inlineLogos = new Map();

/**
 * A logo as a data: URL, for drawing inside web pages: sites block images from
 * other origins more often than data: images. '' when it can't be fetched.
 */
function inlineLogo(url) {
  if (!url || url.startsWith('data:')) return Promise.resolve(url);
  if (!inlineLogos.has(url)) {
    const pending = fetch(url, { signal: AbortSignal.timeout(4000) })
      .then(async (response) => {
        const type = response.headers.get('content-type') || '';
        if (!response.ok || !type.startsWith('image/')) return '';
        const bytes = new Uint8Array(await response.arrayBuffer());
        return bytes.length > 80_000 ? '' : `data:${type.split(';')[0]};base64,${bytesToBase64(bytes)}`;
      })
      .catch(() => '');
    inlineLogos.set(url, pending);
  }
  return inlineLogos.get(url);
}

async function onPageAccounts(sender) {
  const result = await accountsForUrl(sender.url);
  if (sender.frameId === 0) await updateBadge(sender.tab?.id, result.accounts.length);
  result.accounts = await Promise.all(result.accounts.map(async (account) => ({ ...account, logo: await inlineLogo(account.logo) })));
  return result;
}

/** Credentials for one account, only handed to a frame on that account's own site. */
async function onCredentials({ accountId }, sender) {
  const { payload } = await loadVault();
  const account = matchAccounts(payload.accounts, sender.url).find((item) => item.id === accountId);
  if (!account) return { ok: false, error: 'That login is not for this site.' };
  return {
    ok: true,
    username: account.username || '',
    loginEmail: account.loginEmail || account.email || '',
    password: account.password || ''
  };
}

/* ---------- creating a new account ---------- */

async function createInbox(label) {
  const created = await tempMail('create');
  const address = created.mailbox?.address;
  if (!address) throw new Error('LoginScout did not return an inbox.');
  // Account inboxes are kept (90 days) like the ones made in the web app.
  await tempMail('keep', { address, label }).catch(() => undefined);
  return address;
}

async function onGenerate(request, tabId, url) {
  const status = await connectionStatus();
  if (status.state !== 'ready') {
    return { ok: false, state: status.state, error: 'Connect LoginScout first.' };
  }
  const platform = platformForUrl(url);
  const { username, password } = generateCredentials({
    platformName: platform.name,
    passwordMin: request.passwordMin,
    passwordMax: request.passwordMax,
    usernameMax: request.usernameMax
  });

  let email = '';
  let inbox = '';
  if (request.wantsEmail) {
    try {
      // Premium gets a private LoginScout inbox; the server says no for Free.
      inbox = await createInbox(platform.name);
      email = inbox;
    } catch {
      inbox = '';
    }
    // Otherwise use the email they signed in to LoginScout with.
    if (!email && status.mode === 'site') email = status.label;
  }

  const keepUsername = request.wantsUsername || (!email && !request.wantsEmail);
  let outcome;
  try {
    // Saved before the form is even sent, so a generated password can never be lost.
    outcome = await mutateVault((draft) => {
      const account = newLoginAccount({ pageUrl: url, username: keepUsername ? username : '', loginEmail: email, password });
      draft.accounts.push(account);
      return { changed: true, status: 'saved', account, undo: { type: 'remove', id: account.id } };
    });
  } catch (error) {
    if (error instanceof ApiError && error.code === 'account_limit') {
      await showToast(tabId, limitToast(error));
      return { ok: false, error: 'Your vault is full.' };
    }
    return { ok: false, error: error.message || 'Could not create a login.' };
  }

  const now = Date.now();
  await patchTabState(tabId, {
    generated: { siteKey: siteKey(hostFromUrl(url)), accountId: outcome.account.id, at: now },
    ...(inbox ? { watch: { address: inbox, since: now - 60_000, until: now + CODE_WATCH_MS, site: platform.name, seen: [] } } : {})
  });
  if (inbox) chrome.tabs.sendMessage(tabId, { type: 'START_WATCH' }, { frameId: 0 }).catch(() => undefined);
  const undoToken = await rememberUndo(outcome.undo);
  await showToast(tabId, {
    kind: 'generated',
    title: 'New login saved to LoginScout',
    detail: inbox
      ? `Codes sent to ${inbox} will show up here.`
      : request.wantsEmail && !email
        ? 'Add your email, then sign up. LoginScout saves the rest.'
        : accountLine(outcome.account),
    token: undoToken,
    actions: [{ id: 'undo', label: 'Undo' }]
  });

  return { ok: true, accountId: outcome.account.id, username: keepUsername ? username : '', email, password, inbox };
}

async function pollCode(tabId) {
  const state = await tabState(tabId);
  const watch = state.watch;
  if (!watch) return { ok: true, done: true };
  if (Date.now() > watch.until) {
    await patchTabState(tabId, { watch: null });
    return { ok: true, done: true };
  }
  let result;
  try {
    result = await tempMail('inbox', { address: watch.address });
  } catch {
    return { ok: true };
  }
  const messages = result.mailbox?.messages || [];
  const fresh = messages.find(
    (message) => message.id && !watch.seen.includes(message.id) && Date.parse(message.receivedAt) >= watch.since
  );
  if (!fresh) return { ok: true };
  await patchTabState(tabId, { watch: { ...watch, seen: [...watch.seen, fresh.id] } });
  return {
    ok: true,
    message: {
      code: fresh.code || '',
      from: watch.site || fresh.fromName || fresh.from,
      subject: fresh.subject || ''
    }
  };
}

/* ---------- toast buttons ---------- */

async function onToastAction({ action, toastId, token: actionToken }, tabId) {
  await clearToast(tabId, toastId);

  if (action === 'undo' && actionToken) {
    const record = await sessionGet(`undo:${actionToken}`);
    await chrome.storage.session.remove(`undo:${actionToken}`);
    if (!record || Date.now() > record.expiresAt) return { ok: false };
    try {
      const outcome = await mutateVault((draft) => ({ changed: applyUndo(draft, record.undo) }));
      await showToast(tabId, {
        kind: 'info',
        title: record.undo.type === 'remove' ? 'Removed from LoginScout' : 'Change undone',
        ttlMs: 4000
      });
      return { ok: true, changed: outcome.changed };
    } catch (error) {
      await showToast(tabId, { kind: 'error', title: 'Could not undo', detail: error.message });
      return { ok: false };
    }
  }

  if ((action === 'save' || action === 'retry') && actionToken) {
    const prefix = action === 'save' ? 'ask' : 'retry';
    const record = await sessionGet(`${prefix}:${actionToken}`);
    await chrome.storage.session.remove(`${prefix}:${actionToken}`);
    if (!record || Date.now() > record.expiresAt) return { ok: false };
    return saveCapture(record.capture, tabId);
  }

  if (action === 'connect') {
    try {
      await chrome.action.openPopup();
    } catch {
      await chrome.tabs.create({ url: APP_URL });
    }
    return { ok: true };
  }
  if (action === 'upgrade') {
    await chrome.tabs.create({ url: PRICING_URL });
    return { ok: true };
  }
  if (action === 'open-inbox') {
    await chrome.tabs.create({ url: TEMP_MAIL_URL });
    return { ok: true };
  }
  return { ok: true };
}

/* ---------- popup ---------- */

async function activeTab(tabId) {
  if (tabId) return chrome.tabs.get(tabId).catch(() => null);
  const [tab] = await chrome.tabs.query({ active: true, lastFocusedWindow: true });
  return tab || null;
}

async function popupState(tabId) {
  const status = await connectionStatus({ fresh: true });
  const tab = await activeTab(tabId);
  const url = tab?.url || '';
  const web = /^https?:/i.test(url);
  const base = { ok: true, status, settings: await settings(), page: { url, web, host: hostFromUrl(url) } };
  if (status.state !== 'ready') return base;

  try {
    const { payload } = await loadVault({ fresh: true });
    await flushPending();
    const matches = web ? matchAccounts(payload.accounts, url) : [];
    let plan = null;
    try {
      plan = await currentPlan();
    } catch {
      plan = null;
    }
    return {
      ...base,
      page: { ...base.page, site: web ? platformForUrl(url).name : '' },
      matches: matches.map(summary),
      all: payload.accounts
        .filter((account) => account.status !== 'Archived')
        .map(summary)
        .sort((a, b) => a.name.localeCompare(b.name)),
      plan: plan ? { plan: plan.plan, limit: plan.limit ?? null } : null,
      total: payload.accounts.length
    };
  } catch (error) {
    if (error instanceof NotReadyError) return { ...base, status: { ...status, state: error.state, message: error.message } };
    return { ...base, status: { ...status, state: 'error', message: error.message } };
  }
}

async function copySecret({ accountId, field }) {
  const { payload } = await loadVault();
  const account = payload.accounts.find((item) => item.id === accountId);
  if (!account) return { ok: false, error: 'That login is gone.' };
  const value =
    field === 'password' ? account.password : field === 'email' ? account.loginEmail || account.email : accountLabel(account);
  return { ok: true, value: value || '' };
}

async function fillActiveTab({ accountId, tabId }) {
  const tab = await activeTab(tabId);
  if (!tab?.id) return { ok: false, error: 'No page to fill.' };
  try {
    const filled = await chrome.tabs.sendMessage(tab.id, { type: 'FILL_REQUEST', accountId });
    return filled?.ok ? { ok: true } : { ok: false, error: 'No login form found on this page.' };
  } catch {
    return { ok: false, error: 'No login form found on this page.' };
  }
}

async function generateForActiveTab({ tabId }) {
  const tab = await activeTab(tabId);
  if (!tab?.id || !/^https?:/i.test(tab.url || '')) return { ok: false, error: 'Open the sign-up page first.' };
  try {
    // The page's own sign-up form asks for what it needs and fills it in.
    const result = await chrome.tabs.sendMessage(tab.id, { type: 'GENERATE_REQUEST' });
    if (result?.ok) return result;
  } catch {
    // No form on the page; fall through and just create the login.
  }
  return onGenerate({ wantsEmail: true, wantsUsername: true }, tab.id, tab.url);
}

/* ---------- loginscout.com bridge ---------- */

/** The site page tells us its vault is open (PIN vault) or that someone just signed in. */
async function onSiteVault(message, sender) {
  if (new URL(sender.url).origin !== API_ORIGIN) return { ok: false };
  refreshSiteSession();
  const status = await connectionStatus({ fresh: true });
  if (message.username && message.pin && (status.state === 'signed_out' || status.state === 'locked')) {
    if (status.state === 'locked' && status.label !== String(message.username).toLowerCase()) return { ok: false };
    try {
      await unlockWithPin(message.username, message.pin);
    } catch {
      return { ok: false };
    }
  }
  await flushPending();
  return { ok: true };
}

/* ---------- message router ---------- */

const handlers = {
  CAPTURE: (message, sender) => onCapture(message.capture || {}, sender),
  IDENTIFIER: (message, sender) => onIdentifier(message, sender),
  PAGE_ACCOUNTS: (_message, sender) => onPageAccounts(sender),
  CREDENTIALS: (message, sender) => onCredentials(message, sender),
  GENERATE: (message, sender) => onGenerate(message, sender.tab?.id, sender.url),
  POLL_CODE: (_message, sender) => pollCode(sender.tab?.id),
  TAB_STATE: async (_message, sender) => {
    const state = await tabState(sender.tab?.id);
    const here = siteKey(hostFromUrl(sender.url));
    const toast =
      state.toast && state.toast.expiresAt > Date.now() && (!state.toast.site || state.toast.site === here) ? state.toast : null;
    return { ok: true, toast, watching: Boolean(state.watch && state.watch.until > Date.now()) };
  },
  TOAST_ACTION: (message, sender) => onToastAction(message, sender.tab?.id),
  TOAST_DONE: async (message, sender) => {
    await clearToast(sender.tab?.id, message.toastId);
    return { ok: true };
  },
  SITE_VAULT: (message, sender) => onSiteVault(message, sender),

  POPUP_STATE: (message) => popupState(message.tabId),
  UNLOCK_PIN: async (message) => {
    await unlockWithPin(message.username, message.pin);
    await flushPending();
    return popupState(message.tabId);
  },
  LOCK: async (message) => {
    await lock();
    return popupState(message.tabId);
  },
  DISCONNECT: async (message) => {
    await disconnect();
    return popupState(message.tabId);
  },
  SET_SETTINGS: async (message) => {
    const current = await settings();
    await chrome.storage.local.set({ settings: { ...current, autoSave: Boolean(message.autoSave) } });
    return { ok: true, settings: await settings() };
  },
  COPY_SECRET: (message) => copySecret(message),
  FILL_ACTIVE_TAB: (message) => fillActiveTab(message),
  GENERATE_ACTIVE_TAB: (message) => generateForActiveTab(message),
  OPEN_APP: async (message) => {
    await chrome.tabs.create({ url: message.path ? `${API_BASE}${message.path}` : APP_URL });
    return { ok: true };
  }
};

const POPUP_ONLY = new Set([
  'POPUP_STATE',
  'UNLOCK_PIN',
  'LOCK',
  'DISCONNECT',
  'SET_SETTINGS',
  'COPY_SECRET',
  'FILL_ACTIVE_TAB',
  'GENERATE_ACTIVE_TAB',
  'OPEN_APP'
]);

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  const handler = handlers[message?.type];
  if (!handler || sender.id !== chrome.runtime.id) return false;
  // Content scripts only get the page-facing messages; vault-wide ones are for
  // the extension's own pages (the popup).
  const fromExtensionPage = String(sender.url || '').startsWith(chrome.runtime.getURL(''));
  if (POPUP_ONLY.has(message.type) && !fromExtensionPage) return false;
  Promise.resolve()
    .then(() => handler(message, sender))
    .then(sendResponse, (error) => sendResponse({ ok: false, error: error?.message || 'Something went wrong.', state: error?.state }));
  return true;
});

// Dev builds: let the browser tests call handlers directly.
if (__LS_DEV__) globalThis.loginScoutHandlers = handlers;

chrome.tabs.onRemoved.addListener((tabId) => {
  chrome.storage.session.remove(`tab:${tabId}`).catch(() => undefined);
});

// Session storage stays out of reach of content scripts (the default, set explicitly).
chrome.storage.session.setAccessLevel?.({ accessLevel: 'TRUSTED_CONTEXTS' }).catch(() => undefined);
