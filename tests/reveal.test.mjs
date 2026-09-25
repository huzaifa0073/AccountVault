import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { reveal } from '../src/lib/redesign/reveal.js';

function installDom({ reduced = false, innerHeight = 800, clientHeight = 0, Observer } = {}) {
  const htmlClasses = new Set();
  const previous = {
    document: globalThis.document,
    window: globalThis.window,
    IntersectionObserver: globalThis.IntersectionObserver
  };
  globalThis.document = {
    documentElement: {
      clientHeight,
      classList: {
        add: (name) => htmlClasses.add(name),
        contains: (name) => htmlClasses.has(name)
      }
    }
  };
  globalThis.window = {
    innerHeight,
    matchMedia: (query) => ({
      matches: reduced && String(query).includes('prefers-reduced-motion')
    })
  };
  if (Observer) globalThis.IntersectionObserver = Observer;
  else delete globalThis.IntersectionObserver;
  return {
    htmlClasses,
    restore() {
      globalThis.document = previous.document;
      globalThis.window = previous.window;
      if (previous.IntersectionObserver) globalThis.IntersectionObserver = previous.IntersectionObserver;
      else delete globalThis.IntersectionObserver;
    }
  };
}

function createNode(rect) {
  const classes = new Set();
  return {
    classes,
    classList: {
      add: (...names) => names.forEach((name) => classes.add(name)),
      remove: (...names) => names.forEach((name) => classes.delete(name)),
      contains: (name) => classes.has(name)
    },
    getBoundingClientRect: () => rect
  };
}

class MockObserver {
  static instances = [];
  constructor(callback, options) {
    this.callback = callback;
    this.options = options;
    this.disconnected = false;
    MockObserver.instances.push(this);
  }
  observe() {}
  disconnect() {
    this.disconnected = true;
  }
  intersect() {
    this.callback([{ isIntersecting: true }]);
  }
}

test('in-viewport nodes are shown synchronously and never marked pending', () => {
  MockObserver.instances = [];
  const dom = installDom({ Observer: MockObserver });
  try {
    const node = createNode({ top: 120, bottom: 400, width: 320, height: 280 });
    const action = reveal(node);
    assert.equal(node.classList.contains('is-visible'), true);
    assert.equal(node.classList.contains('reveal-ready'), false);
    assert.equal(dom.htmlClasses.has('rd-js'), true);
    assert.equal(MockObserver.instances.length, 0);
    action.destroy();
    assert.equal(node.classList.contains('is-visible'), true);
  } finally {
    dom.restore();
  }
});

test('a cancelled in-viewport frame cannot leave the node hidden', () => {
  const dom = installDom({ Observer: MockObserver });
  const frames = [];
  const previousRaf = globalThis.requestAnimationFrame;
  const previousCancel = globalThis.cancelAnimationFrame;
  globalThis.requestAnimationFrame = (callback) => {
    frames.push(callback);
    return frames.length;
  };
  globalThis.cancelAnimationFrame = (id) => {
    frames[id - 1] = null;
  };
  try {
    const node = createNode({ top: 10, bottom: 80, width: 200, height: 70 });
    const action = reveal(node);
    action.destroy();
    for (const frame of frames) frame?.();
    assert.equal(node.classList.contains('is-visible'), true);
    assert.equal(node.classList.contains('reveal-ready'), false);
  } finally {
    globalThis.requestAnimationFrame = previousRaf;
    globalThis.cancelAnimationFrame = previousCancel;
    dom.restore();
  }
});

test('off-screen nodes stay pending until shown, and destroy reveals them', () => {
  MockObserver.instances = [];
  const dom = installDom({ Observer: MockObserver });
  try {
    const node = createNode({ top: 1400, bottom: 1800, width: 320, height: 400 });
    const action = reveal(node, { threshold: 0.14, rootMargin: '0px', fallbackMs: 0 });
    assert.equal(node.classList.contains('reveal-ready'), true);
    assert.equal(node.classList.contains('is-visible'), false);
    assert.equal(dom.htmlClasses.has('rd-js'), true);
    assert.equal(MockObserver.instances.length, 1);
    assert.equal(MockObserver.instances[0].options.threshold, 0.14);
    assert.equal(MockObserver.instances[0].options.rootMargin, '0px');
    action.destroy();
    assert.equal(MockObserver.instances[0].disconnected, true);
    assert.equal(node.classList.contains('is-visible'), true);
    assert.equal(node.classList.contains('reveal-ready'), false);
  } finally {
    dom.restore();
  }
});

