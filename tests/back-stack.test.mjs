import assert from 'node:assert/strict';
import test from 'node:test';
import { createBackStack, DEPTH_KEY } from '../src/app/back-stack.js';

/** Browser history stand-in: Back and go() land asynchronously, like a real browser. */
function fakeWindow() {
  const listeners = [];
  const stack = [{ page: '/app' }];
  let index = 0;
  const pops = { count: 0 };
  const win = {
    history: {
      get state() {
        return stack[index];
      },
      get length() {
        return stack.length;
      },
      pushState(state) {
        stack.splice(index + 1);
        stack.push(state);
        index += 1;
      },
      go(delta) {
        setTimeout(() => {
          index = Math.max(0, Math.min(stack.length - 1, index + delta));
          pops.count += 1;
          for (const fn of listeners) fn({ state: stack[index] });
        }, 1);
      }
    },
    addEventListener(type, fn) {
      if (type === 'popstate') listeners.push(fn);
    },
    /** The user presses Back. */
    back() {
      win.history.go(-1);
    },
    /** A real page navigation (SvelteKit pushes its own entry). */
    navigate(page) {
      win.history.pushState({ page });
    },
    get depth() {
      return Number(stack[index]?.[DEPTH_KEY]) || 0;
    },
    get page() {
      return stack[index]?.page;
    },
    get extra() {
      return stack.length - 1 - index;
    },
    pops
  };
  return win;
}

const settle = () => new Promise((resolve) => setTimeout(resolve, 20));

function popup(stack, name, log, { refuse = () => false } = {}) {
  const state = { open: false };
  const layer = stack.layer(() => {
    log.push(`back:${name}`);
    if (refuse()) return false;
    state.open = false;
    layer.sync(false);
  });
  return {
    layer,
    get open() {
      return state.open;
    },
    show() {
      state.open = true;
      layer.sync(true);
    },
    hide() {
      state.open = false;
      layer.sync(false);
    }
  };
}

test('opening a popup adds one history entry; Back closes it', async () => {
  const win = fakeWindow();
  const stack = createBackStack(win);
  const log = [];
  const sheet = popup(stack, 'sheet', log);
  sheet.show();
  await settle();
  assert.equal(win.depth, 1);
  win.back();
  await settle();
  assert.equal(sheet.open, false);
  assert.deepEqual(log, ['back:sheet']);
  assert.equal(win.depth, 0);
  assert.equal(win.history.length, 2, 'no new entries after Back');
});

test('closing a popup with its X takes its entry back off', async () => {
  const win = fakeWindow();
  const stack = createBackStack(win);
  const sheet = popup(stack, 'sheet', []);
  sheet.show();
  await settle();
  sheet.hide();
  await settle();
  assert.equal(win.depth, 0);
  assert.equal(win.page, '/app');
});

test('Back closes only the top popup when they are stacked', async () => {
  const win = fakeWindow();
  const stack = createBackStack(win);
  const log = [];
  const details = popup(stack, 'details', log);
  const confirm = popup(stack, 'confirm', log);
  details.show();
  await settle();
  confirm.show();
  await settle();
  assert.equal(win.depth, 2);
  win.back();
  await settle();
  assert.equal(confirm.open, false);
  assert.equal(details.open, true);
  assert.deepEqual(log, ['back:confirm']);
  win.back();
  await settle();
  assert.equal(details.open, false);
  assert.equal(win.depth, 0);
});

test('two popups closing together go back in one step', async () => {
  const win = fakeWindow();
  const stack = createBackStack(win);
  const details = popup(stack, 'details', []);
  const confirm = popup(stack, 'confirm', []);
  details.show();
  confirm.show();
  await settle();
  assert.equal(win.depth, 2);
  const before = win.pops.count;
  confirm.hide();
  details.hide();
  await settle();
  assert.equal(win.depth, 0);
  assert.equal(win.pops.count - before, 1, 'one history.go, not two Backs');
});

test('a popup that swaps for another reuses its entry', async () => {
  const win = fakeWindow();
  const stack = createBackStack(win);
  const log = [];
  const message = popup(stack, 'message', log);
  const mailboxes = popup(stack, 'mailboxes', log);
  message.show();
  await settle();
  const pops = win.pops.count;
  message.hide();
  mailboxes.show();
  await settle();
  assert.equal(win.depth, 1);
  assert.equal(win.pops.count, pops, 'no history traffic for a swap');
  win.back();
  await settle();
  assert.deepEqual(log, ['back:mailboxes']);
  assert.equal(win.depth, 0);
});

test('a popup can refuse Back (unsaved draft) and keeps its place', async () => {
  const win = fakeWindow();
  const stack = createBackStack(win);
  const log = [];
  let dirty = true;
  const compose = popup(stack, 'compose', log, { refuse: () => dirty });
  compose.show();
  await settle();
  win.back();
  await settle();
  assert.equal(compose.open, true);
  assert.equal(win.depth, 1, 'entry restored so the next Back asks again');
  dirty = false;
  win.back();
  await settle();
  assert.equal(compose.open, false);
  assert.equal(win.depth, 0);
});

test('closeThen runs next only after the entry is gone', async () => {
  const win = fakeWindow();
  const stack = createBackStack(win);
  const sheet = popup(stack, 'sheet', []);
  sheet.show();
  await settle();
  let depthWhenNext = null;
  sheet.layer.closeThen(() => {
    depthWhenNext = win.depth;
  });
  await settle();
  assert.equal(depthWhenNext, 0);
});

test('closeThen with no entry still runs next', async () => {
  const win = fakeWindow();
  const stack = createBackStack(win);
  const sheet = popup(stack, 'sheet', []);
  let ran = false;
  sheet.layer.closeThen(() => {
    ran = true;
  });
  await settle();
  assert.equal(ran, true);
});

test('after a page navigation, closing a leftover popup does not go back', async () => {
  const win = fakeWindow();
  const stack = createBackStack(win);
  const sheet = popup(stack, 'sheet', []);
  sheet.show();
  await settle();
  win.navigate('/app/settings');
  sheet.layer.dispose();
  await settle();
  assert.equal(win.page, '/app/settings', 'stayed on the new page');
});

test('popups that opt out (desktop) never touch history', async () => {
  const win = fakeWindow();
  const stack = createBackStack(win);
  const layer = stack.layer(() => {}, () => false);
  layer.sync(true);
  await settle();
  assert.equal(win.depth, 0);
  assert.equal(win.history.length, 1);
});
