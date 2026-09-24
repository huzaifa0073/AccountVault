import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { MAX_ACCOUNT_TAGS, parseAccountTags, serializeAccountTags, validateAccountTag } from '../src/app/tags.js';
import { resolveLinkedAccount } from '../src/lib/redesign/linked-account.js';

test('multi-word tags survive vault serialization, including a single tag', () => {
  assert.deepEqual(parseAccountTags(serializeAccountTags(['my game account'])), ['my game account']);
  assert.deepEqual(parseAccountTags(serializeAccountTags(['work mail', 'main account'])), ['work mail', 'main account']);
  assert.deepEqual(parseAccountTags('main alt'), ['main', 'alt']);
});

test('tag input commits only on Enter, allowing spaces while typing', async () => {
  const source = await readFile(new URL('../src/lib/redesign/components/TagInput.svelte', import.meta.url), 'utf8');
  assert.match(source, /e\.key === 'Enter'/);
  assert.doesNotMatch(source, /e\.key === ' '/);
  assert.doesNotMatch(source, /on:blur=\{add\}/);
  assert.match(source, /role="alert"/);
  assert.match(source, /disabled=\{atLimit\}/);
});

test('six tags persist; a seventh gets actionable feedback instead of disappearing', () => {
  assert.equal(MAX_ACCOUNT_TAGS, 6);
  const tags = ['one', 'two', 'three', 'four', 'five', 'six'];
  assert.deepEqual(parseAccountTags(serializeAccountTags(tags)), tags);
  assert.deepEqual(validateAccountTag('seven', tags), {
    tag: '',
    error: 'You can add up to 6 tags. Remove one first.'
  });
  assert.deepEqual(validateAccountTag('account vault', tags.slice(0, 5)), {
    tag: 'account vault',
    error: ''
  });
});

test('duplicate, overlong, and unsupported tags explain what to correct', () => {
  assert.match(validateAccountTag('MAIN', ['main']).error, /already added/);
  assert.match(validateAccountTag('this tag is much too long', []).error, /16 characters/);
  assert.match(validateAccountTag('hello!', []).error, /letters, numbers/);
});

test('saved links resolve by account ID, even after account details change', () => {
  const accounts = [{ id: 'one', platform: 'Steam', email: 'new@example.com', username: 'new-handle' }];
  assert.equal(resolveLinkedAccount({ accountId: 'one', value: 'old@example.com' }, accounts)?.id, 'one');
  assert.equal(resolveLinkedAccount({ accountId: 'missing', value: 'new@example.com' }, accounts), null);
  assert.equal(resolveLinkedAccount({ accountId: 'one' }, accounts, 'one'), null);
});

test('legacy manual links open only one exact platform and identity match', () => {
  const accounts = [
    { id: 'steam', platform: 'Steam', email: 'player@example.com', username: 'player' },
    { id: 'other', platform: 'Discord', email: 'player@example.com', username: 'player' }
  ];
  assert.equal(resolveLinkedAccount({ type: 'Steam', value: 'PLAYER@EXAMPLE.COM' }, accounts)?.id, 'steam');
  assert.equal(resolveLinkedAccount({ type: 'Other', value: 'player@example.com' }, accounts), null);
  assert.equal(resolveLinkedAccount({ type: 'Steam', value: 'player@example.com' }, [...accounts, { id: 'duplicate', platform: 'Steam', email: 'player@example.com' }]), null);
});
