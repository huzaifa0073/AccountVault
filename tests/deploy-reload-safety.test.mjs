import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { waitForHealthyPage } from '../src/lib/healthy-page.js';

const read = (path) => readFileSync(new URL(path, import.meta.url), 'utf8');

function sequence(...answers) {
  const calls = [];
  const fetchImpl = async (url, init) => {
    calls.push({ url, init });
    const next = answers[Math.min(calls.length - 1, answers.length - 1)];
    if (next instanceof Error) throw next;
    return new Response(next.body ?? '', { status: next.status, headers: { 'content-type': next.type ?? 'text/html' } });
  };
  return { fetchImpl, calls };
}

test('mid-deploy 500s and network blips are waited out before reloading', async () => {
  const slept = [];
  const { fetchImpl, calls } = sequence(
    { status: 500, body: '500 Internal Error' },
    new Error('network'),
    { status: 503 },
    { status: 200 }
  );
  const ok = await waitForHealthyPage('/app', { fetchImpl, sleep: async (ms) => slept.push(ms) });
  assert.equal(ok, true);
  assert.equal(calls.length, 4);
  assert.deepEqual(slept, [1000, 2000, 4000], 'backs off between tries');
  assert.equal(calls[0].init.cache, 'no-store', 'never trusts a cached answer');
});

test('a JSON or non-HTML answer is not treated as a healthy page', async () => {
  const { fetchImpl } = sequence({ status: 200, type: 'application/json' });
  const ok = await waitForHealthyPage('/app', { fetchImpl, sleep: async () => {}, attempts: 3 });
  assert.equal(ok, false);
});

test('gives up after about a minute so a tab is never stuck forever', async () => {
  const slept = [];
  const { fetchImpl, calls } = sequence({ status: 500 });
  const ok = await waitForHealthyPage('/app', { fetchImpl, sleep: async (ms) => slept.push(ms) });
  assert.equal(ok, false);
  assert.equal(calls.length, 7);
  assert.ok(slept.reduce((a, b) => a + b, 0) <= 70_000);
});

test('new versions never force-reload a tab someone is using', () => {
  const layout = read('../src/routes/+layout.svelte');
  assert.doesNotMatch(layout, /location\.reload\(\)/);
  assert.doesNotMatch(layout, /location\.href = to\.url\.href/);
  assert.match(layout, /cancel\(\);\s*void safeNavigate\(to\.url\.href\);/);
  assert.match(layout, /reloadWhenIdle\(\);/);
  const reload = read('../src/lib/deploy-reload.js');
  assert.match(reload, /document\.visibilityState === 'hidden'/);
  assert.match(reload, /await waitForHealthyPage\(href\)/);
  assert.doesNotMatch(reload, /location\.replace\(url\.pathname \+ url\.search\);/, 'stale-chunk reload also waits');
});
