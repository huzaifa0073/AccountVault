import markUrl from '../../icons/mark-64.png';
import { SESSION_PIN_KEY, USERNAME_KEY } from '../../../src/app/constants.js';
import { API_BASE } from '../shared/config.js';
import {
  buttonFromEvent,
  fillCode,
  fillLogin,
  fillSignup,
  findCodeInputs,
  generationLimits,
  looksLikeSubmit,
  readCapture,
  rememberValue,
  scanForms
} from './forms.js';
import { createUi } from './ui.js';

const API_ORIGIN = new URL(API_BASE).origin;
const IS_TOP = window === window.top;
const ACCOUNTS_TTL_MS = 30_000;
const PENDING_FILL_MS = 2 * 60_000;

let alive = true;

async function send(message) {
  if (!alive) return null;
  try {
    return await chrome.runtime.sendMessage(message);
  } catch {
    // The extension was reloaded or removed; this page's copy of the script is orphaned.
    if (!chrome.runtime?.id) alive = false;
    return null;
  }
}

/* ---------- loginscout.com: tell the extension when a vault is open ---------- */

function bridgeLoginScout() {
  let last = null;
  const report = () => {
    if (!alive) return;
    let username = '';
    let pin = '';
    try {
      username = localStorage.getItem(USERNAME_KEY) || '';
      pin = sessionStorage.getItem(SESSION_PIN_KEY) || '';
    } catch {
      return;
    }
    const pinVault = /^\d{4}$/.test(pin) && Boolean(username) && !username.includes('@');
    const signature = pinVault ? `pin:${username}:${pin}` : `site:${username}`;
    if (signature === last) return;
    last = signature;
    send({ type: 'SITE_VAULT', username: pinVault ? username : '', pin: pinVault ? pin : '' });
  };
  report();
  window.setInterval(report, 2500);
  window.addEventListener('focus', report);
}

/* ---------- every other site ---------- */

