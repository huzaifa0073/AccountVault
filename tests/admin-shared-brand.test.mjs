import assert from 'node:assert/strict';
import test from 'node:test';
import { brandForPlatform } from '../src/lib/redesign/admin-shared-brand.js';

test('admin shared account brands resolve common platforms', () => {
  assert.equal(brandForPlatform('Instagram')?.label, 'Instagram');
  assert.equal(brandForPlatform('Discord')?.label, 'Discord');
  assert.equal(brandForPlatform('Gmail')?.label, 'Gmail');
  assert.equal(brandForPlatform('Google')?.label, 'Google');
  assert.ok(brandForPlatform('Google')?.icon?.path);
  assert.equal(brandForPlatform('Amazon')?.label, 'Amazon');
  assert.equal(brandForPlatform('Amazon')?.letter, 'a');
  assert.equal(brandForPlatform('X / Twitter')?.label, 'X');
  assert.ok(brandForPlatform('Instagram')?.icon?.path);
});

test('unknown platforms fall back to no brand icon', () => {
  assert.equal(brandForPlatform('Some custom panel'), null);
  assert.equal(brandForPlatform(''), null);
});

test('admin Add login platform list includes Google', async () => {
  const source = await import('node:fs/promises').then((fs) =>
    fs.readFile(new URL('../src/lib/redesign/screens/AdminScreen.svelte', import.meta.url), 'utf8')
  );
  assert.match(source, /value: 'Google'/);
  assert.match(source, /label: 'Google'/);
});

test('shared account saves include created_at so D1 NOT NULL is satisfied', async () => {
  const source = await import('node:fs/promises').then((fs) =>
    fs.readFile(new URL('../functions/_shared/admin-ops.js', import.meta.url), 'utf8')
  );
  assert.match(
    source,
    /INSERT INTO admin_shared_accounts[\s\S]*created_at[\s\S]*VALUES \(\?, \?, \?, \?, \?, \?, \?, \?, \?, \?, \?\)/
  );
  assert.match(source, /ALTER TABLE admin_shared_accounts ADD COLUMN created_at/);
});
