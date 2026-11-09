/* global __LS_DEV__ */
/**
 * Everything LoginScout draws on a page: the toast, the suggestion menu under
 * a field, and the small badge inside it. All of it lives in one closed shadow
 * root, so page styles cannot reach in and page scripts cannot read it.
 */

const STYLES = `
:host { all: initial; }
* { box-sizing: border-box; font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Inter, Roboto, ui-sans-serif, system-ui, sans-serif; }
.layer {
  --bg: #fcfff7; --bg-2: #f2f8ea; --ink: #0a1404; --mute: #5f6f55; --line: #d5e0c6;
  --accent: #37bb3d; --accent-ink: #040b01; --accent-soft: rgba(55, 187, 61, 0.14); --danger: #dc2626;
  --shadow: 0 18px 50px -12px rgba(10, 20, 4, 0.35), 0 2px 6px rgba(10, 20, 4, 0.08);
  position: fixed; inset: 0; pointer-events: none; z-index: 2147483647;
  color: var(--ink); font-size: 13px; line-height: 1.35; -webkit-font-smoothing: antialiased;
}
@media (prefers-color-scheme: dark) {
  .layer {
    --bg: #0b1407; --bg-2: #132010; --ink: #f3faee; --mute: #8aa07c; --line: #22331a;
    --accent-soft: rgba(55, 187, 61, 0.18);
    --shadow: 0 18px 50px -12px rgba(0, 0, 0, 0.7), 0 2px 6px rgba(0, 0, 0, 0.4);
  }
}
button { font: inherit; color: inherit; cursor: pointer; border: 0; background: none; padding: 0; margin: 0; }

/* toast */
.toast {
  position: fixed; top: 16px; right: 16px; width: 340px; max-width: calc(100vw - 32px);
  pointer-events: auto; background: var(--bg); border: 1px solid var(--line); border-radius: 14px;
  box-shadow: var(--shadow); padding: 12px 12px 12px 12px; display: grid; grid-template-columns: 36px 1fr auto; gap: 10px;
  overflow: hidden; animation: in 220ms cubic-bezier(.2,.9,.3,1.2);
}
.toast.out { animation: out 180ms ease-in forwards; }
@keyframes in { from { opacity: 0; transform: translateY(-8px) scale(.98); } to { opacity: 1; transform: none; } }
@keyframes out { to { opacity: 0; transform: translateY(-6px) scale(.98); } }
.mark { width: 36px; height: 36px; border-radius: 10px; display: block; object-fit: cover; }
.mark.small { width: 22px; height: 22px; border-radius: 7px; }
.toast .body { min-width: 0; padding-top: 1px; }
.toast .title { font-weight: 650; font-size: 13.5px; display: flex; align-items: center; gap: 6px; }
.toast .title .tick { width: 16px; height: 16px; border-radius: 99px; background: var(--accent); color: var(--accent-ink); display: inline-grid; place-items: center; font-size: 10px; font-weight: 900; }
.toast .title .warn { background: var(--danger); color: #fff; }
.toast .detail { color: var(--mute); margin-top: 2px; overflow-wrap: anywhere; }
.toast .code { font: 700 20px/1.2 ui-monospace, "Geist Mono", SFMono-Regular, Menlo, Consolas, monospace; letter-spacing: 0.12em; margin-top: 4px; color: var(--ink); }
.toast .actions { display: flex; gap: 6px; margin-top: 9px; flex-wrap: wrap; }
.btn { height: 28px; padding: 0 11px; border-radius: 8px; font-weight: 600; font-size: 12.5px; border: 1px solid var(--line); background: var(--bg-2); }
.btn:hover { border-color: var(--mute); }
.btn.primary { background: var(--accent); border-color: var(--accent); color: var(--accent-ink); }
.btn.primary:hover { filter: brightness(1.05); }
.close { width: 24px; height: 24px; border-radius: 7px; color: var(--mute); font-size: 16px; line-height: 24px; text-align: center; }
.close:hover { background: var(--bg-2); color: var(--ink); }
.timer { position: absolute; left: 0; bottom: 0; height: 2px; background: var(--accent); width: 100%; transform-origin: left; }

/* menu */
.menu {
  position: fixed; pointer-events: auto; background: var(--bg); border: 1px solid var(--line); border-radius: 12px;
  box-shadow: var(--shadow); padding: 6px; min-width: 260px; max-width: 360px; max-height: 320px; overflow: auto;
  animation: in 160ms ease-out;
}
.menu .head { display: flex; align-items: center; gap: 7px; padding: 4px 6px 7px; color: var(--mute); font-size: 11.5px; font-weight: 600; letter-spacing: .02em; }
.item { width: 100%; display: grid; grid-template-columns: 30px 1fr; gap: 10px; align-items: center; text-align: left; padding: 7px 8px; border-radius: 8px; }
.item:hover, .item.active { background: var(--accent-soft); }
.item .logo { width: 30px; height: 30px; border-radius: 8px; background: #fafafa; border: 1px solid var(--line); display: grid; place-items: center; overflow: hidden; font-weight: 700; color: #0a1404; font-size: 13px; }
.item .logo img { width: 22px; height: 22px; object-fit: contain; }
.item .logo.spark { background: var(--accent); border-color: var(--accent); color: var(--accent-ink); font-size: 15px; }
.item .name { font-weight: 600; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.item .sub { color: var(--mute); font-size: 12px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.sep { height: 1px; background: var(--line); margin: 5px 4px; }
.note { padding: 6px 8px 8px; color: var(--mute); }

/* badge inside a field */
.badge {
  position: fixed; pointer-events: auto; width: 22px; height: 22px; border-radius: 7px; padding: 0; overflow: hidden;
  box-shadow: 0 1px 3px rgba(0,0,0,.25); opacity: .92; transition: transform 120ms ease, opacity 120ms ease;
}
.badge:hover { opacity: 1; transform: scale(1.08); }
.badge img { width: 100%; height: 100%; display: block; }
`;

