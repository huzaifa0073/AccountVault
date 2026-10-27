import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

const source = readFileSync(
  new URL('../src/lib/redesign/screens/BurnerNumberScreen.svelte', import.meta.url),
  'utf8'
);

test('buy button never says "Quota used" before the allowance has loaded', () => {
  const label = source.match(/\$: buyLabel =([\s\S]*?);\r?\n/)?.[1] || '';
  assert.ok(label, 'buyLabel reactive statement exists');
  const quotaUsedAt = label.indexOf("'Quota used'");
  const nullCheckAt = label.indexOf('quota == null');
  assert.ok(nullCheckAt >= 0 && nullCheckAt < quotaUsedAt, 'quota == null is handled before Quota used');
  assert.match(label, /'Loading…'/);
  assert.match(label, /'Unavailable'/);
});

test('a failed first load is surfaced instead of "Loading your allowance…" forever', () => {
  assert.match(source, /let loadFailed = false;/);
  assert.match(source, /loadFailed = true;\s*\n\s*purchaseError = err\.message/);
  assert.match(source, /Couldn’t load your allowance\. Tap Refresh to try again\./);
});

test('Refresh retries the whole first load when it never finished', () => {
  const refresh = source.match(/async function refreshQuota\(\) \{([\s\S]*?)\n  \}/)?.[1] || '';
  assert.match(refresh, /if \(!bootstrapped && \(loadFailed \|\| quota == null\)\)/);
  assert.match(refresh, /await startSession\(\);/);
});

test('burner API calls time out and treat a non-JSON 200 as a failure', () => {
  assert.match(source, /BURNER_REQUEST_TIMEOUT_MS/);
  assert.match(source, /controller\.abort\(\)/);
  assert.match(source, /if \(response\.ok\) throw new Error\(fallback\);/);
});

test('empty country list explains itself', () => {
  assert.match(source, /Countries didn’t load/);
  assert.match(source, /Loading countries…/);
});
