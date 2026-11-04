import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import {
  answerForField,
  maskSecrets,
  parseAccountMessage,
  redactDetails
} from '../src/lib/redesign/account-assistant/details.js';
import { accountMode, detectCommand, planAssistantTurn } from '../src/lib/redesign/account-assistant/turns.js';
import { aiNamePrompt, confirmSave, prepareAssistantDraft } from '../src/lib/redesign/account-assistant/client.js';
import {
  buildAssistantDraft,
  draftSaveControl,
  draftToAddForm,
  findDuplicateAccount,
  missingForSave,
  saveDraftToVault
} from '../src/lib/redesign/account-assistant/draft.js';
import { assistantPlanAccess } from '../src/lib/redesign/account-assistant/billing-gate.js';
import { COPY } from '../src/lib/redesign/account-assistant/copy.js';

function only(text) {
  const parsed = parseAccountMessage(text);
  assert.equal(parsed.accounts.length, 1, `one account in: ${text}`);
  const [account] = parsed.accounts;
  return { ...account, platform: account.platform?.name || null };
}

test('reads the markdown list people paste from notes or chat apps', () => {
  const inline =
    '**Account 1:** Create a Discord account and save it to the panel: - **Username:** nightowl77 - **Email:** owl@loginscout.com - **Password:** Hunter#2049';
  const lines =
    '**Account 1:** Create a Discord account and save it to the panel:\n- **Username:** nightowl77\n- **Email:** owl@loginscout.com\n- **Password:** Hunter#2049';
  for (const text of [inline, lines]) {
    const account = only(text);
    assert.equal(account.platform, 'Discord');
    assert.equal(account.username, 'nightowl77');
    assert.equal(account.email, 'owl@loginscout.com');
    assert.equal(account.password, 'Hunter#2049');
    assert.deepEqual(account.guessed, {});
  }
});

test('reads labels written as plain sentences', () => {
  let account = only('save my discord account, username nightowl77, email owl@example.com, password Hunter#2049');
  assert.deepEqual([account.platform, account.username, account.email, account.password], [
    'Discord',
    'nightowl77',
    'owl@example.com',
    'Hunter#2049'
  ]);
  account = only('my roblox login is nightowl77 and the password is Hunter#2049.');
  assert.deepEqual([account.platform, account.username, account.password], ['Roblox', 'nightowl77', 'Hunter#2049']);
  account = only('password for my discord is Hunter#2049');
  assert.deepEqual([account.platform, account.password], ['Discord', 'Hunter#2049']);
  account = only("Here's my fortnite account. email owl@example.com password Hunter#2049");
  assert.deepEqual([account.platform, account.email, account.password], ['Fortnite', 'owl@example.com', 'Hunter#2049']);
  account = only('login: owl@example.com pass: Hunter#2049 (steam)');
  assert.deepEqual([account.platform, account.email, account.password], ['Steam', 'owl@example.com', 'Hunter#2049']);
});

test('keeps values exactly as typed, including spaces, symbols and quotes', () => {
  let account = only('Steam\nUsername: night owl 7\nPassword: correct horse battery\nNotes: main account, has CS2 skins');
  assert.equal(account.username, 'night owl 7');
  assert.equal(account.password, 'correct horse battery');
  assert.equal(account.notes, 'main account, has CS2 skins');
  account = only('Email: owl@example.com Password: "my pass phrase"');
  assert.equal(account.password, 'my pass phrase');
  account = only('Password: abc.');
  assert.equal(account.password, 'abc.', 'a period after "Password:" is part of the password');
  account = only('xbox gamertag: Night Owl 7, password: Hunter#2049, notes: kid brother uses it');
  assert.deepEqual([account.platform, account.username, account.password, account.notes], [
    'Xbox',
    'Night Owl 7',
    'Hunter#2049',
    'kid brother uses it'
  ]);
});

test('reads user:pass pairs and lists of them', () => {
  let account = only('discord nightowl77:Hunter#2049');
  assert.deepEqual([account.platform, account.username, account.password], ['Discord', 'nightowl77', 'Hunter#2049']);
  account = only('owl@example.com:Hunter#2049 for epic games');
  assert.deepEqual([account.platform, account.email, account.password], ['Epic Games', 'owl@example.com', 'Hunter#2049']);
  const list = parseAccountMessage('steam\nnightowl77:Hunter#2049\nowl2:Hunter#2050').accounts;
  assert.equal(list.length, 2);
  assert.deepEqual(list.map((item) => [item.platform?.name, item.username, item.password]), [
    ['Steam', 'nightowl77', 'Hunter#2049'],
    ['Steam', 'owl2', 'Hunter#2050']
  ]);
});

