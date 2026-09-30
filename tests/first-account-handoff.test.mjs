import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import {
  HANDOFF_KEY,
  HANDOFF_MAX_AGE_MS,
  handoffFormFields,
  saveHandoff,
  takeHandoff
} from '../src/lib/redesign/first-account-handoff.js';

function memoryStorage() {
  const map = new Map();
  return {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(k, String(v)),
    removeItem: (k) => map.delete(k),
    raw: map
  };
}

test('a draft saved by a free tool is read once by the vault', () => {
  const storage = memoryStorage();
  assert.equal(saveHandoff({ password: 'correct-horse', source: 'password-generator' }, storage, 1000), true);
  assert.deepEqual(takeHandoff(storage, 2000), { password: 'correct-horse', source: 'password-generator' });
  assert.equal(takeHandoff(storage, 3000), null, 'second read finds nothing');
  assert.equal(storage.raw.has(HANDOFF_KEY), false);
});

test('stale drafts are dropped', () => {
  const storage = memoryStorage();
  saveHandoff({ username: 'NovaRaccoon' }, storage, 0);
  assert.equal(takeHandoff(storage, HANDOFF_MAX_AGE_MS + 1), null);
  assert.equal(storage.raw.has(HANDOFF_KEY), false, 'a stale draft is still removed');
});

test('drafts from the future (clock skew beyond a minute) are dropped', () => {
  const storage = memoryStorage();
  saveHandoff({ username: 'NovaRaccoon' }, storage, 10 * 60_000);
  assert.equal(takeHandoff(storage, 0), null);
});

test('only known fields are kept, trimmed and length-capped', () => {
  const storage = memoryStorage();
  saveHandoff({ username: '  Scout  ', platform: 'Roblox', evil: '<script>', notes: 'x'.repeat(5000) }, storage, 0);
  const draft = takeHandoff(storage, 1);
  assert.deepEqual(Object.keys(draft).sort(), ['notes', 'platform', 'username']);
  assert.equal(draft.username, 'Scout');
  assert.equal(draft.notes.length, 600);
});

test('a draft with nothing but a source tag is not saved', () => {
  const storage = memoryStorage();
  assert.equal(saveHandoff({ source: 'username-generator', username: '   ' }, storage, 0), false);
  assert.equal(takeHandoff(storage, 1), null);
});

test('garbage in storage is ignored and cleared', () => {
  const storage = memoryStorage();
  storage.setItem(HANDOFF_KEY, '{not json');
  assert.equal(takeHandoff(storage, 0), null);
  assert.equal(storage.raw.has(HANDOFF_KEY), false);
});

test('no storage available means no handoff and no crash', () => {
  assert.equal(saveHandoff({ password: 'x' }, null), false);
  assert.equal(takeHandoff(null), null);
});

test('form fields drop the internal source tag', () => {
  assert.deepEqual(handoffFormFields({ username: 'Scout', source: 'username-generator' }), { username: 'Scout' });
  assert.equal(handoffFormFields(null), null);
});

test('the free tools hand their result to signup', () => {
  const read = (p) => readFileSync(new URL(`../src/lib/redesign/${p}`, import.meta.url), 'utf8');
  assert.match(read('components/tools/PasswordGeneratorTool.svelte'), /href="\/signup" on:click=\{saveToVault\}/);
  assert.match(read('components/tools/TotpTool.svelte'), /href="\/signup" on:click=\{saveKeyToVault\}/);
  assert.match(read('components/tools/UsernameGeneratorTool.svelte'), /on:click=\{\(\) => saveName\(name\)\}/);
  assert.match(read('components/FreeTempMailTool.svelte'), /on:click=\{saveAccountToVault\}/);
  assert.match(read('components/resource/AccountBuilderDemo.svelte'), /on:click=\{saveDemo\}/);
  const library = read('screens/LibraryScreen.svelte');
  assert.match(library, /takeHandoff\(\)/);
  assert.match(library, /prefill=\{formPrefill\}/);
});

test('free temp mail copy no longer promises unlimited or never-expiring inboxes', () => {
  const tool = readFileSync(new URL('../src/lib/redesign/components/FreeTempMailTool.svelte', import.meta.url), 'utf8');
  const page = readFileSync(new URL('../src/routes/free-temp-mail/+page.svelte', import.meta.url), 'utf8');
  for (const source of [tool, page]) {
    assert.doesNotMatch(source, /unlimited/i);
    assert.doesNotMatch(source, /never expire/i);
    assert.doesNotMatch(source, /removes every limit/i);
  }
});