function element(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text != null) node.textContent = text;
  return node;
}

export function createUi({ markUrl, onToastAction, onToastDone, onPick, onBadge }) {
  const host = document.createElement('loginscout-ui');
  host.style.cssText = 'all: initial; position: fixed; top: 0; left: 0; width: 0; height: 0; z-index: 2147483647;';
  // Dev builds leave the root open so the browser tests can reach the toast and menu.
  const shadow = host.attachShadow({ mode: __LS_DEV__ ? 'open' : 'closed' });
  const style = document.createElement('style');
  style.textContent = STYLES;
  const layer = element('div', 'layer');
  shadow.append(style, layer);

  function mount() {
    if (!host.isConnected) (document.documentElement || document.body).appendChild(host);
  }

  function mark(small = false) {
    const img = element('img', small ? 'mark small' : 'mark');
    img.src = markUrl;
    img.alt = '';
    return img;
  }

  /* ---------- toast ---------- */

  let toastNode = null;
  let toastTimer = 0;
  let currentToast = null;

  function removeToast(notify = true, { instant = false } = {}) {
    window.clearTimeout(toastTimer);
    const node = toastNode;
    const toast = currentToast;
    toastNode = null;
    currentToast = null;
    if (node && instant) node.remove();
    else if (node) {
      node.classList.add('out');
      window.setTimeout(() => node.remove(), 200);
    }
    if (notify && toast) onToastDone(toast);
  }

  function showToast(toast) {
    if (!toast) return;
    if (currentToast?.id === toast.id) return;
    mount();
    // The old notice makes way at once so two never overlap.
    if (toastNode) removeToast(true, { instant: true });
    currentToast = toast;

    const node = element('div', 'toast');
    node.setAttribute('role', 'status');
    const body = element('div', 'body');
    const title = element('div', 'title');
    if (['saved', 'updated', 'generated'].includes(toast.kind)) title.append(element('span', 'tick', '✓'));
    if (['error', 'limit'].includes(toast.kind)) title.append(element('span', 'tick warn', '!'));
    title.append(element('span', 'label', toast.title || 'LoginScout'));
    body.append(title);
    if (toast.code) body.append(element('div', 'code', toast.code));
    if (toast.detail) body.append(element('div', 'detail', toast.detail));
    if (toast.actions?.length) {
      const actions = element('div', 'actions');
      for (const action of toast.actions) {
        const button = element('button', action.primary ? 'btn primary' : 'btn', action.label);
        button.type = 'button';
        button.addEventListener('click', (event) => {
          event.stopPropagation();
          const keepOpen = onToastAction(toast, action.id);
          if (!keepOpen) removeToast(false);
        });
        actions.append(button);
      }
      body.append(actions);
    }
    const close = element('button', 'close', '×');
    close.type = 'button';
    close.setAttribute('aria-label', 'Close');
    close.addEventListener('click', () => removeToast(true));
    node.append(mark(), body, close);

    // expiresAt is shared with the background, so a toast re-shown after a redirect keeps its time.
    const duration = Math.max(1500, (toast.expiresAt || Date.now() + 7000) - Date.now());
    const timer = element('div', 'timer');
    node.append(timer);
    let left = duration;
    let started = Date.now();
    const run = () => {
      started = Date.now();
      timer.animate([{ transform: `scaleX(${left / duration})` }, { transform: 'scaleX(0)' }], { duration: left, fill: 'forwards' });
      toastTimer = window.setTimeout(() => removeToast(true), left);
    };
    node.addEventListener('mouseenter', () => {
      window.clearTimeout(toastTimer);
      left = Math.max(800, left - (Date.now() - started));
      timer.getAnimations().forEach((animation) => animation.pause());
    });
    node.addEventListener('mouseleave', run);

    layer.append(node);
    toastNode = node;
    run();
  }

  /* ---------- menu ---------- */

  let menuNode = null;
  let menuAnchor = null;
  let menuItems = [];
  let active = -1;

  function placeMenu() {
    if (!menuNode || !menuAnchor?.isConnected) return closeMenu();
    const rect = menuAnchor.getBoundingClientRect();
    const width = Math.min(Math.max(rect.width, 280), 360, window.innerWidth - 16);
    const left = Math.min(Math.max(8, rect.left), window.innerWidth - width - 8);
    const height = menuNode.offsetHeight || 200;
    const below = rect.bottom + 6;
    const top = below + height > window.innerHeight - 8 && rect.top - height - 6 > 8 ? rect.top - height - 6 : below;
    menuNode.style.width = `${width}px`;
    menuNode.style.left = `${left}px`;
    menuNode.style.top = `${top}px`;
  }

  function highlight(index) {
    active = index;
    menuNode?.querySelectorAll('.item').forEach((node, i) => node.classList.toggle('active', i === index));
  }

  function openMenu(anchor, items) {
    mount();
    closeMenu();
    menuAnchor = anchor;
    menuItems = items.filter((item) => item.type !== 'note' && item.type !== 'sep');
    active = -1;

    const node = element('div', 'menu');
    node.setAttribute('role', 'listbox');
    const head = element('div', 'head');
    head.append(mark(true), document.createTextNode('LoginScout'));
    node.append(head);

    for (const item of items) {
      if (item.type === 'sep') {
        node.append(element('div', 'sep'));
        continue;
      }
      if (item.type === 'note') {
        node.append(element('div', 'note', item.text));
        continue;
      }
      const button = element('button', 'item');
      button.type = 'button';
      button.setAttribute('role', 'option');
      const logo = element('span', item.type === 'action' ? 'logo spark' : 'logo');
      if (item.type === 'action') {
        logo.textContent = item.icon || '✦';
      } else if (item.logo) {
        const img = element('img');
        img.src = item.logo;
        img.alt = '';
        img.addEventListener('error', () => {
          logo.textContent = (item.name || '?').slice(0, 1).toUpperCase();
        });
        logo.append(img);
      } else {
        logo.textContent = (item.name || '?').slice(0, 1).toUpperCase();
      }
      const text = element('span');
      text.style.minWidth = '0';
      text.append(element('div', 'name', item.name || item.title), element('div', 'sub', item.label || item.subtitle || ''));
      button.append(logo, text);
      // mousedown keeps focus in the page's field while choosing.
      button.addEventListener('mousedown', (event) => event.preventDefault());
      button.addEventListener('click', () => {
        closeMenu();
        onPick(item);
      });
      node.append(button);
    }

    layer.append(node);
    menuNode = node;
    placeMenu();
  }

  function closeMenu() {
    menuNode?.remove();
    menuNode = null;
    menuAnchor = null;
    menuItems = [];
    active = -1;
  }

  /** Arrow keys / Enter / Escape while the menu is open. Returns true when the key was used. */
  function menuKey(event) {
    if (!menuNode) return false;
    if (event.key === 'Escape') {
      closeMenu();
      return true;
    }
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      const step = event.key === 'ArrowDown' ? 1 : -1;
      highlight((active + step + menuItems.length) % menuItems.length);
      return true;
    }
    if (event.key === 'Enter' && active >= 0) {
      const item = menuItems[active];
      closeMenu();
      onPick(item);
      return true;
    }
    return false;
  }

  /* ---------- badge ---------- */

  let badgeNode = null;
  let badgeAnchor = null;

  function placeBadge() {
    if (!badgeNode) return;
    if (!badgeAnchor?.isConnected) return hideBadge();
    const rect = badgeAnchor.getBoundingClientRect();
    const hidden = rect.width < 60 || rect.bottom < 0 || rect.top > window.innerHeight;
    badgeNode.style.display = hidden ? 'none' : 'block';
    badgeNode.style.left = `${rect.right - 22 - Math.min(10, rect.height / 4)}px`;
    badgeNode.style.top = `${rect.top + (rect.height - 22) / 2}px`;
  }

  function showBadge(anchor) {
    if (badgeAnchor === anchor && badgeNode) return placeBadge();
    mount();
    hideBadge();
    badgeAnchor = anchor;
    const node = element('button', 'badge');
    node.type = 'button';
    node.title = 'LoginScout';
    node.setAttribute('aria-label', 'Open LoginScout');
    const img = element('img');
    img.src = markUrl;
    img.alt = '';
    node.append(img);
    node.addEventListener('mousedown', (event) => event.preventDefault());
    node.addEventListener('click', (event) => {
      event.stopPropagation();
      onBadge(anchor);
    });
    layer.append(node);
    badgeNode = node;
    placeBadge();
  }

  function hideBadge() {
    badgeNode?.remove();
    badgeNode = null;
    badgeAnchor = null;
  }

  let frame = 0;
  function reposition() {
    if (frame) return;
    frame = window.requestAnimationFrame(() => {
      frame = 0;
      placeMenu();
      placeBadge();
    });
  }
  window.addEventListener('scroll', reposition, { capture: true, passive: true });
  window.addEventListener('resize', reposition, { passive: true });

  return {
    showToast,
    hideToast: (id) => {
      if (!id || currentToast?.id === id) removeToast(false);
    },
    openMenu,
    closeMenu,
    menuKey,
    isMenuOpen: () => Boolean(menuNode),
    menuAnchor: () => menuAnchor,
    /** True for events that started inside LoginScout's own UI. */
    isOwnEvent: (event) => (event.composedPath?.() || []).includes(host),
    showBadge,
    hideBadge,
    reposition
  };
}
