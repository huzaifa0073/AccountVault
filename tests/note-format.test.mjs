import assert from 'node:assert/strict';
import test from 'node:test';
import { findEmails, formatNote, isSingleEmail, splitEmails } from '../src/lib/redesign/note-format.js';

/** Rebuild the visible text of a part list. */
const textOf = (parts) => parts.map((part) => part.email ?? part.text).join('');

test('one-line note with dashes splits into labelled rows', () => {
  const note =
    'EMAIL gets sent to fwd.person@example.com 2nd main account, Take the L emote, banned for 20 days - Outlook/Microsoft: player.one@example.net ; alphaomega67 - backup email: backup.me@example.org -';
  const blocks = formatNote(note);
  assert.equal(blocks.length, 3);
  assert.equal(blocks[0].type, 'text');
  assert.deepEqual(blocks[0].parts[1], { email: 'fwd.person@example.com' });
  assert.deepEqual(
    blocks.slice(1).map((b) => [b.type, b.label, textOf(b.parts)]),
    [
      ['field', 'Outlook/Microsoft', 'player.one@example.net ; alphaomega67'],
      ['field', 'backup email', 'backup.me@example.org']
    ]
  );
  assert.equal(isSingleEmail(blocks[2].parts), true);
  assert.equal(isSingleEmail(blocks[1].parts), false);
});

test('line breaks are kept and blank lines separate paragraphs', () => {
  const blocks = formatNote('Status: banned\r\nRecovery: ask support\n\nline one\nline two\n\n\nlast');
  assert.deepEqual(
    blocks.map((b) => [b.type, b.label ?? null, textOf(b.parts)]),
    [
      ['field', 'Status', 'banned'],
      ['field', 'Recovery', 'ask support'],
      ['text', null, 'line one\nline two'],
      ['text', null, 'last']
    ]
  );
});

test('URLs, times, and long sentences are not mistaken for labels', () => {
  for (const note of [
    'see https://example.com/path for details',
    'meet at 10:30 tonight',
    'I was banned because of this: teaming',
    'Reminder:'
  ]) {
    const blocks = formatNote(note);
    assert.equal(blocks.length, 1, note);
    assert.equal(blocks[0].type, 'text', note);
    assert.equal(textOf(blocks[0].parts), note, note);
  }
});

test('separators without a following label stay inside the text', () => {
  const blocks = formatNote('main - alt - smurf ; retired');
  assert.equal(blocks.length, 1);
  assert.equal(textOf(blocks[0].parts), 'main - alt - smurf ; retired');
});

test('emails are detected anywhere and preserved exactly', () => {
  const text = 'Mail First.Last+tag@Sub.Example.co.uk, then x_y@a-b.io.';
  assert.deepEqual(findEmails(text), ['First.Last+tag@Sub.Example.co.uk', 'x_y@a-b.io']);
  const parts = splitEmails(text);
  assert.equal(textOf(parts), text);
  assert.equal(parts.filter((p) => 'email' in p).length, 2);
});

test('empty and whitespace notes produce no blocks', () => {
  assert.deepEqual(formatNote(''), []);
  assert.deepEqual(formatNote('   \n\n  '), []);
  assert.deepEqual(formatNote(undefined), []);
});
