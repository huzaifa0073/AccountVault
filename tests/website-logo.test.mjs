import assert from 'node:assert/strict';
import test from 'node:test';
import { builtinAccountLogo } from '../src/app/catalog.js';
import {
  accountNeedsWebsiteLogo,
  hasUsableAccountLogo,
  linksWithWebsiteUrl,
  websiteUrlOnPlatformChange,
  websiteUrlFromAccount
} from '../src/app/website-logo-client.js';
import {
  blockedHostReason,
  discoverWebsiteLogo,
  parseIconCandidates,
  rankIconCandidates,
  websiteOriginFromUrl
} from '../functions/_shared/website-logo.js';

test('archivehd.net dashboard URLs resolve to the site origin', () => {
  const parsed = websiteOriginFromUrl('https://archivehd.net/dashboard');
  assert.equal(parsed.ok, true);
  assert.equal(parsed.host, 'archivehd.net');
  assert.equal(parsed.origin, 'https://archivehd.net');
});

test('www is stripped and http(s) is required', () => {
  assert.equal(websiteOriginFromUrl('www.github.com/login').origin, 'https://github.com');
  assert.equal(websiteOriginFromUrl('ftp://archivehd.net').ok, false);
  assert.equal(websiteOriginFromUrl('javascript:alert(1)').ok, false);
  assert.equal(websiteOriginFromUrl('not a url').ok, false);
  assert.equal(websiteOriginFromUrl('').ok, false);
});

test('private and local hosts are blocked', () => {
  for (const host of [
    'http://localhost',
    'https://127.0.0.1',
    'http://10.0.0.8',
    'http://192.168.1.1',
    'http://172.16.5.4',
    'http://169.254.1.1',
    'http://[::1]',
    'http://metadata.google.internal'
  ]) {
    const parsed = websiteOriginFromUrl(host);
    assert.equal(parsed.ok, false, host);
    assert.equal(parsed.code, 'blocked_host', host);
  }
  assert.equal(blockedHostReason('192.168.0.1')?.code, 'blocked_host');
});

test('HTML icon discovery prefers real icon links and ignores og images', () => {
  const html = `
    <html>
      <head>
        <meta property="og:image" content="/random-photo.jpg" />
        <link rel="stylesheet" href="/app.css" />
        <link rel="icon" type="image/svg+xml" href="/icon.svg" />
        <link rel="shortcut icon" href="/old.ico" />
        <link rel="apple-touch-icon" sizes="180x180" href="/apple.png" />
        <link rel="manifest" href="/site.webmanifest" />
      </head>
    </html>
  `;
  const found = parseIconCandidates(html, 'https://archivehd.net');
  assert.deepEqual(
    found.map((item) => item.kind),
    ['icon', 'shortcut icon', 'apple-touch-icon', 'manifest']
  );
  assert.equal(found.some((item) => item.href.includes('random-photo')), false);
  const ranked = rankIconCandidates(found.filter((item) => item.kind !== 'manifest'));
  assert.equal(ranked[0].kind, 'icon');
  assert.equal(ranked[0].href, 'https://archivehd.net/icon.svg');
});

test('larger square manifest icons outrank placeholder favicons', () => {
  const ranked = rankIconCandidates([
    { href: 'https://archivehd.net/blank.png', kind: 'icon', type: 'image/png', size: 0 },
    {
      href: 'https://archivehd.net/ps-white-favicon/android-chrome-512x512.png',
      kind: 'manifest',
      type: 'image/png',
      size: 512
    }
  ]);
  assert.match(ranked[0].href, /512x512/);
});

test('GitHub and Google keep built-in LoginScout logos', () => {
  assert.ok(builtinAccountLogo('GitHub'));
  assert.ok(builtinAccountLogo('Google'));
  assert.ok(builtinAccountLogo('Steam'));
  assert.equal(builtinAccountLogo('archivehd.net'), '');
});

test('existing website links are reused when an account has no dedicated websiteUrl', () => {
  const account = {
    gameName: 'archivehd.net',
    iconUrl: '',
    links: [{ id: '1', label: 'Website link', url: 'https://archivehd.net/dashboard' }]
  };
  assert.equal(websiteUrlFromAccount(account), 'https://archivehd.net/dashboard');
  assert.equal(accountNeedsWebsiteLogo(account), true);
  assert.equal(hasUsableAccountLogo({ iconUrl: '/brands/steam.png' }), true);
  assert.equal(accountNeedsWebsiteLogo({ gameName: 'GitHub', links: [{ url: 'https://github.com' }] }), false);

  const links = linksWithWebsiteUrl([], 'https://archivehd.net/dashboard', () => 'id-1');
  assert.equal(links[0].url, 'https://archivehd.net/dashboard');
  assert.equal(links[0].label, 'Website link');
});

