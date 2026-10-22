import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, extname, join, relative, resolve, sep } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { compile } from 'svelte/compiler';
import { writable } from 'svelte/store';
import { Window } from 'happy-dom';

const require = createRequire(import.meta.url);
const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const CACHE = join(ROOT, 'node_modules/.cache/aa-svelte-mount');

const compiled = new Map();
let windowInstalled = false;

export function installDom() {
  if (windowInstalled) return globalThis.window;
  const happy = new Window({ url: 'https://loginscout.test/app' });
  function assign(name, value) {
    try {
      Object.defineProperty(globalThis, name, { configurable: true, writable: true, value });
    } catch {
      try {
        globalThis[name] = value;
      } catch {
        /* Host already defines this global. */
      }
    }
  }
  assign('window', happy);
  assign('document', happy.document);
  assign('navigator', happy.navigator);
  assign('customElements', happy.customElements);
  assign('getComputedStyle', happy.getComputedStyle.bind(happy));
  assign('requestAnimationFrame', (fn) => happy.setTimeout(fn, 16));
  assign('cancelAnimationFrame', (id) => happy.clearTimeout(id));
  assign('history', happy.history);
  assign('location', happy.location);
  assign('sessionStorage', happy.sessionStorage);
  assign('localStorage', happy.localStorage);
  for (const name of Object.getOwnPropertyNames(happy)) {
    if (!/^[A-Z]/.test(name) || typeof happy[name] !== 'function') continue;
    // Node already owns URL, AbortController, typed arrays, etc. Redefining
    // those with happy-dom constructors aborts this host (isolate_data).
    if (name in globalThis) continue;
    assign(name, happy[name]);
  }
  globalThis.matchMedia =
    happy.matchMedia?.bind(happy) ||
    ((query) => ({
      matches: String(query).includes('min-width: 1024px'),
      media: query,
      addEventListener() {},
      removeEventListener() {},
      addListener() {},
      removeListener() {}
    }));
  windowInstalled = true;
  mkdirSync(CACHE, { recursive: true });
  return happy;
}

function cachePath(sourcePath, suffix) {
  const rel = relative(ROOT, sourcePath).replace(/[^a-zA-Z0-9._/-]+/g, '_') || 'module';
  return join(CACHE, `${rel}${suffix}`);
}

function writeStub(name, source) {
  const file = join(CACHE, `_stub_${name}.mjs`);
  writeFileSync(file, source);
  return pathToFileURL(file).href;
}

const appStubs = {
  '$app/environment': `export const browser = true; export const dev = true; export const building = false; export const version = 'test';`,
  '$app/navigation': `
    export function afterNavigate() {}
    export function beforeNavigate() {}
    export function goto() { return Promise.resolve(); }
    export function invalidate() { return Promise.resolve(); }
    export function invalidateAll() { return Promise.resolve(); }
    export function preloadData() { return Promise.resolve(); }
    export function preloadCode() { return Promise.resolve(); }
    export function replaceState() {}
    export function pushState() {}
  `,
  '$app/stores': `
    import { readable } from 'svelte/store';
    const url = new URL('https://loginscout.test/app');
    export const page = readable({ url, params: {}, route: { id: '/app' }, status: 200, error: null, data: {}, form: null });
    export const navigating = readable(null);
    export const updated = readable(false);
  `
};

function iconComponentStub() {
  return `
    export default function Icon(options) {
      const target = options?.target;
      if (target) {
        const el = document.createElement('span');
        el.dataset.icon = 'stub';
        target.appendChild(el);
      }
      return { $set() {}, $on() { return () => {}; }, $destroy() {} };
    }
  `;
}

function stubIconsModule(names) {
  const unique = [...new Set(names.length ? names : ['Icon'])];
  return `${iconComponentStub()}
${unique.map((name) => `export const ${name} = Icon;`).join('\n')}
`;
}

function stubFor(spec) {
  if (appStubs[spec]) return writeStub(spec.replace(/\W+/g, '_'), appStubs[spec]);
  if (spec === '@tabler/icons-svelte' || spec.startsWith('@tabler/icons-svelte/')) {
    return writeStub('tabler_icons', stubIconsModule([
      'IconSparkles', 'IconX', 'IconPlus', 'IconSearch', 'IconMenu2', 'IconClock',
      'IconStar', 'IconArchive', 'IconArrowsSort', 'IconSortAscendingLetters',
      'IconCheck', 'IconCopy', 'IconLock'
    ]));
  }
  return '';
}

function resolveExisting(base) {
  const candidates = [
    base,
    `${base}.js`,
    `${base}.mjs`,
    `${base}.svelte`,
    join(base, 'index.js'),
    join(base, 'index.svelte')
  ];
  for (const candidate of candidates) {
    try {
      readFileSync(candidate);
      return candidate;
    } catch {
      /* try next */
    }
  }
  return '';
}

