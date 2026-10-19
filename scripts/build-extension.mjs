/**
 * Builds the browser extension into extension/dist (load it unpacked from there).
 *
 *   npm run extension:build                                   → talks to https://loginscout.com
 *   npm run extension:build -- --api=http://127.0.0.1:5173    → talks to a local dev server
 *
 * The background worker imports the site's own crypto, account and platform
 * modules, so the extension reads and writes vaults exactly like the web app.
 */
import { build } from 'esbuild';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const extensionDir = path.join(root, 'extension');
const outDir = path.join(extensionDir, 'dist');

const apiArg = process.argv.find((arg) => arg.startsWith('--api='));
const apiBase = (apiArg ? apiArg.slice('--api='.length) : 'https://loginscout.com').replace(/\/+$/, '');
const apiUrl = new URL(apiBase);
const watch = process.argv.includes('--watch');

fs.rmSync(outDir, { recursive: true, force: true });
fs.mkdirSync(path.join(outDir, 'icons'), { recursive: true });

const manifest = JSON.parse(fs.readFileSync(path.join(extensionDir, 'manifest.json'), 'utf8'));
const apiPermission = `${apiUrl.protocol}//${apiUrl.hostname}/*`;
if (!manifest.host_permissions.includes(apiPermission)) {
  manifest.host_permissions.push(apiPermission);
  manifest.name = `${manifest.name} (dev)`;
}
fs.writeFileSync(path.join(outDir, 'manifest.json'), `${JSON.stringify(manifest, null, 2)}\n`);

for (const icon of fs.readdirSync(path.join(extensionDir, 'icons'))) {
  fs.copyFileSync(path.join(extensionDir, 'icons', icon), path.join(outDir, 'icons', icon));
}
for (const file of ['popup.html', 'popup.css']) {
  fs.copyFileSync(path.join(extensionDir, 'src', 'popup', file), path.join(outDir, file));
}

const shared = {
  bundle: true,
  target: 'chrome116',
  legalComments: 'none',
  logLevel: 'info',
  loader: { '.png': 'dataurl' },
  define: { __LS_API_BASE__: JSON.stringify(apiBase), __LS_DEV__: JSON.stringify(apiUrl.origin !== 'https://loginscout.com') }
};

const entries = [
  { entryPoints: [path.join(extensionDir, 'src/background/index.js')], outfile: path.join(outDir, 'background.js'), format: 'esm' },
  { entryPoints: [path.join(extensionDir, 'src/content/index.js')], outfile: path.join(outDir, 'content.js'), format: 'iife' },
  { entryPoints: [path.join(extensionDir, 'src/popup/popup.js')], outfile: path.join(outDir, 'popup.js'), format: 'iife' }
];

if (watch) {
  const { context } = await import('esbuild');
  for (const entry of entries) {
    const ctx = await context({ ...shared, ...entry });
    await ctx.watch();
  }
  console.log(`Watching extension sources (API ${apiBase})…`);
} else {
  await Promise.all(entries.map((entry) => build({ ...shared, ...entry, minify: true })));
  console.log(`Extension built in extension/dist (API ${apiBase}).`);
}
