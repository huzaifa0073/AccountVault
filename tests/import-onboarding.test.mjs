import assert from 'node:assert/strict';
import test from 'node:test';
import { builtinAccountLogo } from '../src/app/catalog.js';
import {
  markImportOnboardingDone,
  readImportOnboardingDone,
  shouldOfferImportOnboarding
} from '../src/app/import-onboarding.js';
import { limitImportSelection, planImportBatch, remainingImportSlots } from '../src/app/import/limit.js';
import { parsePasswordManagerCsv } from '../src/app/import/parse.js';
import { hostMatchesPlatform, resolvePlatformBrand } from '../src/app/platform-brand.js';
import { accountDisplayLogo } from '../src/lib/redesign/account-adapter.js';
import {
  accountNeedsBuiltinLogo,
  accountNeedsWebsiteLogo
} from '../src/app/website-logo-client.js';

function memoryStorage(initial = {}) {
  const data = new Map(Object.entries(initial));
  return {
    getItem(key) {
      return data.has(key) ? data.get(key) : null;
    },
    setItem(key, value) {
      data.set(key, String(value));
    }
  };
}

test('empty vault offers import until the identity marks it complete', () => {
  const storage = memoryStorage();
  assert.equal(shouldOfferImportOnboarding({ accountCount: 0, completed: false }), true);
  assert.equal(readImportOnboardingDone('Ada', storage), false);

  assert.equal(markImportOnboardingDone('Ada', storage), true);
  assert.equal(readImportOnboardingDone('ada', storage), true);
  assert.equal(
    shouldOfferImportOnboarding({
      accountCount: 0,
      completed: readImportOnboardingDone('ada', storage)
    }),
    false
  );
});

test('a vault that already has cards does not open import onboarding', () => {
  assert.equal(shouldOfferImportOnboarding({ accountCount: 1, completed: false }), false);
  assert.equal(shouldOfferImportOnboarding({ accountCount: 5, completed: false }), false);
});

test('import onboarding completion is stored per identity', () => {
  const storage = memoryStorage();
  markImportOnboardingDone('ada', storage);
  assert.equal(readImportOnboardingDone('ada', storage), true);
  assert.equal(readImportOnboardingDone('bob', storage), false);
  assert.equal(
    shouldOfferImportOnboarding({
      accountCount: 0,
      completed: readImportOnboardingDone('bob', storage)
    }),
    true
  );
});

test('platform hosts map to the catalog logos already used in the vault', () => {
  const cases = [
    ['https://store.steampowered.com/login/', 'steam', 'Steam', '/brands/steam.png'],
    ['https://steamcommunity.com/id/player', 'steam', 'Steam', '/brands/steam.png'],
    ['https://www.epicgames.com/id/login', 'epic', 'Epic Games', builtinAccountLogo('Epic Games')],
    ['https://account.riotgames.com/', 'riot', 'Riot Games', builtinAccountLogo('Riot Games')],
    ['https://connect.ubisoft.com/login', 'ubisoft', 'Ubisoft', builtinAccountLogo('Ubisoft')],
    ['https://www.roblox.com/login', 'roblox', 'Roblox', '/brands/roblox.png']
  ];

  for (const [url, id, label, logoUrl] of cases) {
    const brand = resolvePlatformBrand({ url, name: 'Imported login' });
    assert.ok(brand, url);
    assert.equal(brand.id, id, url);
    assert.equal(brand.label, label, url);
    assert.equal(brand.logoUrl, logoUrl, url);
    assert.ok(brand.logoUrl, url);
  }
});

test('platform titles match without a URL, and unknown sites stay unmatched', () => {
  assert.equal(resolvePlatformBrand({ name: 'Ubisoft Connect' })?.id, 'ubisoft');
  assert.equal(resolvePlatformBrand({ name: 'Riot Client' })?.label, 'Riot Games');
  assert.equal(resolvePlatformBrand({ name: 'Steam Guard' })?.id, 'steam');
  assert.equal(resolvePlatformBrand({ name: 'GitHub', url: 'https://github.com/login' }), null);
  assert.equal(resolvePlatformBrand({ name: 'Notes', url: 'https://example.com' }), null);
  assert.equal(resolvePlatformBrand({ url: 'https://evilsteampowered.com/login' }), null);
  assert.equal(hostMatchesPlatform('notsteam.com', 'steampowered.com'), false);
  assert.equal(resolvePlatformBrand({ name: 'Valorant', url: 'https://playvalorant.com/' }), null);
});

test('a Steam URL wins over a conflicting title', () => {
  const brand = resolvePlatformBrand({
    name: 'Roblox',
    url: 'https://store.steampowered.com/account'
  });
  assert.equal(brand?.id, 'steam');
});

