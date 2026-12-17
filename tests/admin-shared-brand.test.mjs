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

test('dark platform marks use the text color, so they show in the dark and light theme', async () => {
  const { brandForPlatform, brandMarkStyle, fallbackBrandMarkStyle, isDarkBrandColor } = await import(
    '../src/lib/redesign/admin-shared-brand.js'
  );

  const x = brandMarkStyle(brandForPlatform('X / Twitter'));
  const tiktok = brandMarkStyle(brandForPlatform('TikTok'));
  const github = brandMarkStyle(brandForPlatform('GitHub'));
  const instagram = brandMarkStyle(brandForPlatform('Instagram'));
  const snapchat = brandMarkStyle(brandForPlatform('Snapchat'));
  const unknown = brandMarkStyle(null);

  assert.equal(isDarkBrandColor('#000000'), true);
  assert.equal(x.iconColor, 'var(--color-ink)');
  assert.match(x.background, /--color-ink/);
  assert.equal(tiktok.iconColor, 'var(--color-ink)');
  assert.match(tiktok.background, /#25F4EE|#FE2C55/i);
  assert.equal(github.iconColor, 'var(--color-ink)');
  assert.equal(instagram.iconColor, '#FF0069');
  assert.equal(snapchat.iconColor, '#18181B');
  assert.deepEqual(unknown, fallbackBrandMarkStyle());
  assert.match(unknown.background, /--color-paper-2/);
});

test('admin Add login platform list includes Google', async () => {
  const source = await import('node:fs/promises').then((fs) =>
    fs.readFile(new URL('../src/lib/redesign/screens/AdminScreen.svelte', import.meta.url), 'utf8')
  );
  assert.match(source, /value: 'Google'/);
  assert.match(source, /label: 'Google'/);
});

test('a new shared login gets a created_at and keeps it when edited', async () => {
  const { makeEnv } = await import('./helpers/connector-env.mjs');
  const { ensureAdminOpsTables, saveSharedAccount } = await import('../functions/_shared/admin-ops.js');
  const env = makeEnv();
  await ensureAdminOpsTables(env);
  const { id } = await saveSharedAccount(env, { title: 'A', platform: 'X' });
  const createdAt = () => env.DB.raw.prepare('SELECT created_at FROM admin_shared_accounts WHERE id = ?').get(id).created_at;
  const first = createdAt();
  assert.ok(first);
  await saveSharedAccount(env, { id, title: 'B', platform: 'X' });
  assert.equal(createdAt(), first);
});
