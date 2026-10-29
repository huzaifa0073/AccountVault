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

// Chat tests never reach the network (AI name ideas, intent hints).
globalThis.fetch = async () => new Response('[]', { status: 200, headers: { 'content-type': 'application/json' } });

async function settle(ms = 30) {
  for (let i = 0; i < 4; i += 1) await new Promise((resolve) => setTimeout(resolve, ms));
}

async function send(host, text) {
  const box = host.querySelector('#account-assistant-input');
  assert.ok(box, 'composer textarea');
  box.value = text;
  box.dispatchEvent(new window.Event('input', { bubbles: true }));
  await settle(5);
  host.querySelector('form.aa-composer').dispatchEvent(new window.Event('submit', { bubbles: true, cancelable: true }));
  await settle();
}

function buttonByText(host, pattern) {
  return [...host.querySelectorAll('button')].find((button) => pattern.test(button.textContent || ''));
}

test('a pasted login is saved exactly as typed, with the password hidden in the chat', async () => {
  installDom();
  const { default: Harness } = await loadSvelte('tests/helpers/LibraryAssistantHarness.svelte');
  const saves = [];
  const { vault, form } = testVault({
    vault: {
      addAccount: async () => {
        let value;
        form.subscribe((next) => (value = next))();
        saves.push(value);
        return true;
      }
    }
  });
  const host = document.createElement('div');
  document.body.appendChild(host);
  const app = mount(Harness, { target: host, props: { vault, chatOpen: true } });
  await settle();

  await send(
    host,
    '**Account 1:** Create a Discord account and save it to the panel:\n- **Username:** nightowl77\n- **Email:** owl@loginscout.com\n- **Password:** Hunter#2049'
  );
  const dialog = host.querySelector('[role="dialog"]');
  assert.equal(dialog.textContent.includes('Hunter#2049'), false, 'the password never shows as text in the chat');
  const card = host.querySelector('.aa-card');
  assert.ok(card, 'a card is shown');
  const values = [...card.querySelectorAll('input')].map((input) => input.value);
  assert.ok(values.includes('nightowl77'));
  assert.ok(values.includes('owl@loginscout.com'));
  assert.ok(values.includes('Hunter#2049'));
  assert.equal(card.querySelector('input[type="password"]').value, 'Hunter#2049');

  buttonByText(card, /Save to vault/).click();
  await settle();
  assert.equal(saves.length, 1);
  assert.equal(saves[0].gameChoice, 'Discord');
  assert.equal(saves[0].username, 'nightowl77');
  assert.equal(saves[0].loginEmail, 'owl@loginscout.com');
  assert.equal(saves[0].password, 'Hunter#2049');
  assert.match(dialog.textContent, /Saved\. Your Discord login \(nightowl77\) is in your vault\./);
  assert.ok(host.querySelector('.aa-saved'), 'the card turns into a saved card');

  unmount(app);
  host.remove();
});

test('the assistant asks for a missing password, then saves on "save"', async () => {
  installDom();
  const { default: Harness } = await loadSvelte('tests/helpers/LibraryAssistantHarness.svelte');
  const saves = [];
  const { vault, form } = testVault({
    vault: {
      addAccount: async () => {
        let value;
        form.subscribe((next) => (value = next))();
        saves.push(value);
        return true;
      }
    }
  });
  const host = document.createElement('div');
  document.body.appendChild(host);
  const app = mount(Harness, { target: host, props: { vault, chatOpen: true } });
  await settle();

  await send(host, 'add my steam account, username owl_steam');
  const dialog = host.querySelector('[role="dialog"]');
  assert.match(dialog.textContent, /What is the password for this Steam account\?/);
  assert.equal(buttonByText(host, /Add a password to save/)?.disabled, true);

  await send(host, 'Steam!2049');
  assert.equal(dialog.textContent.includes('Steam!2049'), false);
  assert.match(dialog.textContent, /Updated the password\./);
  assert.equal(host.querySelector('.aa-card input[type="password"]').value, 'Steam!2049');

  await send(host, 'save');
  assert.equal(saves.length, 1);
  assert.equal(saves[0].gameChoice, 'Steam');
  assert.equal(saves[0].username, 'owl_steam');
  assert.equal(saves[0].password, 'Steam!2049');
  assert.equal(saves[0].loginEmail, '');

  unmount(app);
  host.remove();
});

test('several pasted accounts get one card each and Save all', async () => {
  installDom();
  const { default: Harness } = await loadSvelte('tests/helpers/LibraryAssistantHarness.svelte');
  const saves = [];
  const { vault, form } = testVault({
    vault: {
      addAccount: async () => {
        let value;
        form.subscribe((next) => (value = next))();
        saves.push(value);
        return true;
      }
    }
  });
  const host = document.createElement('div');
  document.body.appendChild(host);
  const app = mount(Harness, { target: host, props: { vault, chatOpen: true } });
  await settle();

  await send(host, 'Discord\nuser: a1user\npass: pw1!\n\nSteam\nuser: b2user\npass: pw2!');
  assert.equal(host.querySelectorAll('.aa-card').length, 2);
  buttonByText(host, /Save all 2/).click();
  await settle();
  assert.deepEqual(saves.map((save) => [save.gameChoice, save.username, save.password]), [
    ['Discord', 'a1user', 'pw1!'],
    ['Steam', 'b2user', 'pw2!']
  ]);
  assert.match(host.querySelector('[role="dialog"]').textContent, /Saved 2 logins to your vault\./);

  unmount(app);
  host.remove();
});
