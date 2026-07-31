/**
 * Split monolithic src/styles.css into per-component <style> blocks.
 *
 * Ownership is prefix-based. Extracted rules are wrapped in :global { }
 * so cascade/behavior matches the old global sheet. Shared tokens/resets
 * stay in styles.css.
 *
 * Usage: node scripts/colocate-css.mjs [--dry-run]
 */
import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '..');
const stylesPath = path.join(root, 'src/styles.css');
const dryRun = process.argv.includes('--dry-run');

/** @type {{ file: string, prefixes: string[], extraMatchers?: RegExp[] }[]} */
const owners = [
  {
    file: 'src/AuthWaveBackground.svelte',
    prefixes: [
      'auth-ambient',
      'glow-a',
      'glow-b',
      'glow-c',
      'auth-orbit',
      'orbit-a',
      'orbit-b',
      'auth-security-icon',
      'auth-security-icons',
    ],
    extraMatchers: [/@keyframes\s+auth-(security|ambient)-drift\b/],
  },
  {
    file: 'src/components/AuthScreen.svelte',
    prefixes: [
      'app-boot',
      'auth-shell',
      'auth-card',
      'auth-header',
      'auth-brand',
      'auth-title',
      'auth-notice',
      'auth-field',
      'auth-error',
      'auth-switch',
      'auth-form',
      'auth-text',
      'auth-pin',
      'auth-security-note',
      'google-login',
      'google-mark',
      'connected-account',
      'divider',
    ],
    extraMatchers: [/@keyframes\s+app-boot-pulse\b/],
  },
  {
    file: 'src/components/VaultSidebar.svelte',
    prefixes: [
      'vault-sidebar',
      'vault-brand',
      'vault-nav',
      'vault-filter',
      'vault-action',
      'vault-actions',
      'vault-profile',
      'vault-upgrade',
      'vault-capacity',
      'sidebar-toggle',
      'sidebar-close',
      'sidebar-section',
      'lock-button',
      'import-button',
      'sync-status',
      'cloud-user',
      'profile-card',
      'profile-avatar',
      'profile-actions',
      'profile-upload',
      'profile-message',
      'security-copy',
    ],
  },
  {
    file: 'src/components/LibraryView.svelte',
    prefixes: [
      'library-shell',
      'library-main',
      'library-toolbar',
      'library-search',
      'library-empty',
      'library-account-grid',
      'library-card-motion',
      'library-header',
      'library-title',
      'library-count',
      'library-meta',
      'sort-menu',
      'sort-trigger',
      'sort-option',
      'layout-toggle',
      'mobile-sidebar-toggle',
      'workspace',
      'list-layout',
      'hero-command',
    ],
  },
  {
    file: 'src/components/AccountCard.svelte',
    prefixes: [
      'library-account-card',
      'library-card-',
      'favorite-toggle',
      'favorite-glow',
      'favorite-motion',
      'favorite-star',
      'status-dot',
      'automatic-brand',
      'automatic-battlefield',
      'list-card',
    ],
    extraMatchers: [
      /\.list-layout\s+\.library-/,
      /\.list-layout\s+\.favorite-/,
      /\.list-layout\s+\.library-account-card/,
      /@keyframes\s+favorite-/,
    ],
  },
  {
    file: 'src/components/ui/TagInput.svelte',
    prefixes: ['tag-input', 'tag-chip'],
  },
  {
    file: 'src/components/ui/PasswordInput.svelte',
    prefixes: [
      'password-toggle',
      'password-generate',
      'account-edit-input-wrap',
    ],
  },
  {
    file: 'src/components/ui/FieldCopyButton.svelte',
    prefixes: ['field-copy-button'],
  },
  {
    file: 'src/components/SettingsPage.svelte',
    prefixes: [
      'account-settings',
      'settings-',
      'billing-',
      'current-pin',
      'pin-change',
      'theme-choice',
      'session-',
      'pricing-plan',
      'pricing-',
    ],
  },
  {
    file: 'src/components/TempMailHelper.svelte',
    prefixes: [
      'temp-mail-helper',
      'temp-mail-row',
      'temp-mail-box',
      'temp-mail-message',
      'temp-mail-claim',
      'temp-mail-list',
      'temp-mail-empty',
      'temp-mail-actions',
      'temp-mail-toolbar',
    ],
  },
  {
    file: 'src/components/TempMailPage.svelte',
    prefixes: [
      'temp-mail-page',
      'temp-mail-kept',
      'temp-mail-html-frame',
      'temp-mail-plain',
      'temp-mail-compose',
      'temp-mail-detail',
      'temp-mail-inbox',
      'temp-mail-pane',
      'temp-mail-view',
      'temp-mail-thread',
      'temp-mail-sidebar',
      'temp-mail-header',
      'temp-mail-filter',
      'temp-mail-search',
      'temp-mail-status',
      'temp-mail-refresh',
      'temp-mail-delete',
      'temp-mail-keep',
      'temp-mail-address',
      'temp-mail-copy',
      'temp-mail-meta',
      'temp-mail-subject',
      'temp-mail-from',
      'temp-mail-body',
      'temp-mail-loading',
      'temp-mail-error',
      'temp-mail-chip',
      'temp-mail-btn',
      'temp-mail-button',
      'temp-mail-field',
      'temp-mail-form',
      'temp-mail-label',
      'temp-mail-note',
      'temp-mail-banner',
      'temp-mail-grid',
      'temp-mail-card',
      'temp-mail-split',
      'temp-mail-main',
      'temp-mail-content',
      'temp-mail-item',
      'temp-mail-time',
      'temp-mail-preview',
      'temp-mail-unread',
      'temp-mail-selected',
      'temp-mail-nav',
      'temp-mail-top',
      'temp-mail-footer',
      'temp-mail-hero',
      'temp-mail-intro',
      'temp-mail-panel',
      'temp-mail-section',
      'temp-mail-stack',
      'temp-mail-title',
      'temp-mail-subtitle',
      'temp-mail-count',
      'temp-mail-badge',
      'temp-mail-icon',
      'temp-mail-link',
      'temp-mail-text',
      'temp-mail-hint',
      'temp-mail-warn',
      'temp-mail-success',
      'temp-mail-danger',
      'temp-mail-ghost',
      'temp-mail-primary',
      'temp-mail-secondary',
      'temp-mail-scroll',
      'temp-mail-frame',
      'temp-mail-iframe',
      'temp-mail-attach',
      'temp-mail-attachment',
      'temp-mail-recipient',
      'temp-mail-sender',
      'temp-mail-date',
      'temp-mail-quota',
      'temp-mail-plan',
      'temp-mail-upgrade',
      'temp-mail-create',
      'temp-mail-generate',
      'temp-mail-alias',
      'temp-mail-domain',
      'temp-mail-expire',
      'temp-mail-ttl',
      'temp-mail-countdown',
      'temp-mail-timer',
      'temp-mail-pulse',
      'temp-mail-spinner',
      'temp-mail-skeleton',
      'temp-mail-placeholder',
      'temp-mail-none',
      'temp-mail-zero',
      'temp-mail-state',
      'temp-mail-muted',
      'temp-mail-strong',
      'temp-mail-tiny',
      'temp-mail-small',
      'temp-mail-large',
      'temp-mail-xl',
      'temp-mail-row',
      'temp-mail-col',
      'temp-mail-flex',
      'temp-mail-wrap',
      'temp-mail-center',
      'temp-mail-left',
      'temp-mail-right',
      'temp-mail-gap',
      'temp-mail-pad',
      'temp-mail-border',
      'temp-mail-shadow',
      'temp-mail-radius',
      'temp-mail-bg',
      'temp-mail-fg',
      'temp-mail-accent',
      'temp-mail-surface',
      'temp-mail-overlay',
      'temp-mail-backdrop',
      'temp-mail-modal',
      'temp-mail-dialog',
      'temp-mail-popover',
      'temp-mail-menu',
      'temp-mail-option',
      'temp-mail-select',
      'temp-mail-input',
      'temp-mail-textarea',
      'temp-mail-checkbox',
      'temp-mail-switch',
      'temp-mail-toggle',
      'temp-mail-tab',
      'temp-mail-tabs',
      'temp-mail-pill',
      'temp-mail-tag',
      'temp-mail-tags',
      'temp-mail-avatar',
      'temp-mail-logo',
      'temp-mail-mark',
      'temp-mail-brand',
      'temp-mail-help',
      'temp-mail-info',
      'temp-mail-tooltip',
      'temp-mail-sr',
      'temp-mail-hidden',
      'temp-mail-visually',
      'temp-mail-focus',
      'temp-mail-hover',
      'temp-mail-active',
      'temp-mail-disabled',
      'temp-mail-open',
      'temp-mail-closed',
      'temp-mail-expanded',
      'temp-mail-collapsed',
      'temp-mail-mobile',
      'temp-mail-desktop',
      'temp-mail-responsive',
    ],
  },
  {
    file: 'src/components/AddAccountPanel.svelte',
    prefixes: [
      'library-add-panel',
      'add-account',
      'add-card',
      'add-panel',
      'add-form',
      'add-header',
      'add-footer',
      'add-body',
      'add-title',
      'add-subtitle',
      'add-section',
      'add-field',
      'add-actions',
      'add-error',
      'add-hint',
      'platform-picker',
      'platform-trigger',
      'platform-option',
      'platform-menu',
      'platform-logo',
      'platform-search',
      'platform-clear',
      'platform-chevron',
      'platform-leading',
      'platform-field',
      'custom-game',
      'category-field',
      'temp-mail-toggle',
      'mini-linked',
      'drawer-close',
      'section-toggle',
      'linked-form',
      'linked-pill',
      'linked-list',
    ],
    extraMatchers: [/@keyframes\s+platform-menu-in\b/],
  },
  {
    file: 'src/components/AccountDetailPanel.svelte',
    prefixes: [
      'library-editor',
      'library-side-panel',
      'panel-header',
      'panel-body',
      'panel-footer',
      'panel-section',
      'panel-title',
      'panel-actions',
      'panel-close',
      'panel-back',
      'panel-edit',
      'account-hero',
      'account-edit',
      'account-detail',
      'account-meta',
      'account-title',
      'account-subtitle',
      'account-status',
      'account-tags',
      'account-field',
      'account-label',
      'account-value',
      'account-note',
      'account-notes',
      'account-actions',
      'account-danger',
      'account-section',
      'account-read',
      'editor-',
      'read-',
      'quick-links',
      'section-manage',
      'notebook-',
      'details-panel',
      'side-panel',
      'link-editor',
      'notes-section',
      'saved-link',
      'saved-account',
      'compact-submit',
      'hero-links',
    ],
    extraMatchers: [
      /(^|[\s,{>+~])\.details(\.library-|\.|#|\s|,|\{|:)/,
      /\.details\s*\{/,
      /\.details\./,
    ],
  },
  {
    file: 'src/App.svelte',
    prefixes: [
      'shell-content',
      'vault-panel-slot',
      'vault-layout',
      'sidebar-backdrop',
      'upgrade-backdrop',
      'upgrade-dialog',
      'upgrade-card',
      'upgrade-title',
      'upgrade-copy',
      'upgrade-actions',
      'upgrade-features',
      'upgrade-price',
      'upgrade-plan',
      'upgrade-close',
      'upgrade-header',
      'upgrade-body',
      'upgrade-footer',
      'upgrade-cta',
      'upgrade-badge',
      'upgrade-list',
      'upgrade-item',
      'upgrade-icon',
      'upgrade-note',
      'upgrade-error',
      'upgrade-success',
      'upgrade-loading',
    ],
  },
];

/** Shared prefixes that must remain global even if they match an owner. */
const keepGlobalExact = new Set([
  'shell',
  'primary',
  'ghost',
  'danger',
  'small',
  'eyebrow',
  'sr-only',
  'hidden',
  'theme-toggle',
  'theme-state',
  'theme-orb',
  'theme-icon',
  'active-status',
  'expired',
  'obsolete',
  'brand-icon-image',
  'brand-icon-broken',
]);

function stripComments(css) {
  return css.replace(/\/\*[\s\S]*?\*\//g, '');
}

/**
 * Split top-level CSS into rule blocks (including @media/@keyframes/@supports).
 * Returns array of { text, start, end } with original offsets into `css`.
 */
function splitTopLevelRules(css) {
  const rules = [];
  let i = 0;
  const n = css.length;

  while (i < n) {
    while (i < n && /\s/.test(css[i])) i++;
    if (i >= n) break;

    // comments
    if (css[i] === '/' && css[i + 1] === '*') {
      const end = css.indexOf('*/', i + 2);
      i = end === -1 ? n : end + 2;
      continue;
    }

    const start = i;

    // @-rules
    if (css[i] === '@') {
      // find first { or ;
      while (i < n && css[i] !== '{' && css[i] !== ';') i++;
      if (i >= n) break;
      if (css[i] === ';') {
        i++;
        rules.push({ text: css.slice(start, i), start, end: i });
        continue;
      }
      // brace-matched block
      let depth = 0;
      for (; i < n; i++) {
        if (css[i] === '/' && css[i + 1] === '*') {
          const end = css.indexOf('*/', i + 2);
          i = end === -1 ? n : end + 1;
          continue;
        }
        if (css[i] === '"' || css[i] === "'") {
          const q = css[i++];
          while (i < n && css[i] !== q) {
            if (css[i] === '\\') i++;
            i++;
          }
          continue;
        }
        if (css[i] === '{') depth++;
        else if (css[i] === '}') {
          depth--;
          if (depth === 0) {
            i++;
            break;
          }
        }
      }
      rules.push({ text: css.slice(start, i), start, end: i });
      continue;
    }

    // normal rule: selector { ... }
    while (i < n && css[i] !== '{') {
      if (css[i] === '/' && css[i + 1] === '*') {
        const end = css.indexOf('*/', i + 2);
        i = end === -1 ? n : end + 1;
        continue;
      }
      i++;
    }
    if (i >= n) break;
    let depth = 0;
    for (; i < n; i++) {
      if (css[i] === '/' && css[i + 1] === '*') {
        const end = css.indexOf('*/', i + 2);
        i = end === -1 ? n : end + 1;
        continue;
      }
      if (css[i] === '"' || css[i] === "'") {
        const q = css[i++];
        while (i < n && css[i] !== q) {
          if (css[i] === '\\') i++;
          i++;
        }
        continue;
      }
      if (css[i] === '{') depth++;
      else if (css[i] === '}') {
        depth--;
        if (depth === 0) {
          i++;
          break;
        }
      }
    }
    rules.push({ text: css.slice(start, i), start, end: i });
  }

  return rules;
}

function selectorText(ruleText) {
  const t = ruleText.trim();
  if (t.startsWith('@')) {
    // for @media etc include whole prelude + inner for matching
    return t;
  }
  const brace = t.indexOf('{');
  return brace === -1 ? t : t.slice(0, brace);
}

function classNamesIn(text) {
  const names = [];
  const re = /\.([A-Za-z_][\w-]*)/g;
  let m;
  while ((m = re.exec(text))) names.push(m[1]);
  return names;
}

function assignOwner(ruleText, owners) {
  const sel = selectorText(ruleText);
  const classes = classNamesIn(sel);

  // Keep pure :root / html / body / element resets global
  if (
    /^:root\b/.test(sel.trim()) ||
    /^html\b/.test(sel.trim()) ||
    /^body\b/.test(sel.trim()) ||
    /^\*\b/.test(sel.trim()) ||
    /^(button|input|textarea|select)\b/.test(sel.trim())
  ) {
    // unless it's a descendant like :root[data-theme] .auth-card — those should go to owner
    if (!classes.length) return null;
  }

  // Prefer most specific owner by longest matching prefix
  let best = null;
  let bestLen = -1;

  for (const owner of owners) {
    for (const prefix of owner.prefixes) {
      for (const cls of classes) {
        if (cls === prefix || cls.startsWith(prefix)) {
          // avoid claiming shared utilities
          if (keepGlobalExact.has(cls) && !owner.prefixes.includes(cls) && !owner.prefixes.some((p) => cls.startsWith(p))) {
            continue;
          }
          if (prefix.length > bestLen) {
            best = owner;
            bestLen = prefix.length;
          }
        }
      }
    }
    if (owner.extraMatchers) {
      for (const re of owner.extraMatchers) {
        if (re.test(sel) || re.test(ruleText)) {
          // treat as strong match
          if (bestLen < 1000) {
            best = owner;
            bestLen = 1000;
          }
        }
      }
    }
  }

  // Longest matching prefix wins (including mixed selectors).
  return best;
}

function indentBlock(css, spaces = 2) {
  const pad = ' '.repeat(spaces);
  return css
    .trim()
    .split('\n')
    .map((line) => (line.trim() ? pad + line : ''))
    .join('\n');
}

function injectStyleBlock(svelteSource, cssBody) {
  const block = `\n<style>\n  :global {\n${indentBlock(cssBody, 4)}\n  }\n</style>\n`;

  if (/<\/style>\s*$/.test(svelteSource) || /<style[\s\S]*<\/style>/.test(svelteSource)) {
    // Append into existing style as additional :global block before closing
    return svelteSource.replace(
      /<\/style>/,
      `\n  :global {\n${indentBlock(cssBody, 4)}\n  }\n</style>`,
    );
  }

  // Append at end of file
  return svelteSource.replace(/\s*$/, '') + block;
}

function main() {
  const original = fs.readFileSync(stylesPath, 'utf8');
  const rules = splitTopLevelRules(original);

  /** @type {Map<string, string[]>} */
  const buckets = new Map();
  for (const o of owners) buckets.set(o.file, []);

  const kept = [];
  const stats = { total: rules.length, moved: 0, kept: 0, byFile: {} };

  for (const rule of rules) {
    const owner = assignOwner(rule.text, owners);
    if (!owner) {
      kept.push(rule.text);
      stats.kept++;
      continue;
    }
    buckets.get(owner.file).push(rule.text.trim());
    stats.moved++;
    stats.byFile[owner.file] = (stats.byFile[owner.file] || 0) + 1;
  }

  console.log(`Rules: ${stats.total} | move ${stats.moved} | keep ${stats.kept}`);
  for (const [file, count] of Object.entries(stats.byFile).sort((a, b) => b[1] - a[1])) {
    console.log(`  ${count.toString().padStart(4)} → ${file}`);
  }

  if (dryRun) {
    console.log('\nDry run — no files written.');
    return;
  }

  // Write remaining global CSS
  const remaining = kept
    .map((t) => t.trim())
    .filter(Boolean)
    .join('\n\n')
    .replace(/\n{3,}/g, '\n\n');

  fs.writeFileSync(
    stylesPath,
    `/* Global tokens, resets, and shared primitives. Component styles live in Svelte <style> blocks. */\n\n${remaining}\n`,
  );

  // Inject into components
  for (const owner of owners) {
    const parts = buckets.get(owner.file);
    if (!parts.length) continue;
    const filePath = path.join(root, owner.file);
    if (!fs.existsSync(filePath)) {
      console.warn(`Missing component: ${owner.file}`);
      continue;
    }
    const src = fs.readFileSync(filePath, 'utf8');
    const cssBody = parts.join('\n\n');
    const next = injectStyleBlock(src, cssBody);
    fs.writeFileSync(filePath, next);
    console.log(`Wrote styles → ${owner.file} (${parts.length} rules)`);
  }

  const after = fs.readFileSync(stylesPath, 'utf8');
  console.log(`\nstyles.css: ${original.split('\n').length} → ${after.split('\n').length} lines`);
}

main();
