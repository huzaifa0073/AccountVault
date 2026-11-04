import assert from 'node:assert/strict';
import test from 'node:test';
import { lowerPreloadPriority } from '../scripts/lower-preload-priority.mjs';

test('chunk preloads become low priority; entry and route files keep theirs', () => {
  const html = [
    '<link href="/_app/immutable/entry/start.abc.js" rel="modulepreload">',
    '<link href="/_app/immutable/entry/app.abc.js" rel="modulepreload">',
    '<link href="/_app/immutable/nodes/0.abc.js" rel="modulepreload">',
    '<link href="/_app/immutable/chunks/x.abc.js" rel="modulepreload">',
    '<link rel="modulepreload" href="/_app/immutable/chunks/y.abc.js">',
    '<link href="/_app/immutable/assets/a.css" rel="stylesheet">'
  ].join('\n');
  const out = lowerPreloadPriority(html);
  assert.equal((out.match(/fetchpriority="low"/g) || []).length, 2);
  assert.match(out, /chunks\/x\.abc\.js" rel="modulepreload" fetchpriority="low">/);
  assert.match(out, /<link href="\/_app\/immutable\/entry\/start\.abc\.js" rel="modulepreload">/);
  assert.match(out, /nodes\/0\.abc\.js" rel="modulepreload">/);
  assert.match(out, /a\.css" rel="stylesheet">/, 'stylesheets untouched');
});

test('running twice changes nothing more', () => {
  const once = lowerPreloadPriority('<link href="/_app/immutable/chunks/x.js" rel="modulepreload">');
  assert.equal(lowerPreloadPriority(once), once);
});