test('reads several accounts in one message', () => {
  const cases = [
    'Account 1\nPlatform: Discord\nUsername: a1user\nPassword: pw1!\n\nAccount 2\nPlatform: Steam\nUsername: b2user\nPassword: pw2!',
    'Discord\nuser: a1user\npass: pw1!\n\nSteam\nuser: b2user\npass: pw2!'
  ];
  for (const text of cases) {
    const list = parseAccountMessage(text).accounts;
    assert.deepEqual(list.map((item) => [item.platform?.name, item.username, item.password]), [
      ['Discord', 'a1user', 'pw1!'],
      ['Steam', 'b2user', 'pw2!']
    ]);
  }
  const shared = parseAccountMessage(
    'Save these discord accounts:\nAccount 1: Username: a1user Password: pw1!\nAccount 2: Username: b2user Password: pw2!'
  ).accounts;
  assert.deepEqual(shared.map((item) => item.platform?.name), ['Discord', 'Discord']);
});

test('extra details go into notes so nothing typed is lost', () => {
  const account = only(
    'Platform: Hytale\nUsername: owlman\nPassword: Hytale#1\n2FA backup codes: 1111 2222 3333\nRecovery email: backup@example.com'
  );
  assert.equal(account.platform, 'Hytale', 'an app LoginScout does not know is kept by name');
  assert.equal(account.email, '');
  assert.match(account.notes, /2FA backup codes: 1111 2222 3333/);
  assert.match(account.notes, /Recovery email: backup@example\.com/);
});

test('finds the platform from a website link or a Riot ID label', () => {
  assert.equal(only('Website: https://discord.com/login\nUsername: nightowl77\nPassword: abc123').platform, 'Discord');
  assert.equal(only('Riot ID: Owl#EUW\nPassword: Valo!2049').platform, 'Riot Games');
});

test('guesses only when it is clear, and says so', () => {
  let account = only('add steam account nightowl77 Hunter#2049');
  assert.deepEqual([account.username, account.password], ['nightowl77', 'Hunter#2049']);
  assert.deepEqual(account.guessed, { username: true, password: true });
  account = only('save discord owl@example.com Hunter#2049');
  assert.deepEqual([account.email, account.password, account.guessed.password], ['owl@example.com', 'Hunter#2049', true]);
  account = only('save my steam account 1234pass');
  assert.equal(account.password, '', 'one bare word could be a name or a password, so ask');
  assert.equal(account.username, '');
  account = only('I need a new Roblox account');
  assert.deepEqual([account.platform, account.username, account.password], ['Roblox', '', '']);
});

test('plain words are not mistaken for logins', () => {
  assert.equal(only('Notes: my password manager is great').password, '');
  assert.equal(parseAccountMessage('save my steam account 1234pass').accounts.length, 1, '"account 1234" is not an account marker');
  assert.equal(only('the user wants a new Roblox account').username, '');
});