test('Google and Bitwarden CSVs import and brand the five platforms', () => {
  const google = parsePasswordManagerCsv(
    [
      'name,url,username,password',
      'Steam,https://store.steampowered.com,steam-user,steam-secret',
      'Epic Games,https://www.epicgames.com/id/login,epic-user,epic-secret',
      'Riot Client,https://account.riotgames.com,riot-user,riot-secret',
      'notes,https://example.com/login,notes-user,notes-secret'
    ].join('\n'),
    'google'
  );
  assert.equal(google.ok, true);
  assert.equal(google.format, 'google');
  const byName = Object.fromEntries(google.items.map((item) => [item.account.gameName, item.account]));
  assert.equal(byName.Steam.iconUrl, '/brands/steam.png');
  assert.equal(byName.Steam.category, 'Gaming');
  assert.equal(byName.Steam.username, 'steam-user');
  assert.equal(byName.Steam.service, '');
  assert.equal(byName['Epic Games'].iconUrl, builtinAccountLogo('Epic Games'));
  assert.equal(byName['Riot Games'].iconUrl, builtinAccountLogo('Riot Games'));
  assert.equal(byName['Riot Games'].password, 'riot-secret');
  assert.equal(byName.notes.iconUrl, '');
  assert.equal(byName.notes.category, 'Web');

  const bitwarden = parsePasswordManagerCsv(
    [
      'folder,favorite,type,name,notes,fields,reprompt,login_uri,login_username,login_password,login_totp',
      ',0,login,Roblox,,,0,https://www.roblox.com/login,rbx-user,rbx-secret,',
      ',0,login,Ubisoft Connect,,,0,https://connect.ubisoft.com,ubi-user,ubi-secret,',
      ',0,note,Secure note,,,0,,,,'
    ].join('\n'),
    'bitwarden'
  );
  assert.equal(bitwarden.ok, true);
  assert.equal(bitwarden.items.length, 2);
  assert.equal(bitwarden.items[0].account.gameName, 'Roblox');
  assert.equal(bitwarden.items[0].account.iconUrl, '/brands/roblox.png');
  assert.equal(bitwarden.items[0].account.username, 'rbx-user');
  assert.equal(bitwarden.items[1].account.gameName, 'Ubisoft');
  assert.equal(bitwarden.items[1].account.iconUrl, builtinAccountLogo('Ubisoft'));
  assert.equal(bitwarden.items[1].account.category, 'Gaming');
});

test('custom titles keep their name and still receive the platform logo', () => {
  const parsed = parsePasswordManagerCsv(
    ['name,url,username,password', 'My Steam alt,https://store.steampowered.com,alt,secret'].join('\n'),
    'google'
  );
  assert.equal(parsed.items[0].account.gameName, 'My Steam alt');
  assert.equal(parsed.items[0].account.iconUrl, '/brands/steam.png');
});

test('cards without a saved icon still resolve platform logos from the login URL', () => {
  const account = {
    gameName: 'store.steampowered.com',
    iconUrl: '',
    links: [{ url: 'https://store.steampowered.com/login' }]
  };
  assert.equal(accountDisplayLogo(account), '/brands/steam.png');
  assert.equal(accountNeedsBuiltinLogo(account), true);
  assert.equal(accountNeedsWebsiteLogo(account), false);
  assert.equal(
    accountNeedsWebsiteLogo({
      gameName: 'archivehd.net',
      iconUrl: '',
      links: [{ url: 'https://archivehd.net/dashboard' }]
    }),
    true
  );
});

test('free import stops at the remaining slots instead of taking a silent prefix', () => {
  assert.equal(remainingImportSlots(0, 5), 5);
  assert.equal(remainingImportSlots(4, 5), 1);
  assert.equal(remainingImportSlots(5, 5), 0);
  assert.equal(remainingImportSlots(0, Infinity), Infinity);

  const overflow = planImportBatch(8, 0, 5);
  assert.equal(overflow.ok, false);
  assert.equal(overflow.room, 5);
  assert.equal(overflow.truncated, 3);
  assert.equal(planImportBatch(5, 0, 5).ok, true);
  assert.equal(planImportBatch(100, 0, Infinity).ok, true);

  const items = Array.from({ length: 8 }, (_, index) => ({
    key: `row-${index}`,
    selected: true,
    duplicate: index === 1
  }));
  const capped = limitImportSelection(items, 5);
  assert.equal(capped.overLimit, true);
  assert.equal(capped.trimmed, 2);
  assert.equal(capped.items.filter((item) => item.selected).length, 5);
  assert.equal(capped.items[1].selected, false);
  assert.equal(capped.items[0].selected, true);
  assert.equal(capped.items[6].selected, false);
  assert.equal(capped.items[6].blockedByLimit, true);
  assert.equal(capped.items[7].blockedByLimit, true);
});