test('changing platforms clears a temporary website URL without changing saved account URLs', () => {
  const saved = { gameName: 'archivehd.net', websiteUrl: 'https://archivehd.net/dashboard' };
  assert.equal(websiteUrlOnPlatformChange('archivehd.net', 'Fortnite', saved.websiteUrl), '');
  assert.equal(websiteUrlOnPlatformChange('Fortnite', 'Other / Custom', 'https://www.fortnite.com/'), '');
  assert.equal(websiteUrlOnPlatformChange('Steam', 'Steam', 'https://store.steampowered.com/'), 'https://store.steampowered.com/');
  assert.equal(websiteUrlFromAccount(saved), 'https://archivehd.net/dashboard');
});

function pngResponse() {
  const bytes = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0]);
  return {
    status: 200,
    ok: true,
    headers: { get: (name) => (name.toLowerCase() === 'content-type' ? 'image/png' : null) },
    arrayBuffer: async () => bytes.buffer,
    body: null
  };
}

function htmlResponse(html) {
  const bytes = new TextEncoder().encode(html);
  return {
    status: 200,
    ok: true,
    headers: { get: (name) => (name.toLowerCase() === 'content-type' ? 'text/html' : null) },
    arrayBuffer: async () => bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength),
    body: null
  };
}

function notFound() {
  return {
    status: 404,
    ok: false,
    headers: { get: () => null },
    arrayBuffer: async () => new ArrayBuffer(0),
    body: null
  };
}

test('discovery uses the homepage origin, svg icons, then favicon.ico', async () => {
  const seen = [];
  const fetchImpl = async (url) => {
    seen.push(url);
    if (url === 'https://archivehd.net/') {
      return htmlResponse(`<link rel="icon" type="image/svg+xml" href="/mark.svg">`);
    }
    if (url === 'https://archivehd.net/mark.svg') {
      const bytes = new TextEncoder().encode('<svg xmlns="http://www.w3.org/2000/svg"></svg>');
      return {
        status: 200,
        ok: true,
        headers: { get: (name) => (name.toLowerCase() === 'content-type' ? 'image/svg+xml' : null) },
        arrayBuffer: async () => bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength),
        body: null
      };
    }
    return notFound();
  };

  const found = await discoverWebsiteLogo('https://archivehd.net/dashboard', { fetchImpl });
  assert.equal(found.ok, true);
  assert.equal(found.origin, 'https://archivehd.net');
  assert.equal(found.logoUrl, 'https://archivehd.net/mark.svg');
  assert.equal(found.source, 'icon');
  assert.equal(seen[0], 'https://archivehd.net/');
});

test('sites with only /favicon.ico still resolve a logo', async () => {
  const fetchImpl = async (url) => {
    if (url === 'https://ico.example/') return htmlResponse('<html></html>');
    if (url === 'https://ico.example/favicon.ico') return pngResponse();
    return notFound();
  };
  const found = await discoverWebsiteLogo('https://ico.example/login', { fetchImpl });
  assert.equal(found.logoUrl, 'https://ico.example/favicon.ico');
  assert.equal(found.source, 'favicon.ico');
});

test('sites with no favicon fall back to a favicon service, then an empty logo', async () => {
  const withService = await discoverWebsiteLogo('https://none.example', {
    fetchImpl: async (url) => {
      if (url.includes('google.com/s2/favicons')) return pngResponse();
      if (url === 'https://none.example/') return htmlResponse('<html></html>');
      return notFound();
    }
  });
  assert.equal(withService.source, 'favicon-service');
  assert.match(withService.logoUrl, /google\.com\/s2\/favicons/);

  const empty = await discoverWebsiteLogo('https://none.example', {
    fetchImpl: async (url) => {
      if (url === 'https://none.example/') return htmlResponse('<html></html>');
      return notFound();
    }
  });
  assert.equal(empty.ok, true);
  assert.equal(empty.logoUrl, '');
});
