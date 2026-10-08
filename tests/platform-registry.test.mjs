import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import {
  automaticLogoRules,
  buildCustomGameCatalog,
  builtinAccountLogo,
  displayPlatformLogo,
  platformLogoTileClass,
  simpleIconDataUrl
} from '../src/app/catalog.js';
import { canonicalPlatformUrl, PLATFORMS, resolvePlatform } from '../src/app/platform-registry.js';
import { websiteUrlOnPlatformChange } from '../src/app/website-logo-client.js';

test('required platforms resolve by name or alias, any casing', () => {
  const cases = {
    outlook: ['Outlook', 'outlook.com'],
    OUTLOOK: ['Outlook', 'outlook.com'],
    hotmail: ['Outlook', 'outlook.com'],
    'Microsoft Outlook': ['Outlook', 'outlook.com'],
    microsoft: ['Microsoft', 'microsoft.com'],
    office: ['Microsoft', 'microsoft.com'],
    chatgpt: ['ChatGPT', 'chatgpt.com'],
    'Chat GPT': ['ChatGPT', 'chatgpt.com'],
    openai: ['OpenAI', 'openai.com'],
    slack: ['Slack', 'slack.com'],
    discord: ['Discord', 'discord.com'],
    steam: ['Steam', 'steampowered.com'],
    fortnite: ['Fortnite', 'fortnite.com'],
    'epic games': ['Epic Games', 'epicgames.com'],
    github: ['GitHub', 'github.com'],
    gmail: ['Gmail', 'gmail.com'],
    google: ['Google', 'google.com'],
    netflix: ['Netflix', 'netflix.com'],
    spotify: ['Spotify', 'spotify.com'],
    facebook: ['Facebook', 'facebook.com'],
    instagram: ['Instagram', 'instagram.com'],
    'X / Twitter': ['X', 'x.com'],
    twitter: ['X', 'x.com'],
    reddit: ['Reddit', 'reddit.com'],
    twitch: ['Twitch', 'twitch.tv'],
    amazon: ['Amazon', 'amazon.com'],
    paypal: ['PayPal', 'paypal.com']
  };
  for (const [input, [name, domain]] of Object.entries(cases)) {
    const hit = resolvePlatform(input);
    assert.ok(hit, input);
    assert.equal(hit.name, name, input);
    assert.equal(hit.domain, domain, input);
    assert.match(hit.url, /^https:\/\//, input);
  }
});

test('websites resolve to their platform; unknown or near-miss names do not', () => {
  assert.equal(resolvePlatform('slack.com')?.name, 'Slack');
  assert.equal(resolvePlatform('https://outlook.live.com/mail/0/')?.name, 'Outlook');
  assert.equal(resolvePlatform('app.slack.com')?.name, 'Slack');
  for (const input of ['', '   ', 'My Random Service', 'outlookish', 'slac', 'archivehd.net']) {
    assert.equal(resolvePlatform(input), null, input);
  }
});

test('registry entries are unique and well formed', () => {
  const names = new Set();
  for (const entry of PLATFORMS) {
    assert.ok(!names.has(entry.name), `duplicate ${entry.name}`);
    names.add(entry.name);
    assert.ok(entry.url && new URL(entry.url).protocol === 'https:', entry.name);
    if ('icon' in entry) assert.ok(entry.icon?.path, `missing simple-icon for ${entry.name}`);
  }
  assert.ok(PLATFORMS.length >= 100);
});

test('logo priority: local asset, then simple-icons, else the official website icon', () => {
  assert.equal(builtinAccountLogo('microsoft'), '/brands/microsoft.svg');
  assert.equal(builtinAccountLogo('Office'), '/brands/microsoft.svg');
  assert.equal(builtinAccountLogo('Steam'), '/brands/marks/steam.webp');
  assert.equal(builtinAccountLogo('discord'), '/brands/discord-symbol.svg?v=20260930');
  assert.equal(builtinAccountLogo('Discord alt'), '/brands/discord-symbol.svg?v=20260930');
  assert.equal(builtinAccountLogo('Minecraft'), '/brands/minecraft-icon.png?v=20260930');
  assert.equal(builtinAccountLogo('Valorant'), '/brands/valorant-icon.png?v=20260930');
  assert.equal(displayPlatformLogo('/brands/steam.png', 'Steam'), '/brands/marks/steam.webp');
  assert.equal(displayPlatformLogo('/brands/overwatch.png', 'Overwatch'), '/brands/marks/overwatch.webp');
  assert.equal(displayPlatformLogo('/custom-icon.png', 'Custom service'), '/custom-icon.png');
  for (const name of ['outlook', 'hotmail', 'slack', 'chatgpt', 'openai', 'amazon']) {
    assert.equal(builtinAccountLogo(name), '', `${name} uses its website icon`);
    assert.ok(canonicalPlatformUrl(name), `${name} has a canonical website`);
  }
});

test('Gmail shows the official four-colour mark, even on accounts saved with the old red glyph', () => {
  const mark = '/brands/gmail-icon.svg?v=20261007';
  const oldGlyph = simpleIconDataUrl(PLATFORMS.find((entry) => entry.name === 'Gmail').icon);
  assert.equal(builtinAccountLogo('gmail'), mark);
  assert.equal(displayPlatformLogo(oldGlyph, 'Gmail'), mark);
  assert.equal(displayPlatformLogo(oldGlyph, 'Work inbox'), mark);
  assert.equal(platformLogoTileClass(oldGlyph, 'Gmail'), 'bg-transparent');
  assert.equal(platformLogoTileClass(mark, 'Work inbox'), 'bg-transparent');

  const svg = readFileSync(new URL('../static/brands/gmail-icon.svg', import.meta.url), 'utf8');
  const [, , width, height] = svg.match(/viewBox="([^"]+)"/)[1].split(/\s+/).map(Number);
  assert.equal(width, height, 'square artwork, so a tile never stretches it');
  for (const colour of ['#4285f4', '#34a853', '#fbbc04', '#ea4335']) assert.ok(svg.includes(colour), colour);
});

test('suggestions and chat aliases come from the registry; ambiguous names stay out of chat aliases', () => {
  const suggestions = buildCustomGameCatalog([]).map((entry) => entry.name);
  for (const name of ['Outlook', 'Slack', 'ChatGPT', 'Microsoft']) assert.ok(suggestions.includes(name), name);
  const box = automaticLogoRules.find((rule) => rule.label === 'Box');
  assert.ok(!box.aliases.includes('box'));
  assert.ok(automaticLogoRules.find((rule) => rule.label === 'Slack').aliases.includes('slack'));
});

test('platform changes replace stale or auto URLs but keep URLs the user typed', () => {
  assert.equal(websiteUrlOnPlatformChange('Outlook', 'Slack', 'https://outlook.live.com/'), '');
  assert.equal(websiteUrlOnPlatformChange('Outlook', 'Slack', 'https://my.example.com/', { manual: true }), 'https://my.example.com/');
  assert.equal(websiteUrlOnPlatformChange('Slack', 'Slack', 'https://slack.com/'), 'https://slack.com/');
});
