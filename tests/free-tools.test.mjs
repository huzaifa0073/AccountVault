import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { test } from 'node:test';
import {
  CHARSETS,
  crackTimeTable,
  estimateStrength,
  formatDuration,
  generatePassphrase,
  generatePassword,
  passphraseEntropy,
  passwordEntropy
} from '../src/lib/free-tools/password.js';
import { countFromRange, pwnedCount, sha1Hex } from '../src/lib/free-tools/pwned.js';
import { PLATFORMS, VIBES, explainName, generateUsernames } from '../src/lib/free-tools/usernames.js';
import { PASSPHRASE_WORDS } from '../src/lib/free-tools/wordlist.js';
import { FREE_TOOLS_HUB, ogImageFor, relatedTools, toolPages } from '../src/lib/free-tools/tool-pages.js';
import { uniquePublicCatalog } from '../src/lib/seo-catalog.js';
import { generateTotp, isValidBase32Secret, parseOtpAuthUri, totpCode } from '../src/lib/redesign/totp.js';

test('passwords honor length and include every chosen character set', () => {
  for (const length of [4, 12, 16, 20, 64]) {
    const value = generatePassword({ length });
    assert.equal(value.length, length);
    for (const set of Object.values(CHARSETS)) assert.ok([...value].some((ch) => set.includes(ch)), `${value} missing ${set}`);
  }
  const digitsOnly = generatePassword({ length: 12, lower: false, upper: false, symbols: false });
  assert.match(digitsOnly, /^\d{12}$/);
  for (let i = 0; i < 50; i += 1) assert.doesNotMatch(generatePassword({ length: 32, avoidAmbiguous: true }), /[Il1O0o]/);
  assert.equal(generatePassword({ length: 999 }).length, 64);
  assert.ok(passwordEntropy({ length: 16 }) > 95);
});

test('passphrases use the word list, separator, and a number', () => {
  const phrase = generatePassphrase({ words: 5, separator: '.', capitalize: false, number: false });
  const parts = phrase.split('.');
  assert.equal(parts.length, 5);
  for (const word of parts) assert.ok(PASSPHRASE_WORDS.includes(word), word);
  assert.match(generatePassphrase({ words: 4 }), /\d/);
  assert.ok(PASSPHRASE_WORDS.length >= 2000, 'keep the list near 11 bits per word');
  assert.ok(passphraseEntropy({ words: 5 }) > 60);
});

test('strength estimate catches human patterns and rewards randomness', () => {
  for (const weak of ['123456', 'password', 'Password1', 'P@ssw0rd!', 'qwerty123', 'Summer2024!', 'Fortnite123', 'aaaaaaaaaaaa']) {
    assert.ok(estimateStrength(weak).score <= 1, `${weak} should be weak`);
  }
  assert.equal(estimateStrength('G7v!qP2z@Lr9#Tx4').score, 4);
  assert.ok(estimateStrength('correcthorsebatterystaple').score <= 2, 'unlisted real words still count as words');
  const summer = estimateStrength('Summer2024!');
  assert.ok(summer.feedback.some((tip) => tip.includes('year')));
  assert.equal(summer.crackTimes.length, 3);
  assert.equal(estimateStrength('').score, 0);
  assert.equal(estimateStrength('x'.repeat(10_000)).length, 128);
});

test('crack-time table and durations read naturally', () => {
  const table = crackTimeTable();
  assert.equal(table.length, 8);
  assert.equal(table[0].cells.length, 5);
  assert.equal(formatDuration(0.2), 'Instantly');
  assert.equal(formatDuration(90), '1 minute');
  assert.equal(formatDuration(3 * 31_557_600), '3 years');
  assert.match(formatDuration(5e12 * 31_557_600), /universe/);
});

test('every generated username fits its platform rules', () => {
  for (const platform of Object.keys(PLATFORMS)) {
    for (const vibe of Object.keys(VIBES)) {
      for (const options of [{}, { numbers: true }, { short: true }, { keyword: 'Maya' }]) {
        const names = generateUsernames({ platform, vibe, count: 12, ...options });
        assert.ok(names.length >= 8, `${platform}/${vibe} gave ${names.length}`);
        for (const name of names) assert.ok(PLATFORMS[platform].check(name), `${name} breaks ${platform} rules`);
        assert.equal(new Set(names.map((n) => n.toLowerCase())).size, names.length);
      }
    }
  }
  const withKeyword = generateUsernames({ platform: 'roblox', keyword: 'Alex', count: 20 });
  assert.ok(withKeyword.filter((n) => n.toLowerCase().includes('alex')).length >= 8);
  assert.ok(generateUsernames({ platform: 'discord', count: 12 }).every((n) => n === n.toLowerCase()));
});

