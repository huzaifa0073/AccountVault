import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import test from 'node:test';
import { handleButtonClick } from '../src/lib/redesign/components/button-events.js';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');

test('Button click helper invokes the Svelte 5 onclick callback prop', () => {
  const event = { type: 'click' };
  let called = null;
  const dispatched = [];
  handleButtonClick(event, (e) => {
    called = e;
  }, (name, detail) => dispatched.push([name, detail]));
  assert.equal(called, event);
  assert.deepEqual(dispatched, []);
});

test('Button click helper forwards Svelte 4 on:click when no onclick prop is set', () => {
  const event = { type: 'click' };
  const dispatched = [];
  handleButtonClick(event, undefined, (name, detail) => dispatched.push([name, detail]));
  assert.deepEqual(dispatched, [['click', event]]);
});

test('shared Button still uses one DOM event syntax and the dual-API helper', () => {
  const source = readFileSync(join(root, 'src/lib/redesign/components/Button.svelte'), 'utf8');
  assert.match(source, /handleButtonClick/);
  assert.match(source, /on:click=\{handleClick\}/);
  assert.doesNotMatch(
    source,
    /<button[^>]*\{onclick\}/,
    'Inner <button> must not bind {onclick} alone — that drops every parent on:click (Add Account).'
  );
  assert.doesNotMatch(
    source,
    /<button[^>]*on:click=\{handleClick\}[^>]*\{onclick\}/,
    'Do not mix on:click and {onclick} on the same DOM node.'
  );
});

test('Add Account still uses the shared Button on:click contract', () => {
  const source = readFileSync(join(root, 'src/lib/redesign/screens/LibraryScreen.svelte'), 'utf8');
  assert.match(source, /<Button on:click=\{openAdd\}/);
  // openAdd may take optional prefill values (a free-tool handoff); the click passes an event, which it ignores.
  assert.match(source, /function openAdd\((prefill = null)?\)/);
  assert.match(source, /!\(prefill instanceof Event\)/);
  assert.match(source, /formOpen = true/);
});
