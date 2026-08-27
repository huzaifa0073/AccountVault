/**
 * Cloudflare Pages serves 404.html for unknown paths when there is no SPA rewrite.
 */
import { writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const html = `<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <meta name="robots" content="noindex, nofollow" />
    <title>Page not found | LoginScout</title>
    <style>
      body { margin: 0; font-family: ui-sans-serif, system-ui, sans-serif; background: #040b01; color: #f3faee; }
      main { max-width: 40rem; margin: 0 auto; padding: 4rem 1.25rem; }
      a { color: inherit; }
    </style>
  </head>
  <body>
    <main>
      <p>404</p>
      <h1>Page not found</h1>
      <p>That LoginScout URL does not exist.</p>
      <p>
        <a href="/">Home</a> ·
        <a href="/guides">Guides</a> ·
        <a href="/resources">Resources</a> ·
        <a href="/pricing">Pricing</a>
      </p>
    </main>
  </body>
</html>
`;

const dist = join(dirname(fileURLToPath(import.meta.url)), '..', 'dist');
writeFileSync(join(dist, '404.html'), html);
console.log('Wrote dist/404.html');
