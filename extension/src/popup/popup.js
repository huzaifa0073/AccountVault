const app = document.getElementById('app');
// popup.html?tab=<id> acts on that tab, for when the popup is opened in its own tab or window.
const targetTabId = Number(new URLSearchParams(location.search).get('tab')) || undefined;

const ICONS = {
  user: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/></svg>',
  key: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="7.5" cy="15.5" r="4.5"/><path d="m10.7 12.3 9.8-9.8M17 6l3 3M14 9l2 2"/></svg>',
  search: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>',
  spark: '<svg viewBox="0 0 24 24" fill="currentColor" width="15" height="15"><path d="M12 2.5l1.9 5.6 5.6 1.9-5.6 1.9L12 17.5l-1.9-5.6L4.5 10l5.6-1.9z"/><path d="M19 15l.9 2.1 2.1.9-2.1.9L19 21l-.9-2.1L16 18l2.1-.9z"/></svg>',
  chevron: '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="m6 9 6 6 6-6"/></svg>'
};

function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

async function call(type, payload = {}) {
  const response = await chrome.runtime.sendMessage({ type, tabId: targetTabId, ...payload });
  if (!response?.ok) {
    const error = new Error(response?.error || 'Something went wrong.');
    error.state = response?.state;
    throw error;
  }
  return response;
}

let toastTimer = 0;
function flash(message) {
  document.querySelector('.toast')?.remove();
  const node = document.createElement('div');
  node.className = 'toast';
  node.textContent = message;
  document.body.append(node);
  window.clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => node.remove(), 1800);
}

function logo(account) {
  const letter = escapeHtml((account.name || '?').slice(0, 1).toUpperCase());
  if (!account.logo) return `<span class="logo">${letter}</span>`;
  return `<span class="logo" data-letter="${letter}"><img src="${escapeHtml(account.logo)}" alt="" /></span>`;
}

function accountRow(account, { match = false } = {}) {
  return `
    <div class="row${match ? ' match' : ''}" data-id="${escapeHtml(account.id)}">
      ${logo(account)}
      <button class="meta" data-act="${match ? 'fill' : 'copy-user'}" title="${match ? 'Fill this login' : 'Copy username'}">
        <strong>${escapeHtml(account.name)}</strong>
        <span>${escapeHtml(account.label || 'No username')}</span>
      </button>
      <span class="tools">
        <button class="icon" data-act="copy-user" title="Copy username" aria-label="Copy username">${ICONS.user}</button>
        <button class="icon" data-act="copy-password" title="Copy password" aria-label="Copy password">${ICONS.key}</button>
        ${match ? '<button class="fill" data-act="fill">Fill</button>' : ''}
      </span>
    </div>`;
}

function fixLogos(root) {
  root.querySelectorAll('.logo img').forEach((img) => {
    img.addEventListener('error', () => {
      const tile = img.parentElement;
      tile.textContent = tile.dataset.letter || '?';
    });
  });
}

/* ---------- signed out ---------- */

function renderSignedOut(state, message = '') {
  app.innerHTML = `
    <div class="hero">
      <img src="icons/icon-128.png" alt="" />
      <h1>Your logins, saved as you sign in</h1>
      <p>LoginScout saves each login the moment you use it, and fills it next time.</p>
    </div>
    <div class="stack">
      <button class="btn primary" id="site">Continue on LoginScout</button>
      <p class="hint">Signed in on loginscout.com already? Open it once and this connects by itself.</p>
      <div class="or">or use your vault username</div>
      <form id="pin-form" class="stack" style="padding:0;gap:9px">
        <label class="field">Username <input id="username" autocomplete="username" spellcheck="false" /></label>
        <label class="field">PIN <input id="pin" class="pin" type="password" inputmode="numeric" maxlength="4" autocomplete="current-password" /></label>
        <p class="error" id="error" ${message ? '' : 'hidden'}>${escapeHtml(message)}</p>
        <button class="btn" id="unlock" type="submit">Unlock</button>
      </form>
    </div>`;
  app.querySelector('#site').addEventListener('click', () => call('OPEN_APP', { path: '/login' }).then(() => window.close()));
  bindPinForm();
}