test('typed passwords are hidden in the chat and never in text sent out', () => {
  const text = 'save my discord account, username nightowl77, email owl@example.com, password Hunter#2049';
  const redacted = redactDetails(text);
  assert.doesNotMatch(redacted, /Hunter#2049|nightowl77|owl@example\.com/);
  assert.match(redacted, /\[password\]/);
  assert.equal(maskSecrets(text).includes('Hunter#2049'), false);
  assert.match(maskSecrets(text), /nightowl77/, 'only the password is hidden in the chat bubble');
  assert.equal(maskSecrets('Username: bob Password: a'), 'Username: bob Password: ••••••••');
  assert.equal(aiNamePrompt({ platform: { name: 'Roblox' }, redacted: planAssistantTurn('new roblox account password Hunter#2049').redacted }).includes('Hunter'), false);
  assert.equal(aiNamePrompt({ platform: { name: 'Roblox' } }), 'Roblox');
});

test('answers to a question are read as that field', () => {
  assert.equal(answerForField('Hunter#2049', 'password'), 'Hunter#2049');
  assert.equal(answerForField("it's Hunter#2049", 'password'), 'Hunter#2049');
  assert.equal(answerForField('`two words`', 'password'), 'two words');
  assert.equal(answerForField('the password is two words', 'password'), '');
  assert.equal(answerForField('Hytale', 'platform'), 'Hytale');
  assert.equal(answerForField('owl@example.com please', 'email'), 'owl@example.com');
});

test('commands and modes', () => {
  for (const text of ['save', 'Save it', 'yes', 'ok!', 'save them to my vault', 'looks good']) {
    assert.equal(detectCommand(text), 'save', text);
  }
  for (const text of ['cancel', 'never mind', 'start over']) assert.equal(detectCommand(text), 'cancel', text);
  for (const text of ['generate a password', 'new password', 'make me a strong password', 'generate one']) {
    assert.equal(detectCommand(text), 'new-password', text);
  }
  assert.equal(detectCommand('save my discord account username x'), '');
  assert.equal(accountMode({ password: 'x' }, { wantsNew: true }), 'save', 'a typed password means save what I have');
  assert.equal(accountMode({ username: 'x' }, { wantsNew: true }), 'create');
  assert.equal(accountMode({ username: 'x' }, {}), 'save');
  assert.equal(accountMode({}, { wantsSave: true }), 'save');
  assert.equal(accountMode({}, { wantsNew: true }), 'create');
});

test('follow-up messages fill the card on screen', () => {
  const pending = [{ id: 'c1', platform: 'Discord' }];
  let plan = planAssistantTurn('password is Hunter#2049', { pending });
  assert.equal(plan.type, 'fill');
  assert.deepEqual(plan.fields, { password: 'Hunter#2049' });
  assert.equal(plan.display.includes('Hunter#2049'), false);

  plan = planAssistantTurn('Hunter#2049', { pending, expect: { field: 'password', draftId: 'c1' } });
  assert.equal(plan.type, 'fill');
  assert.deepEqual(plan.fields, { password: 'Hunter#2049' });
  assert.equal(plan.display, '•'.repeat(8));

  plan = planAssistantTurn('save it', { pending });
  assert.deepEqual([plan.type, plan.command], ['command', 'save']);

  plan = planAssistantTurn('steam user: x2 pass: y2!', { pending });
  assert.equal(plan.type, 'new', 'another platform starts a new card');

  plan = planAssistantTurn('Hytale', { expect: { field: 'platform' } });
  assert.deepEqual([plan.type, plan.platformName], ['platform', 'Hytale']);
  plan = planAssistantTurn('steam', { expect: { field: 'platform' } });
  assert.deepEqual([plan.type, plan.platform?.name], ['platform', 'Steam']);
});

test('refusals look at the request, not at notes the user saved', () => {
  assert.equal(planAssistantTurn('make a smurf account on roblox').type, 'refuse');
  const plan = planAssistantTurn('Discord\nUsername: owl\nPassword: x1!\nNotes: my alt account from 2019');
  assert.notEqual(plan.type, 'refuse');
});

test('saving a typed login keeps every value and invents nothing', async () => {
  const calls = [];
  const fetcher = async (url, init) => {
    calls.push({ url: String(url), body: String(init?.body || '') });
    return new Response('[]', { status: 200 });
  };
  const account = parseAccountMessage(
    'Discord\nUsername: nightowl77\nEmail: owl@loginscout.com\nPassword: Hunter#2049\nNotes: main'
  ).accounts[0];
  const access = assistantPlanAccess({ billingReady: true, billing: { plan: 'premium', status: 'active' } });
  const { draft } = await prepareAssistantDraft({
    intent: { platform: account.platform, redacted: '' },
    access,
    credentials: { username: 'u', authHash: 'a'.repeat(64) },
    identityEmail: 'someone-else@gmail.com',
    mode: 'save',
    details: account,
    fetcher
  });
  assert.equal(calls.length, 0, 'no name ideas or other requests for a typed login');
  assert.equal(draft.mode, 'save');
  assert.equal(draft.username, 'nightowl77');
  assert.equal(draft.email, 'owl@loginscout.com', 'never swapped for the account email');
  assert.equal(draft.password, 'Hunter#2049');
  assert.equal(draft.notes, 'main');
  assert.deepEqual(draft.suggestions, []);
  assert.equal(draftToAddForm(draft).websiteUrl, 'https://discord.com/', 'a saved login links the site, not signup');

  const noPassword = buildAssistantDraft({ platform: account.platform, username: 'x', mode: 'save' });
  assert.equal(noPassword.password, '', 'a missing password is asked for, not generated');
  assert.equal(noPassword.notes, '');
  assert.equal(missingForSave(noPassword), 'password');
  assert.deepEqual(draftSaveControl({ missing: 'password' }), { disabled: true, label: COPY.addPasswordLabel });
  assert.deepEqual(draftSaveControl({ duplicate: true }), { disabled: false, label: COPY.saveAnywayLabel });
});

test('a new login with a typed username keeps it and only makes the password', async () => {
  const calls = [];
  const fetcher = async (url) => {
    calls.push(String(url));
    return new Response('[]', { status: 200 });
  };
  const access = assistantPlanAccess({ billingReady: true, billing: { plan: 'free' } });
  const { draft } = await prepareAssistantDraft({
    intent: { platform: { name: 'Roblox', usernameId: 'roblox' }, redacted: 'make a roblox account with username [username]' },
    access,
    credentials: { username: 'u', authHash: 'a'.repeat(64) },
    mode: 'create',
    details: { username: 'nightowl77' },
    fetcher
  });
  assert.equal(draft.username, 'nightowl77');
  assert.deepEqual(draft.suggestions, []);
  assert.ok(draft.password.length >= 12);
  assert.equal(calls.length, 0, 'no name ideas when the name is already chosen');
});

test('a failed save shows the real reason, not the account limit', async () => {
  const store = (value) => ({ subscribe(fn) { fn(value); return () => {}; } });
  const vault = {
    form: { set() {} },
    addAccount: async () => false,
    accountCredentialError: store('Password is required.'),
    platformFieldError: store('')
  };
  await assert.rejects(() => saveDraftToVault(vault, { platform: 'Discord', password: 'x' }), /Password is required/);
  const silent = { ...vault, accountCredentialError: store('') };
  await assert.rejects(() => saveDraftToVault(silent, { platform: 'Discord', password: 'x' }), /account limit/);
  let added = 0;
  const guarded = { form: { set() {} }, addAccount: async () => (added += 1), selectedIdStore: store('x') };
  await assert.rejects(() => confirmSave(guarded, { platform: 'Discord', password: '' }), /password/i);
  await assert.rejects(() => confirmSave(guarded, { platform: '', password: 'x' }), /app or game/i);
  assert.equal(added, 0, 'the vault form is never asked to save an incomplete card');
});

test('duplicates in the vault are spotted', () => {
  const accounts = [{ id: 'a1', gameName: 'Discord', username: 'nightowl77', loginEmail: 'owl@loginscout.com' }];
  assert.equal(findDuplicateAccount(accounts, { platform: 'Discord', username: 'NightOwl77' })?.id, 'a1');
  assert.equal(findDuplicateAccount(accounts, { platform: 'Discord', email: 'owl@loginscout.com' })?.id, 'a1');
  assert.equal(findDuplicateAccount(accounts, { platform: 'Discord', username: 'other', email: 'owl@loginscout.com' }), null);
  assert.equal(findDuplicateAccount(accounts, { platform: 'Steam', username: 'nightowl77' }), null);
});

test('the assistant source never sends typed text with secrets', () => {
  const ui = readFileSync(new URL('../src/lib/redesign/account-assistant/AccountAssistant.svelte', import.meta.url), 'utf8');
  assert.match(ui, /resolveAssistantIntent\(plan\.redacted/);
  assert.match(ui, /redacted: plan\.redacted/);
  assert.doesNotMatch(ui, /resolveAssistantIntent\(text/);
  assert.match(ui, /maxlength=\{ASSISTANT_INPUT_MAX\}/);
});

test('a password answer that contains a platform name is still the password', () => {
  const pending = [{ id: 'c1', platform: 'Steam' }];
  const plan = planAssistantTurn('Steam!2049', { pending, expect: { field: 'password', draftId: 'c1' } });
  assert.equal(plan.type, 'fill');
  assert.deepEqual(plan.fields, { password: 'Steam!2049' });
  assert.equal(plan.display.includes('Steam!2049'), false);
});

test('reads a plain list, the way the welcome paste box suggests it', () => {
  for (const text of [
    'Discord · NightOwl7 · night.owl@example.com · Tr0ub4dor&3x!',
    'Discord, NightOwl7, night.owl@example.com, Tr0ub4dor&3x!',
    'Discord / NightOwl7 / night.owl@example.com / Tr0ub4dor&3x!',
    'Discord\nNightOwl7\nnight.owl@example.com\nTr0ub4dor&3x!',
    'Discord, NightOwl7, night.owl@example.com, password Tr0ub4dor&3x!'
  ]) {
    const account = only(text);
    assert.equal(account.platform, 'Discord', text);
    assert.equal(account.username, 'NightOwl7', text);
    assert.equal(account.email, 'night.owl@example.com', text);
    assert.equal(account.password, 'Tr0ub4dor&3x!', `password keeps its trailing "!" in: ${text}`);
  }
  // Password first is fine too: the one with symbols and digits is the password.
  const swapped = only('Discord · Tr0ub4dor&3x! · night.owl@example.com · NightOwl7');
  assert.equal(swapped.username, 'NightOwl7');
  assert.equal(swapped.password, 'Tr0ub4dor&3x!');
  // A sentence still drops its full stop.
  const sentence = only('save my roblox account, it is nightowl77 and Hunter#2049.');
  assert.equal(sentence.password, 'Hunter#2049');
});