function watchPage() {
  let records = [];
  let recordByInput = new Map();
  let page = { state: '', accounts: [], site: '', at: 0 };
  let lastCapture = { key: '', at: 0 };
  let pendingFill = null;
  /** Username or email from step one of a sign-in on this same page. */
  let lastIdentifier = null;
  let pollTimer = 0;
  const generatedFor = new WeakMap();
  const quietContainers = new WeakSet();

  const ui = createUi({
    markUrl,
    onPick: (item) => pick(item),
    onBadge: (input) => {
      const record = recordByInput.get(input);
      if (!record) return;
      quietContainers.delete(record.container);
      if (ui.isMenuOpen() && ui.menuAnchor() === input) ui.closeMenu();
      else openMenu(record, input);
    },
    onToastAction: (toast, action) => {
      if (action === 'copy-code') {
        navigator.clipboard?.writeText(toast.code).catch(() => undefined);
        return false;
      }
      if (action === 'fill-code') {
        fillCode(findCodeInputs(), toast.code);
        return false;
      }
      send({ type: 'TOAST_ACTION', action, toastId: toast.id, token: toast.token });
      return false;
    },
    onToastDone: (toast) => {
      if (!toast.local) send({ type: 'TOAST_DONE', toastId: toast.id });
    }
  });

  function localToast(toast) {
    ui.showToast({ id: crypto.randomUUID(), local: true, expiresAt: Date.now() + 8000, ...toast });
  }

  /* ----- scanning ----- */

  function primaryInput(record) {
    return record.identifier || record.email || record.username || record.passwords[0] || null;
  }

  function scan() {
    records = scanForms();
    recordByInput = new Map();
    for (const record of records) {
      for (const input of [record.identifier, record.email, record.username, ...record.passwords]) {
        if (input) recordByInput.set(input, record);
      }
    }
    if (records.length && Date.now() - page.at > ACCOUNTS_TTL_MS) refreshAccounts();
    resumePendingFill();
    placeBadge();
  }

  let scanTimer = 0;
  function scheduleScan() {
    if (scanTimer) return;
    scanTimer = window.setTimeout(() => {
      scanTimer = 0;
      if (alive) scan();
    }, 500);
  }

  let accountsRequest = null;
  function refreshAccounts() {
    page.at = Date.now();
    accountsRequest = send({ type: 'PAGE_ACCOUNTS' }).then((result) => {
      accountsRequest = null;
      if (!result) return;
      page = { state: result.state, accounts: result.accounts || [], site: result.site || '', at: Date.now() };
      placeBadge();
    });
    return accountsRequest;
  }

  /** Waits for the page's matching logins when they are still loading or out of date. */
  function accountsReady() {
    if (accountsRequest) return accountsRequest;
    return Date.now() - page.at > ACCOUNTS_TTL_MS ? refreshAccounts() : Promise.resolve();
  }

  function wantsBadge(record) {
    if (record.kind === 'identifier') return page.state === 'ready' && page.accounts.length > 0;
    return true;
  }

  function placeBadge() {
    const focused = document.activeElement;
    const focusedRecord = recordByInput.get(focused);
    const record = focusedRecord || records.find(wantsBadge);
    const anchor = focusedRecord ? focused : record && primaryInput(record);
    if (!record || !anchor || !wantsBadge(record) || !page.state) {
      ui.hideBadge();
      return;
    }
    ui.showBadge(anchor);
  }

  /* ----- menu ----- */

  function menuItems(record) {
    if (page.state !== 'ready') {
      const locked = page.state === 'locked';
      return [
        { type: 'note', text: locked ? 'LoginScout is locked.' : 'Connect LoginScout to fill and save your logins.' },
        { type: 'action', id: 'connect', icon: '→', title: locked ? 'Unlock LoginScout' : 'Connect LoginScout', subtitle: 'Takes a few seconds' }
      ];
    }
    const items = page.accounts.map((account) => ({ type: 'account', ...account }));
    if (record.kind === 'signup') {
      if (items.length) items.push({ type: 'sep' });
      items.push({
        type: 'action',
        id: 'generate',
        title: 'Create a new login',
        subtitle: 'Strong password, saved to your vault right away'
      });
    } else if (!items.length) {
      items.push({ type: 'note', text: `No saved logins for ${page.site || 'this site'} yet. Sign in and LoginScout saves it for you.` });
    }
    return items;
  }

  let menuRecord = null;
  function openMenu(record, input) {
    menuRecord = record;
    ui.openMenu(input, menuItems(record));
  }

  function maybeOpenMenu(record, input) {
    // Only offer on empty fields; the badge still opens the menu on demand.
    if (input.value || quietContainers.has(record.container) || page.state !== 'ready') return;
    if (page.accounts.length || record.kind === 'signup') openMenu(record, input);
  }

  async function pick(item) {
    const record = menuRecord;
    if (record) quietContainers.add(record.container);
    if (item.type === 'account' && record) await fill(record, item.id);
    else if (item.id === 'generate' && record) await generate(record);
    else if (item.id === 'connect') send({ type: 'TOAST_ACTION', action: 'connect' });
  }

  /* ----- filling ----- */

  async function fill(record, accountId) {
    const credentials = await send({ type: 'CREDENTIALS', accountId });
    if (!credentials?.ok) {
      localToast({ kind: 'error', title: 'Could not fill this login', detail: credentials?.error || '' });
      return false;
    }
    fillLogin(record, credentials);
    // Multi-step sign-in: the password box shows up after "Next".
    pendingFill = record.kind === 'identifier' ? { accountId, at: Date.now() } : null;
    return true;
  }

  function resumePendingFill() {
    if (!pendingFill) return;
    if (Date.now() - pendingFill.at > PENDING_FILL_MS) {
      pendingFill = null;
      return;
    }
    const next = records.find((record) => record.kind === 'login' && record.passwords.length && !record.passwords[0].value);
    if (!next) return;
    const { accountId } = pendingFill;
    pendingFill = null;
    fill(next, accountId);
  }

  async function generate(record) {
    const result = await send({ type: 'GENERATE', ...generationLimits(record) });
    if (!result?.ok) {
      if (result?.state && result.state !== 'ready') send({ type: 'TOAST_ACTION', action: 'connect' });
      else if (result?.error) localToast({ kind: 'error', title: 'Could not create a login', detail: result.error });
      return result;
    }
    fillSignup(record, result);
    generatedFor.set(record.container, result.accountId);
    page.at = 0;
    return result;
  }

  /* ----- saving what was typed ----- */

  function capture(record) {
    if (!record || !alive) return;
    const data = readCapture(record);
    if (record.kind === 'identifier') {
      const value = data.email || data.username;
      if (value) {
        lastIdentifier = { value, at: Date.now() };
        send({ type: 'IDENTIFIER', value });
      }
      return;
    }
    if (!data.password) return;
    if (!data.username && !data.email && lastIdentifier && Date.now() - lastIdentifier.at < PENDING_FILL_MS) {
      data.username = lastIdentifier.value;
    }
    const key = `${data.username}\n${data.email}\n${data.password}`;
    if (lastCapture.key === key && Date.now() - lastCapture.at < 5000) return;
    lastCapture = { key, at: Date.now() };
    send({ type: 'CAPTURE', capture: { ...data, url: location.href, generatedId: generatedFor.get(record.container) } });
    window.setTimeout(refreshAccounts, 2500);
  }

  /** Re-reads the page first: single-page logins swap the password step in just before the click. */
  function recordForNode(node) {
    scan();
    return (
      records.find((record) => record.container === node || record.container.contains(node) || node.contains?.(record.container)) ||
      null
    );
  }

  function filledRecord() {
    return records.find((record) => record.kind !== 'identifier' && readCapture(record).password) || null;
  }

  /* ----- events ----- */

  // Sites often submit from their own click handler; that submit counts if a person just acted.
  let lastGesture = 0;
  const userGesture = () => Boolean(navigator.userActivation?.isActive) || Date.now() - lastGesture < 1500;

  const onValue = (event) => {
    const target = event.composedPath?.()[0] || event.target;
    if (!(target instanceof HTMLInputElement)) return;
    rememberValue(target);
    // Typing their own value: get the menu out of the way (it can cover the button).
    if (event.isTrusted && ui.menuAnchor() === target) ui.closeMenu();
  };
  document.addEventListener('input', onValue, true);
  document.addEventListener('change', onValue, true);

  document.addEventListener(
    'submit',
    (event) => {
      // Only when a person just typed or clicked here; page script submitting on its own doesn't count.
      if (!userGesture()) return;
      const form = event.composedPath?.()[0] || event.target;
      if (form instanceof Element) capture(recordForNode(form));
    },
    true
  );

  document.addEventListener(
    'click',
    (event) => {
      // Only real clicks: a page can't make LoginScout save logins by clicking for itself.
      if (!event.isTrusted || ui.isOwnEvent(event)) return;
      lastGesture = Date.now();
      const button = buttonFromEvent(event);
      if (!button || !looksLikeSubmit(button)) return;
      const record = recordForNode(button) || (records.length === 1 ? records[0] : filledRecord());
      capture(record);
    },
    true
  );

  document.addEventListener(
    'keydown',
    (event) => {
      if (ui.menuKey(event)) {
        event.preventDefault();
        event.stopPropagation();
        return;
      }
      if (event.key !== 'Enter' || event.isComposing || !event.isTrusted || ui.isOwnEvent(event)) return;
      lastGesture = Date.now();
      const target = event.composedPath?.()[0] || event.target;
      if (!(target instanceof HTMLInputElement)) return;
      scan();
      const record = recordByInput.get(target);
      if (record) capture(record);
    },
    true
  );

  /** A login field got the user's attention: badge it and offer saved logins. */
  function offerFor(target) {
    let record = recordByInput.get(target);
    if (!record) {
      scan();
      record = recordByInput.get(target);
    }
    if (!record) {
      if (ui.isMenuOpen()) ui.closeMenu();
      return;
    }
    const stillFocused = () => target.getRootNode().activeElement === target;
    accountsReady().then(() => {
      if (!stillFocused() || !wantsBadge(record)) return;
      ui.showBadge(target);
      if (!ui.isMenuOpen() || ui.menuAnchor() !== target) maybeOpenMenu(record, target);
    });
  }

  const onAttention = (event) => {
    if (ui.isOwnEvent(event)) return;
    const target = event.composedPath?.()[0] || event.target;
    if (target instanceof HTMLInputElement) offerFor(target);
  };
  document.addEventListener('focusin', onAttention, true);
  // Pages that autofocus the username box never fire focusin for us, so a click counts too.
  document.addEventListener('mouseup', onAttention, true);

  document.addEventListener(
    'pointerdown',
    (event) => {
      if (!ui.isMenuOpen() || ui.isOwnEvent(event)) return;
      const target = event.composedPath?.()[0] || event.target;
      if (target === ui.menuAnchor()) return;
      ui.closeMenu();
    },
    true
  );

  // class/style too: many sign-in pages reveal the password step by toggling a class.
  new MutationObserver(scheduleScan).observe(document.documentElement, {
    childList: true,
    subtree: true,
    attributes: true,
    attributeFilter: ['type', 'class', 'style', 'hidden']
  });

  /* ----- messages from the extension ----- */

  function bestRecord(kinds) {
    for (const kind of kinds) {
      const record = records.find((item) => item.kind === kind);
      if (record) return record;
    }
    return null;
  }

  chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
    if (message?.type === 'SHOW_TOAST' && IS_TOP) {
      ui.showToast(message.toast);
      return false;
    }
    if (message?.type === 'START_WATCH' && IS_TOP) {
      startPolling();
      return false;
    }
    if (message?.type === 'FILL_REQUEST') {
      scan();
      const record = bestRecord(['login', 'identifier', 'signup', 'change']);
      if (!record) return false;
      fill(record, message.accountId).then((ok) => sendResponse({ ok }));
      return true;
    }
    if (message?.type === 'GENERATE_REQUEST') {
      scan();
      const record = bestRecord(['signup', 'login']);
      if (!record) return false;
      generate(record).then((result) => sendResponse(result || { ok: false }));
      return true;
    }
    return false;
  });

  /* ----- verification codes sent to a LoginScout inbox ----- */

  function onMail(message) {
    if (message.code) {
      const inputs = findCodeInputs();
      const filled = fillCode(inputs, message.code);
      localToast({
        kind: 'code',
        title: filled ? `${message.from} code filled in` : `Your ${message.from} code`,
        code: message.code,
        actions: filled
          ? [{ id: 'copy-code', label: 'Copy' }]
          : [
              { id: 'fill-code', label: 'Fill', primary: true },
              { id: 'copy-code', label: 'Copy' }
            ],
        expiresAt: Date.now() + 90_000
      });
      return;
    }
    localToast({
      kind: 'code',
      title: `Email from ${message.from}`,
      detail: message.subject,
      actions: [{ id: 'open-inbox', label: 'Open inbox', primary: true }],
      expiresAt: Date.now() + 60_000
    });
  }

  function startPolling() {
    if (pollTimer || !IS_TOP) return;
    const tick = async () => {
      const result = await send({ type: 'POLL_CODE' });
      if (!result || result.done) {
        pollTimer = 0;
        return;
      }
      if (result.message) onMail(result.message);
      pollTimer = window.setTimeout(tick, 5000);
    };
    pollTimer = window.setTimeout(tick, 2000);
  }

  /* ----- start ----- */

  scan();
  // Autofocused login field (GitHub, Roblox, …): offer saved logins straight away.
  if (document.activeElement instanceof HTMLInputElement) offerFor(document.activeElement);
  if (IS_TOP) {
    send({ type: 'TAB_STATE' }).then((state) => {
      if (state?.toast) ui.showToast(state.toast);
      if (state?.watching) startPolling();
    });
  }
}

if (location.origin === API_ORIGIN) {
  if (IS_TOP) bridgeLoginScout();
} else if (/^https?:$/.test(location.protocol)) {
  watchPage();
}