function renderLocked(status) {
  app.innerHTML = `
    <div class="hero">
      <img src="icons/icon-128.png" alt="" />
      <h1>Unlock LoginScout</h1>
      <p>${escapeHtml(status.label)}</p>
    </div>
    <form id="pin-form" class="stack">
      <input id="username" type="hidden" value="${escapeHtml(status.label)}" />
      <label class="field">PIN <input id="pin" class="pin" type="password" inputmode="numeric" maxlength="4" autocomplete="current-password" autofocus /></label>
      <p class="error" id="error" hidden></p>
      <button class="btn primary" id="unlock" type="submit">Unlock</button>
      <button class="link" id="other" type="button" style="justify-self:center">Use a different vault</button>
    </form>`;
  app.querySelector('#other').addEventListener('click', () => call('DISCONNECT').then(render));
  bindPinForm();
  app.querySelector('#pin').focus();
}

function bindPinForm() {
  const form = app.querySelector('#pin-form');
  const pin = app.querySelector('#pin');
  pin.addEventListener('input', () => {
    pin.value = pin.value.replace(/\D/g, '').slice(0, 4);
    if (pin.value.length === 4 && app.querySelector('#username').value.trim()) form.requestSubmit();
  });
  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    const error = app.querySelector('#error');
    const button = app.querySelector('#unlock');
    error.hidden = true;
    button.disabled = true;
    button.textContent = 'Unlocking…';
    try {
      const state = await call('UNLOCK_PIN', { username: app.querySelector('#username').value, pin: pin.value });
      draw(state);
    } catch (problem) {
      error.hidden = false;
      error.textContent = problem.message;
      button.disabled = false;
      button.textContent = 'Unlock';
      pin.value = '';
      pin.focus();
    }
  });
}

function renderMessage(title, text, { action = 'Open LoginScout', path = '/app' } = {}) {
  app.innerHTML = `
    <div class="hero">
      <img src="icons/icon-128.png" alt="" />
      <h1>${escapeHtml(title)}</h1>
      <p>${escapeHtml(text)}</p>
    </div>
    <div class="stack">
      <button class="btn primary" id="open">${escapeHtml(action)}</button>
      <button class="btn" id="retry">Try again</button>
    </div>`;
  app.querySelector('#open').addEventListener('click', () => call('OPEN_APP', { path }).then(() => window.close()));
  app.querySelector('#retry').addEventListener('click', render);
}

/* ---------- connected ---------- */

function planLine(state) {
  const plan = state.plan;
  if (!plan || plan.limit == null) return '';
  const name = plan.plan === 'free' ? 'Free plan' : `${plan.plan.charAt(0).toUpperCase()}${plan.plan.slice(1)} plan`;
  const near = state.total >= plan.limit - 1;
  return `<div class="plan"><span>${escapeHtml(name)} · ${state.total} of ${plan.limit} logins</span>${
    near ? '<button class="link" id="upgrade">Get more room</button>' : ''
  }</div>`;
}

