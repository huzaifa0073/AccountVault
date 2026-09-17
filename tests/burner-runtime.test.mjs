import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import { build } from 'esbuild';
import { Miniflare, convertV4MiniflareOptions } from 'miniflare';

test('fresh SMS checks run in the production Workers compatibility runtime', async () => {
  const compatibilityDate = readFileSync(new URL('../wrangler.toml', import.meta.url), 'utf8')
    .match(/compatibility_date\s*=\s*"([^"]+)"/)[1];
  const bundled = await build({
    stdin: { contents: `import { fivesimFetch, publicOrderView } from './functions/_shared/fivesim.js';
      export default {async fetch(request, env) {
        return Response.json(publicOrderView(await fivesimFetch(env, '/user/check/12345', {fresh:true})));
      }};`, resolveDir: process.cwd() },
    bundle: true, write: false, format: 'esm', platform: 'browser'
  });
  let calls = 0;
  const mf = new Miniflare(convertV4MiniflareOptions({
    modules: true, compatibilityDate, script: bundled.outputFiles[0].text,
    bindings: { FIVESIM_API_KEY: 'fixture-key' },
    outboundService: async (request) => {
      calls++;
      assert.equal(new URL(request.url).pathname, '/v1/user/check/12345');
      return Response.json({id:12345, status:'RECEIVED', sms:[{text:'Test code 123456',code:'123456'}]});
    }
  }));
  try {
    const response = await mf.dispatchFetch('https://local.test/check');
    assert.equal(response.status, 200);
    assert.equal((await response.json()).latestCode, '123456');
    assert.equal(calls, 1);
  } finally { await mf.dispose(); }
});
