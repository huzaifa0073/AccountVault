import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import test from 'node:test';
import { mount, unmount } from '../node_modules/svelte/src/index-client.js';
import { COPY } from '../src/lib/redesign/account-assistant/copy.js';
import { installDom, loadSvelte, testVault } from './helpers/svelte-mount.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');

function source(rel) {
  return readFileSync(join(root, rel), 'utf8');
}

test('AccountAssistant uses the LibraryScreen vault store pattern', () => {
  const assistant = source('src/lib/redesign/account-assistant/AccountAssistant.svelte');
  const library = source('src/lib/redesign/screens/LibraryScreen.svelte');
  assert.match(library, /const \{ state(?:, [^}]+)? \} = vault;/);
  assert.match(library, /\$: snap = \$state/);
  assert.match(assistant, /const \{ state \} = vault;/);
  assert.match(assistant, /\$: snap = \$state/);
  assert.doesNotMatch(assistant, /\$vault\.state/);
  assert.doesNotMatch(assistant, /\$vault\b/);
});

test('LibraryScreen with assistant and the open chat both mount without store_invalid_shape', async () => {
  installDom();
  const { default: Harness } = await loadSvelte('tests/helpers/LibraryAssistantHarness.svelte');
  const { vault } = testVault();

  const libraryHost = document.createElement('div');
  document.body.appendChild(libraryHost);
  let library;
  try {
    library = mount(Harness, { target: libraryHost, props: { vault, chatOpen: false } });
  } catch (error) {
    assert.fail(`LibraryScreen mount failed: ${error?.stack || error?.message || error}`);
  }
  assert.match(libraryHost.textContent, /Account Assistant|Saved accounts|Add account/i);
  assert.equal(libraryHost.querySelector('[role="dialog"]'), null);

  const openHost = document.createElement('div');
  document.body.appendChild(openHost);
  let chat;
  try {
    chat = mount(Harness, { target: openHost, props: { vault, chatOpen: true } });
  } catch (error) {
    assert.fail(`Open Account Assistant mount failed: ${error?.stack || error?.message || error}`);
  }

  const dialog = openHost.querySelector('[role="dialog"]');
  assert.ok(dialog, 'open chat should render a dialog');
  assert.match(openHost.textContent, new RegExp(COPY.title));
  assert.match(openHost.textContent, /Roblox|platform|login/i);

  const assistantButton = [...libraryHost.querySelectorAll('button')].find((button) =>
    /Account Assistant/i.test(button.textContent || button.getAttribute('aria-label') || '')
  );
  assert.ok(assistantButton, 'library should expose the Account Assistant control');
  assistantButton.click();

  unmount(chat);
  unmount(library);
  openHost.remove();
  libraryHost.remove();
});
