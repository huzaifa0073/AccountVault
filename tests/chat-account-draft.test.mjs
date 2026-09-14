import test from 'node:test';
import assert from 'node:assert/strict';
import {
  duplicateAccount,
  isAccountCreationIntent,
  missingAccountDraftPrompt,
  missingAccountDraftField,
  parseAccountDraft,
  publicAccountDraft
} from '../src/lib/redesign/chat/account-draft.js';
import { saveChatSession } from '../src/lib/redesign/chat/session.js';

test('detects and parses a natural-language account request', () => {
  const input = 'Please add a Steam account. Email: scout@example.com, password: "S3cret value!", username: night-owl, tags: main, games, notes: personal library';
  assert.equal(isAccountCreationIntent(input), true);
  const draft = parseAccountDraft(input);
  assert.equal(draft.platform, 'Steam');
  assert.equal(draft.email, 'scout@example.com');
  assert.equal(draft.password, 'S3cret value!');
  assert.equal(draft.username, 'night-owl');
  assert.deepEqual(draft.tags, ['main', 'games']);
  assert.equal(draft.notes, 'personal library');
  assert.equal(missingAccountDraftField(draft), '');
});

test('does not mistake an article for the account platform', () => {
  const draft = parseAccountDraft('Please add an Steam account. Email: scout@example.com, password: "S3cret value!"');
  assert.equal(draft.platform, 'Steam');
});

test('starts an account draft from conversational Steam wording', () => {
  assert.equal(isAccountCreationIntent('can you add my Steam account?'), true);
  assert.equal(parseAccountDraft('can you add my Steam account?').platform, 'Steam');
  assert.match(missingAccountDraftPrompt('email'), /Got it\. What email address/i);
  assert.match(missingAccountDraftPrompt('password'), /what password should I save/i);
});

test('prefers a known platform in natural sentence wording', () => {
  const draft = parseAccountDraft('Please add an account for Steam. Email: scout@example.com, password: "S3cret value!"');
  assert.equal(draft.platform, 'Steam');
});

test('asks for required fields one at a time and accepts direct replies', () => {
  let draft = parseAccountDraft('Add a Discord account');
  assert.equal(draft.platform, 'Discord');
  assert.equal(missingAccountDraftField(draft), 'email');
  draft = parseAccountDraft('person@example.com', { expectedField: 'email', base: draft });
  assert.equal(missingAccountDraftField(draft), 'password');
  draft = parseAccountDraft('correct horse battery staple', { expectedField: 'password', base: draft });
  assert.equal(draft.password, 'correct horse battery staple');
  assert.equal(missingAccountDraftField(draft), '');
});

test('canonicalizes known services and infers a useful category', () => {
  const draft = parseAccountDraft('Save an OpenAI login, email: user@example.com, password: test-secret');
  assert.equal(draft.platform, 'OpenAI');
  assert.equal(draft.category, 'Gaming');
});

test('public confirmation data never contains the plaintext password', () => {
  const summary = publicAccountDraft(parseAccountDraft('Add Google account, email: user@example.com, password: super-secret'));
  assert.equal(summary.platform, 'Google');
  assert.equal(summary.hasPassword, true);
  assert.equal('password' in summary, false);
  assert.equal(JSON.stringify(summary).includes('super-secret'), false);
});

test('duplicate detection matches platform plus email or username', () => {
  const accounts = [{ gameName: 'Steam', loginEmail: 'USER@example.com', username: 'owl' }];
  assert.ok(duplicateAccount(accounts, { platform: 'steam', email: 'user@example.com' }));
  assert.ok(duplicateAccount(accounts, { platform: 'Steam', username: 'OWL' }));
  assert.equal(duplicateAccount(accounts, { platform: 'Discord', email: 'user@example.com' }), null);
});

test('chat persistence drops account confirmation cards', () => {
  let stored = '';
  globalThis.sessionStorage = {
    setItem(_key, value) { stored = value; }
  };
  saveChatSession({
    messages: [
      { id: 'safe', role: 'user', kind: 'text', text: 'Account details provided.' },
      { id: 'draft', role: 'assistant', kind: 'account-draft', draft: { email: 'user@example.com' } }
    ],
    nodeId: 'welcome',
    context: { zone: 'dashboard' },
    introduced: true,
    open: true
  });
  assert.equal(stored.includes('account-draft'), false);
  assert.equal(stored.includes('user@example.com'), false);
  assert.equal(stored.includes('Account details provided.'), true);
  delete globalThis.sessionStorage;
});