test('name checker explains rule breaks', () => {
  assert.equal(explainName('Cozy_Bunny', 'roblox'), '');
  assert.match(explainName('a_b_c', 'roblox'), /character or pattern/);
  assert.match(explainName('ThisNameIsWayTooLong', 'xbox'), /Too long/);
  assert.match(explainName('9Lives', 'playstation'), /start with a letter/);
  assert.match(explainName('BigName', 'discord'), /lowercase/);
});

test('TOTP matches RFC 6238 vectors and keeps the 6-digit default', async () => {
  const toBase32 = (text) => {
    const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
    let bits = '';
    for (const byte of Buffer.from(text)) bits += byte.toString(2).padStart(8, '0');
    let out = '';
    for (let i = 0; i < bits.length; i += 5) out += alphabet[parseInt(bits.slice(i, i + 5).padEnd(5, '0'), 2)];
    return out;
  };
  const sha1 = toBase32('12345678901234567890');
  const sha256 = toBase32('12345678901234567890123456789012');
  const sha512 = toBase32('1234567890123456789012345678901234567890123456789012345678901234');
  assert.equal(await generateTotp({ secret: sha1, nowMs: 59_000, digits: 8 }), '94287082');
  assert.equal(await generateTotp({ secret: sha256, nowMs: 1_111_111_109_000, digits: 8, algorithm: 'SHA256' }), '68084774');
  assert.equal(await generateTotp({ secret: sha512, nowMs: 20_000_000_000_000, digits: 8, algorithm: 'sha512' }), '47863826');
  assert.equal(await totpCode(sha1, 59_000), '287082');
  assert.equal(await generateTotp({ secret: '!!!' }), '');
  assert.ok(isValidBase32Secret('jbsw y3dp ehpk 3pxp'));
  assert.ok(!isValidBase32Secret('hello'));
  const parsed = parseOtpAuthUri('otpauth://totp/Epic:me?secret=JBSWY3DPEHPK3PXP&digits=8&period=60&algorithm=SHA512');
  assert.deepEqual([parsed?.issuer, parsed?.digits, parsed?.period, parsed?.algorithm], ['Epic', 8, 60, 'SHA-512']);
});

test('leak check sends only a 5-character prefix and matches locally', async () => {
  assert.equal(await sha1Hex('password'), '5BAA61E4C9B93F3F0682250B6CF8331B7EE68FD8');
  assert.equal(countFromRange('1E4C9B93F3F0682250B6CF8331B7EE68FD8:9545824\r\nABC:1', '1E4C9B93F3F0682250B6CF8331B7EE68FD8'), 9545824);
  /** @type {string[]} */
  const urls = [];
  const fakeFetch = async (url) => {
    urls.push(String(url));
    return new Response('1E4C9B93F3F0682250B6CF8331B7EE68FD8:42\n0000000000000000000000000000000000A:0');
  };
  assert.equal(await pwnedCount('password', fakeFetch), 42);
  assert.deepEqual(urls, ['https://api.pwnedpasswords.com/range/5BAA6']);
});

test('tool pages are routed, in the sitemap catalog, and uniquely titled', () => {
  const catalogPaths = new Set(uniquePublicCatalog.map((entry) => entry.path));
  const titles = new Set();
  for (const page of [...toolPages, FREE_TOOLS_HUB]) {
    assert.ok(existsSync(new URL(`../src/routes${page.path}/+page.svelte`, import.meta.url)), `${page.path} route`);
    assert.ok(catalogPaths.has(page.path), `${page.path} in catalog`);
    assert.ok(page.description.length <= 165, `${page.path} description too long`);
    assert.ok(!titles.has(page.metaTitle));
    titles.add(page.metaTitle);
  }
  for (const page of toolPages) assert.ok(!relatedTools(page.path).some((tool) => tool.path === page.path));
  for (const page of [...toolPages, FREE_TOOLS_HUB]) {
    assert.ok(existsSync(new URL(`../static${ogImageFor(page.path)}`, import.meta.url)), `${page.path} share image`);
  }
});
