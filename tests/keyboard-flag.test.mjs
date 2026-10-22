import assert from 'node:assert/strict';
import test from 'node:test';
import { installKeyboardFlag } from '../src/app/keyboard-flag.js';

/** A phone screen stand-in: fields to focus, a keyboard that shrinks the viewport. */
function fakePhone({ width = 390, height = 800 } = {}) {
  const listeners = new Map();
  const attrs = new Set();
  const field = (matches) => ({ matches: () => matches });
  const viewport = {
    height,
    scale: 1,
    listeners: [],
    addEventListener(_type, fn) {
      this.listeners.push(fn);
    },
    removeEventListener(_type, fn) {
      this.listeners = this.listeners.filter((other) => other !== fn);
    }
  };
  const win = {
    innerWidth: width,
    innerHeight: height,
    visualViewport: viewport,
    document: {
      activeElement: null,
      documentElement: {
        hasAttribute: (name) => attrs.has(name),
        toggleAttribute: (name, on) => (on ? attrs.add(name) : attrs.delete(name)),
        removeAttribute: (name) => attrs.delete(name)
      }
    },
    addEventListener(type, fn) {
      listeners.set(type, [...(listeners.get(type) || []), fn]);
    },
    removeEventListener(type, fn) {
      listeners.set(type, (listeners.get(type) || []).filter((other) => other !== fn));
    }
  };
  const fire = (type) => {
    for (const fn of listeners.get(type) || []) fn();
  };
  const resize = (nextHeight, nextWidth = win.innerWidth) => {
    win.innerWidth = nextWidth;
    win.innerHeight = nextHeight;
    viewport.height = nextHeight;
    for (const fn of viewport.listeners) fn();
    fire('resize');
  };
  return {
    win,
    viewport,
    resize,
    get flagged() {
      return attrs.has('data-keyboard');
    },
    focusText() {
      win.document.activeElement = field(true);
      fire('focusin');
    },
    focusButton() {
      win.document.activeElement = field(false);
      fire('focusin');
    },
    blur() {
      win.document.activeElement = null;
      fire('focusout');
    },
    listenerCount: () => [...listeners.values()].reduce((sum, list) => sum + list.length, 0) + viewport.listeners.length
  };
}

const tick = () => new Promise((resolve) => setTimeout(resolve, 5));

test('flags the page while the keyboard is up, and clears it when it closes', () => {
  const phone = fakePhone();
  installKeyboardFlag(phone.win);
  assert.equal(phone.flagged, false);
  phone.focusText();
  assert.equal(phone.flagged, false, 'focus alone is not a keyboard');
  phone.resize(470);
  assert.equal(phone.flagged, true);
  phone.resize(800);
  assert.equal(phone.flagged, false, 'keyboard hidden with the field still focused');
});

test('a shrinking screen without a text field focused is not a keyboard', () => {
  const phone = fakePhone();
  installKeyboardFlag(phone.win);
  phone.resize(470);
  assert.equal(phone.flagged, false);
  phone.focusButton();
  assert.equal(phone.flagged, false);
});

test('the address bar sliding away is too small to count', () => {
  const phone = fakePhone({ height: 744 });
  installKeyboardFlag(phone.win);
  phone.resize(800); // Address bar hides: the screen grows.
  phone.focusText();
  phone.resize(744); // ...and comes back.
  assert.equal(phone.flagged, false);
});

test('pinch zoom is not a keyboard', () => {
  const phone = fakePhone();
  installKeyboardFlag(phone.win);
  phone.focusText();
  phone.viewport.scale = 2;
  phone.viewport.height = 400;
  for (const fn of phone.viewport.listeners) fn();
  assert.equal(phone.flagged, false);
});

test('rotating starts the measurement again', () => {
  const phone = fakePhone({ width: 390, height: 800 });
  installKeyboardFlag(phone.win);
  phone.focusText();
  phone.resize(390, 800); // Landscape: shorter, but a new width.
  assert.equal(phone.flagged, false);
  phone.resize(200, 800);
  assert.equal(phone.flagged, true, 'landscape keyboard');
});

test('moving between fields keeps the flag; leaving them clears it', async () => {
  const phone = fakePhone();
  installKeyboardFlag(phone.win);
  phone.focusText();
  phone.resize(470);
  phone.blur();
  assert.equal(phone.flagged, true, 'no flicker between fields');
  phone.focusText(); // Next field gets focus before the delayed check runs.
  await tick();
  assert.equal(phone.flagged, true);
  phone.blur();
  await tick();
  assert.equal(phone.flagged, false);
});

test('uninstalling removes the listeners and the flag', () => {
  const phone = fakePhone();
  const uninstall = installKeyboardFlag(phone.win);
  phone.focusText();
  phone.resize(470);
  assert.equal(phone.flagged, true);
  uninstall();
  assert.equal(phone.flagged, false);
  assert.equal(phone.listenerCount(), 0);
});
