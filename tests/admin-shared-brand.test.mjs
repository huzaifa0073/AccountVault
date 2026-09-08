import assert from 'node:assert/strict';
import test from 'node:test';
import { brandForPlatform } from '../src/lib/redesign/admin-shared-brand.js';

test('admin shared account brands resolve common platforms', () => {
  assert.equal(brandForPlatform('Instagram')?.label, 'Instagram');
  assert.equal(brandForPlatform('Discord')?.label, 'Discord');
  assert.equal(brandForPlatform('Gmail')?.label, 'Gmail');
  assert.equal(brandForPlatform('Amazon')?.label, 'Amazon');
  assert.equal(brandForPlatform('Amazon')?.letter, 'a');
  assert.equal(brandForPlatform('X / Twitter')?.label, 'X');
  assert.ok(brandForPlatform('Instagram')?.icon?.path);
});

test('unknown platforms fall back to no brand icon', () => {
  assert.equal(brandForPlatform('Some custom panel'), null);
  assert.equal(brandForPlatform(''), null);
});