test('intersection shows an off-screen node once', () => {
  MockObserver.instances = [];
  const dom = installDom({ Observer: MockObserver });
  try {
    const node = createNode({ top: 2000, bottom: 2400, width: 100, height: 400 });
    const action = reveal(node, { fallbackMs: 0 });
    MockObserver.instances[0].intersect();
    MockObserver.instances[0].intersect();
    assert.equal(node.classList.contains('is-visible'), true);
    assert.equal(node.classList.contains('reveal-ready'), false);
    assert.equal(MockObserver.instances[0].disconnected, true);
    action.destroy();
  } finally {
    dom.restore();
  }
});

test('reduced motion and missing IntersectionObserver show immediately', () => {
  const reduced = installDom({ reduced: true, Observer: MockObserver });
  try {
    const node = createNode({ top: 2000, bottom: 2400, width: 100, height: 400 });
    reveal(node);
    assert.equal(node.classList.contains('is-visible'), true);
    assert.equal(node.classList.contains('reveal-ready'), false);
  } finally {
    reduced.restore();
  }

  const legacy = installDom({ Observer: undefined });
  try {
    const node = createNode({ top: 20, bottom: 80, width: 100, height: 60 });
    reveal(node);
    assert.equal(node.classList.contains('is-visible'), true);
    assert.equal(legacy.htmlClasses.has('rd-js'), false);
  } finally {
    legacy.restore();
  }
});

test('an unusable viewport does not hide on-screen content', () => {
  const dom = installDom({ innerHeight: 0, clientHeight: 0, Observer: MockObserver });
  try {
    const node = createNode({ top: 40, bottom: 200, width: 300, height: 160 });
    reveal(node);
    assert.equal(node.classList.contains('is-visible'), true);
    assert.equal(node.classList.contains('reveal-ready'), false);
  } finally {
    dom.restore();
  }
});

test('pricing and landing reveal CSS stays visible without the pending class', () => {
  const pricing = readFileSync(new URL('../src/routes/pricing/+page.svelte', import.meta.url), 'utf8');
  const landing = readFileSync(new URL('../src/lib/redesign/screens/LandingScreen.svelte', import.meta.url), 'utf8');
  const planCards = readFileSync(new URL('../src/lib/redesign/components/pricing/PlanCards.svelte', import.meta.url), 'utf8');

  assert.match(pricing, /\.reveal \{\s*opacity: 1;/);
  assert.doesNotMatch(pricing, /\.reveal \{\s*opacity: 0;/);
  assert.match(pricing, /html\.rd-js[\s\S]*\.reveal:global\(\.reveal-ready\):not\(:global\(\.is-visible\)\)/);
  assert.match(pricing, /from '\$redesign\/reveal\.js'/);
  assert.doesNotMatch(pricing, /function reveal\(node\)/);
  assert.match(pricing, /prefers-reduced-motion: reduce/);

  // The plan cards moved into a shared component; the same visible-by-default rules apply there.
  assert.match(planCards, /\.reveal \{\s*opacity: 1;/);
  assert.match(planCards, /html\.rd-js[\s\S]*\.reveal:global\(\.reveal-ready\):not\(:global\(\.is-visible\)\)/);
  assert.match(planCards, /from '\.\.\/\.\.\/reveal\.js'/);
  assert.match(planCards, /\.feature \{\s*display: flex;[\s\S]*?opacity: 1;/);
  assert.match(planCards, /prefers-reduced-motion: reduce/);

  assert.match(landing, /\.lp-reveal \{\s*opacity: 1;/);
  assert.doesNotMatch(landing, /\.lp-reveal \{\s*opacity: 0;/);
  assert.match(landing, /html\.rd-js[\s\S]*\.lp-reveal:global\(\.reveal-ready\):not\(:global\(\.is-visible\)\)/);
  assert.match(landing, /from '\.\.\/reveal\.js'/);
  assert.doesNotMatch(landing, /function reveal\(node\)/);
  assert.match(landing, /prefers-reduced-motion: reduce/);
});
