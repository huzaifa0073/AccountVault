import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import {
  formatLsLocalPart,
  isSequentialTempLocalPart,
  maxLsSequenceFromRows,
  nextUnusedLsNumber,
  parseLsSequenceNumber,
  splitTempAddress,
  uniqueConstraintFailed
} from '../functions/_shared/temp-mail.js';

test('new temp-mail addresses are ls-001 then sequential unused numbers', () => {
  assert.equal(formatLsLocalPart(1), 'ls-001');
  assert.equal(formatLsLocalPart(2), 'ls-002');
  assert.equal(formatLsLocalPart(12), 'ls-012');
  assert.equal(formatLsLocalPart(1000), 'ls-1000');
  assert.equal(nextUnusedLsNumber({}), 1);
  assert.equal(nextUnusedLsNumber({ maxExisting: 2 }), 3);
  assert.equal(
    formatLsLocalPart(nextUnusedLsNumber({ maxExisting: 2 })),
    'ls-003'
  );
});

test('legacy random local-parts are not treated as sequential ls numbers', () => {
  assert.equal(parseLsSequenceNumber('loginscout315kzxj'), 0);
  assert.equal(parseLsSequenceNumber('loginscout315kzxj@privatesolution.org'), 0);
  assert.equal(isSequentialTempLocalPart('hatchenbergab12cd'), false);
  assert.equal(isSequentialTempLocalPart('ls-001'), true);
  assert.equal(
    maxLsSequenceFromRows([
      { address: 'loginscout315kzxj@privatesolution.org', local_part: 'loginscout315kzxj' },
      { address: 'ls-002@privatesolution.org', local_part: 'ls-002' }
    ]),
    2
  );
});

test('sequence never reuses a taken ls address and skips holes only forward', () => {
  assert.equal(
    nextUnusedLsNumber({
      maxExisting: 3,
      sequenceNext: 2,
      takenLocals: ['ls-001', 'ls-003']
    }),
    4
  );
  assert.equal(
    nextUnusedLsNumber({
      maxExisting: 0,
      sequenceNext: 1,
      takenLocals: ['ls-001@privatesolution.org']
    }),
    2
  );
});

test('duplicate inserts are detected as unique constraint failures', () => {
  assert.equal(uniqueConstraintFailed(new Error('UNIQUE constraint failed: temp_mailboxes.address')), true);
  assert.equal(uniqueConstraintFailed(new Error('D1_ERROR: UNIQUE constraint failed')), true);
  assert.equal(uniqueConstraintFailed(new Error('inbox not found')), false);
});

test('address split keeps the domain visible without losing the local part', () => {
  assert.deepEqual(splitTempAddress('ls-001@privatesolution.org'), {
    local: 'ls-001',
    domain: '@privatesolution.org'
  });
  assert.equal(splitTempAddress('loginscout315kzxj@privatesolution.org').local, 'loginscout315kzxj');
});

test('temp mail create uses sequential allocation and the list shows copy plus counts', () => {
  const api = readFileSync(new URL('../functions/api/mail/temp.js', import.meta.url), 'utf8');
  const ui = readFileSync(new URL('../src/lib/redesign/screens/TempMailScreen.svelte', import.meta.url), 'utf8');
  assert.match(api, /allocateTempAddress/);
  assert.match(api, /AS message_count/);
  assert.doesNotMatch(api, /buildTempAddress/);
  assert.match(ui, /CopyButton value=\{box\.address\}/);
  assert.match(ui, /messageCountLabel/);
  assert.match(ui, /tm-address-local/);
  assert.match(ui, /lg:grid-cols-\[minmax\(220px,252px\)_minmax\(0,1fr\)\]/);
});
