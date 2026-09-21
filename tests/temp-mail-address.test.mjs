import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import {
  extractEmailContent,
  extractVerificationCode,
  formatInitialsLocalPart,
  initialsFromName,
  maxInitialsSequenceFromRows,
  nextUnusedInitialsNumber,
  parseInitialsSequence,
  sanitizeEmailHtml,
  splitTempAddress,
  tempMailDomain,
  tempMailPrefixFromIdentity,
  uniqueConstraintFailed
} from '../functions/_shared/temp-mail.js';

test('temp-mail initials come from the signed-in name', () => {
  assert.equal(initialsFromName('Huzaifa Mansoor'), 'hm');
  assert.equal(initialsFromName('John Smith'), 'js');
  assert.equal(tempMailPrefixFromIdentity({ name: 'Huzaifa Mansoor' }), 'hm');
  assert.equal(tempMailPrefixFromIdentity({ name: 'John Smith' }), 'js');
  assert.equal(formatInitialsLocalPart('hm', 1), 'hm-1');
  assert.equal(formatInitialsLocalPart('hm', 2), 'hm-2');
  assert.equal(formatInitialsLocalPart('js', 1), 'js-1');
});

test('missing initials fall back to a clean user prefix', () => {
  assert.equal(tempMailPrefixFromIdentity({}), 'user');
  assert.equal(tempMailPrefixFromIdentity({ name: '7' }), 'user');
  assert.equal(formatInitialsLocalPart('user', 1), 'user-1');
});

test('each user gets the next free number for their prefix without duplicates', () => {
  assert.equal(nextUnusedInitialsNumber({ prefix: 'hm' }), 1);
  assert.equal(nextUnusedInitialsNumber({ prefix: 'hm', maxExisting: 1 }), 2);
  assert.equal(
    nextUnusedInitialsNumber({
      prefix: 'js',
      maxExisting: 0,
      takenLocals: ['js-1@privatesolution.org']
    }),
    2
  );
  assert.equal(
    formatInitialsLocalPart(
      'hm',
      nextUnusedInitialsNumber({ prefix: 'hm', maxExisting: 1, takenLocals: ['hm-2'] })
    ),
    'hm-3'
  );
});

test('legacy and previous ls-001 addresses are not treated as this user sequence', () => {
  assert.equal(parseInitialsSequence('loginscout315kzxj', 'hm'), 0);
  assert.equal(parseInitialsSequence('ls-001', 'hm'), 0);
  assert.equal(parseInitialsSequence('hm-2@privatesolution.org', 'hm'), 2);
  assert.equal(
    maxInitialsSequenceFromRows(
      [
        { address: 'loginscout315kzxj@privatesolution.org', local_part: 'loginscout315kzxj' },
        { address: 'ls-001@privatesolution.org', local_part: 'ls-001' },
        { address: 'hm-1@privatesolution.org', local_part: 'hm-1' }
      ],
      'hm'
    ),
    1
  );
});

test('duplicate inserts are detected as unique constraint failures', () => {
  assert.equal(uniqueConstraintFailed(new Error('UNIQUE constraint failed: temp_mailboxes.address')), true);
  assert.equal(uniqueConstraintFailed(new Error('inbox not found')), false);
});

test('address split still works for initials, ls, and legacy locals', () => {
  assert.deepEqual(splitTempAddress('hm-1@privatesolution.org'), {
    local: 'hm-1',
    domain: '@privatesolution.org'
  });
  assert.equal(splitTempAddress('ls-001@privatesolution.org').local, 'ls-001');
  assert.equal(splitTempAddress('loginscout315kzxj@privatesolution.org').local, 'loginscout315kzxj');
});

test('create path allocates from user identity and keeps the compact temp-mail UI', () => {
  const api = readFileSync(new URL('../functions/api/mail/temp.js', import.meta.url), 'utf8');
  const generate = readFileSync(new URL('../functions/_shared/temp-mail.js', import.meta.url), 'utf8');
  const ui = readFileSync(new URL('../src/lib/redesign/screens/TempMailScreen.svelte', import.meta.url), 'utf8');
  assert.match(api, /allocateTempAddress\(env, \{/);
  assert.match(api, /displayName/);
  assert.match(api, /getEntitlement/);
  assert.match(api, /premium_required/);
  assert.match(generate, /tempMailPrefixFromIdentity/);
  assert.doesNotMatch(generate, /TEMP_MAIL_LOCAL_PREFIX = 'ls'/);
  assert.match(ui, /displayName: userName/);
  assert.match(ui, /CopyButton value=\{box\.address\}/);
  assert.match(ui, /tm-address-local/);
  assert.match(ui, /messageCountLabel/);
  assert.match(ui, /mark-all-read/);
  assert.match(ui, /Load images|temp-mail-remote|TempMailHtmlBody/);
});

test('verification codes stay strings, including leading zeros', () => {
  assert.equal(extractVerificationCode('Your code', 'verification code is 081631'), '081631');
  assert.equal(typeof extractVerificationCode('code', 'code: 081631'), 'string');
});

test('email html keeps inline images and hides remote images', () => {
  const html = sanitizeEmailHtml(
    '<script>alert(1)</script><img src="data:image/png;base64,aaaa" alt="logo"><img src="https://cdn.example/a.png" alt="remote"><img src="javascript:alert(1)">'
  );
  assert.doesNotMatch(html, /script|javascript:/i);
  assert.match(html, /data:image\/png;base64,aaaa/);
  assert.match(html, /data-hidden-image="1"/);
  assert.match(html, /data-remote-src="https:\/\/cdn.example\/a.png"/);
});

test('cid images are inlined and new addresses stay on the configured domain', () => {
  const raw = [
    'Content-Type: multipart/related; boundary=BOUND',
    '',
    '--BOUND',
    'Content-Type: text/html; charset=utf-8',
    '',
    '<img src="cid:logo@mail">',
    '--BOUND',
    'Content-Type: image/png',
    'Content-Transfer-Encoding: base64',
    'Content-ID: <logo@mail>',
    '',
    'aaaa',
    '--BOUND--'
  ].join('\n');
  const extracted = extractEmailContent(raw);
  assert.match(extracted.html, /data:image\/png;base64,aaaa/);
  assert.equal(tempMailDomain({}), 'privatesolution.org');
  assert.equal(tempMailDomain({ TEMP_MAIL_DOMAIN: 'loginscout.com' }), 'loginscout.com');
});
