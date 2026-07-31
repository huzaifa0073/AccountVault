import adapter from '@sveltejs/adapter-static';
import { vitePreprocess } from '@sveltejs/vite-plugin-svelte';

/** @type {import('@sveltejs/kit').Config} */
const config = {
  preprocess: vitePreprocess(),
  kit: {
    adapter: adapter({
      pages: 'dist',
      assets: 'dist',
      // Keep a SPA shell for unknown paths, but do not rewrite /* → this file in
      // Cloudflare _redirects: Pretty URLs turn `/200.html` into `/200` and loop.
      fallback: '200.html',
      precompress: false,
      strict: false
    }),
    // Absolute asset URLs so nested routes (/app/settings) don't break hydration.
    paths: {
      relative: false
    },
    alias: {
      $components: 'src/components',
      $redesign: 'src/lib/redesign'
    }
  }
};

export default config;