function resolveSpecifier(spec, fromFile) {
  const stub = stubFor(spec);
  if (stub) return stub;
  if (spec === 'svelte') {
    return pathToFileURL(join(ROOT, 'node_modules/svelte/src/index-client.js')).href;
  }
  if (spec.startsWith('$lib/')) return resolveExisting(join(ROOT, 'src/lib', spec.slice(5)));
  if (spec.startsWith('$redesign/')) return resolveExisting(join(ROOT, 'src/lib/redesign', spec.slice(10)));
  if (spec.startsWith('$components/')) return resolveExisting(join(ROOT, 'src/components', spec.slice(13)));
  if (spec.startsWith('.')) return resolveExisting(resolve(dirname(fromFile), spec));
  return spec;
}

function rewriteImports(code, fromFile) {
  return code.replace(
    /((?:import|export)(?:\s+type)?(?:\s+[\s\S]{0,20000}?\sfrom\s+|\s+)|import\s*\(\s*)['"]([^'"]+)['"]/g,
    (full, prefix, spec) => {
      const resolved = resolveSpecifier(spec, fromFile);
      if (!resolved || resolved === spec) return full;
      if (resolved.startsWith('file:')) return `${prefix}'${resolved}'`;
      const prepared = prepareModule(resolved);
      return `${prefix}'${prepared}'`;
    }
  );
}

export function prepareModule(sourcePath) {
  const abs = resolve(sourcePath);
  if (compiled.has(abs)) return compiled.get(abs);
  if (abs.includes(`${sep}node_modules${sep}`)) {
    const href = pathToFileURL(abs).href;
    compiled.set(abs, href);
    return href;
  }
  compiled.set(abs, pathToFileURL(abs).href);
  if (abs.endsWith(`${sep}icons.js`) && abs.includes(`${sep}redesign${sep}`)) {
    const names = [...readFileSync(abs, 'utf8').matchAll(/\bIcon[A-Za-z0-9]+\b/g)].map((m) => m[0]);
    const href = writeStub('redesign_icons', stubIconsModule(names));
    compiled.set(abs, href);
    return href;
  }
  const ext = extname(abs);
  if (ext === '.svelte') {
    const source = readFileSync(abs, 'utf8');
    const result = compile(source, {
      filename: abs,
      css: 'injected',
      discloseVersion: false
    });
    const rewritten = rewriteImports(result.js.code, abs);
    const out = cachePath(abs, '.mjs');
    mkdirSync(dirname(out), { recursive: true });
    writeFileSync(out, rewritten);
    const href = pathToFileURL(out).href;
    compiled.set(abs, href);
    return href;
  }
  if (ext === '.js' || ext === '.mjs') {
    const source = readFileSync(abs, 'utf8');
    if (!/\bfrom\s+['"]|\bimport\s*\(/.test(source) && !specNeedsRewrite(source)) {
      const href = pathToFileURL(abs).href;
      compiled.set(abs, href);
      return href;
    }
    const rewritten = rewriteImports(source, abs);
    if (rewritten === source && !source.includes('$lib/') && !source.includes('@tabler/')) {
      const href = pathToFileURL(abs).href;
      compiled.set(abs, href);
      return href;
    }
    const out = cachePath(abs, '.mjs');
    mkdirSync(dirname(out), { recursive: true });
    writeFileSync(out, rewritten);
    const href = pathToFileURL(out).href;
    compiled.set(abs, href);
    return href;
  }
  try {
    const href = pathToFileURL(require.resolve(abs)).href;
    compiled.set(abs, href);
    return href;
  } catch {
    compiled.set(abs, abs);
    return abs;
  }
}

function specNeedsRewrite(source) {
  return /from\s+['"](?:\$lib\/|\$app\/|\$redesign\/|\$components\/|@tabler\/)/.test(source);
}

export async function loadSvelte(relOrAbs) {
  installDom();
  const abs = resolve(ROOT, relOrAbs);
  const href = prepareModule(abs);
  return import(href);
}

export function testVault(overrides = {}) {
  const state = writable({
    billingReady: true,
    billingStatusError: '',
    billing: { plan: 'free', status: 'inactive' },
    billingBusy: '',
    billingMessage: '',
    upgradeOpen: false,
    accounts: [],
    mailCredentials: { username: 'pin-user', authHash: 'a'.repeat(64) },
    accessEmail: '',
    currentProfileName: 'PinUser',
    currentProfileAvatar: '',
    currentPlan: { name: 'Free' },
    accountLimit: 5,
    atAccountLimit: false,
    ...overrides.snap
  });
  const form = writable({});
  const vault = {
    state,
    search: writable(''),
    libraryLayout: writable('grid'),
    sortMode: writable('recent'),
    form,
    addAccount: async () => true,
    accountCredentialError: writable(''),
    platformFieldError: writable(''),
    selectedIdStore: {
      subscribe(fn) {
        fn('acct-test');
        return () => {};
      }
    },
    openUpgrade() {
      state.update((snap) => ({ ...snap, upgradeOpen: true }));
    },
    closeUpgrade() {
      state.update((snap) => ({ ...snap, upgradeOpen: false }));
    },
    beginCheckout() {},
    loadBillingStatus() {},
    chooseSortMode() {},
    lockVault() {},
    exportEncryptedBackup() {},
    signOutAccount() {},
    updateAccount() {},
    toggleFavorite() {},
    deleteAccount() {},
    flushPendingAccountEdits: async () => {},
    updateEditorPlatform() {},
    ...overrides.vault
  };
  return { vault, state, form };
}