function renderReady(state) {
  const { status, page, matches = [], all = [], settings } = state;
  const siteBlock = page.web
    ? `
      <div class="section">
        <div class="eyebrow"><b>${escapeHtml(page.site || page.host)}</b><span>${escapeHtml(page.host)}</span></div>
        <div class="list">
          ${
            matches.length
              ? matches.map((account) => accountRow(account, { match: true })).join('')
              : '<div class="empty">No saved logins here yet.<br />Sign in on this page and LoginScout saves it.</div>'
          }
        </div>
      </div>
      <div class="section">
        <button class="btn" id="generate">${ICONS.spark} Create a new login for this site</button>
      </div>`
    : '';

  app.innerHTML = `
    <div class="top">
      <div class="brand"><img src="icons/icon-48.png" alt="" /> LoginScout</div>
      <button class="who" id="who" title="${escapeHtml(status.label)}"><span>${escapeHtml(status.label)}</span>${ICONS.chevron}</button>
      <div class="menu" id="menu" hidden>
        <button id="open-vault">Open my vault</button>
        ${status.mode === 'pin' ? '<button id="lock">Lock</button>' : ''}
        <button id="disconnect" class="danger">${status.mode === 'pin' ? 'Use a different vault' : 'Disconnect this browser'}</button>
      </div>
    </div>
    ${siteBlock}
    <div class="section">
      <div class="search">${ICONS.search}<input id="search" placeholder="Search ${all.length} saved logins" autocomplete="off" spellcheck="false" /></div>
      <div class="results list" id="results"></div>
      ${planLine(state)}
    </div>
    <div class="foot">
      <label class="switch"><input type="checkbox" id="autosave" ${settings.autoSave ? 'checked' : ''} /> Save new logins automatically</label>
      <button class="link" id="open">Open vault</button>
    </div>`;
  fixLogos(app);

  const menu = app.querySelector('#menu');
  app.querySelector('#who').addEventListener('click', (event) => {
    event.stopPropagation();
    menu.hidden = !menu.hidden;
  });
  document.onclick = () => {
    menu.hidden = true;
  };
  app.querySelector('#open-vault').addEventListener('click', () => call('OPEN_APP').then(() => window.close()));
  app.querySelector('#open').addEventListener('click', () => call('OPEN_APP').then(() => window.close()));
  app.querySelector('#lock')?.addEventListener('click', () => call('LOCK').then(draw));
  app.querySelector('#disconnect').addEventListener('click', () => call('DISCONNECT').then(draw));
  app.querySelector('#upgrade')?.addEventListener('click', () => call('OPEN_APP', { path: '/pricing' }).then(() => window.close()));
  app.querySelector('#autosave').addEventListener('change', (event) => {
    call('SET_SETTINGS', { autoSave: event.target.checked }).then(() =>
      flash(event.target.checked ? 'New logins save automatically' : 'LoginScout will ask before saving')
    );
  });

  const generateButton = app.querySelector('#generate');
  generateButton?.addEventListener('click', async () => {
    generateButton.disabled = true;
    generateButton.textContent = 'Creating…';
    try {
      await call('GENERATE_ACTIVE_TAB');
      window.close();
    } catch (problem) {
      flash(problem.message);
      generateButton.disabled = false;
      generateButton.innerHTML = `${ICONS.spark} Create a new login for this site`;
    }
  });

  const results = app.querySelector('#results');
  const search = app.querySelector('#search');
  search.addEventListener('input', () => {
    const query = search.value.trim().toLowerCase();
    if (!query) {
      results.innerHTML = '';
      return;
    }
    const found = all.filter((account) => `${account.name} ${account.label}`.toLowerCase().includes(query)).slice(0, 30);
    results.innerHTML = found.length
      ? found.map((account) => accountRow(account)).join('')
      : '<div class="empty">Nothing matches that.</div>';
    fixLogos(results);
  });
  if (!page.web || !matches.length) search.focus();

  // Assigned (not added) so redrawing never stacks a second handler.
  app.onclick = async (event) => {
    const button = event.target.closest('[data-act]');
    const row = event.target.closest('.row');
    if (!button || !row) return;
    const id = row.dataset.id;
    const act = button.dataset.act;
    try {
      if (act === 'fill') {
        await call('FILL_ACTIVE_TAB', { accountId: id });
        window.close();
        return;
      }
      const field = act === 'copy-password' ? 'password' : 'username';
      const { value } = await call('COPY_SECRET', { accountId: id, field });
      if (!value) {
        flash(field === 'password' ? 'No password saved' : 'No username saved');
        return;
      }
      await navigator.clipboard.writeText(value);
      flash(field === 'password' ? 'Password copied' : 'Username copied');
    } catch (problem) {
      flash(problem.message);
    }
  };
}

/* ---------- state machine ---------- */

function draw(state) {
  const { status } = state;
  if (status.state === 'ready') return renderReady(state);
  if (status.state === 'locked') return renderLocked(status);
  if (status.state === 'needs_vault') {
    return renderMessage('Finish setting up your vault', `You're signed in as ${status.label}. Open LoginScout once to create your vault.`);
  }
  if (status.state === 'needs_migration') {
    return renderMessage('One quick step on LoginScout', 'Open your vault on loginscout.com once to finish updating it. Then come back here.');
  }
  if (status.state === 'offline') {
    return renderMessage("Can't reach LoginScout", status.message || 'Check your connection and try again.', { action: 'Open loginscout.com' });
  }
  if (status.state === 'error') return renderMessage('Something went wrong', status.message || 'Try again in a moment.');
  return renderSignedOut(status);
}

async function render() {
  try {
    draw(await call('POPUP_STATE'));
  } catch (problem) {
    renderMessage('Something went wrong', problem.message);
  }
}

render();
