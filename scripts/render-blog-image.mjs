/**
 * Render a blog post's hero image (1600x900) as static/blog/<slug>.jpg and .webp.
 *
 *   node scripts/render-blog-image.mjs <slug> [<slug> ...]
 *
 * Reads the title and tag from src/content/blog/<slug>.js. Uses Playwright from
 * devDependencies; WebP is encoded in the page's canvas, so no extra tools.
 * Run `npx playwright install chromium` once if the browser is missing.
 */
import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { chromium } from 'playwright';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const slugs = process.argv.slice(2);
if (!slugs.length) {
  console.error('usage: node scripts/render-blog-image.mjs <slug> [<slug> ...]');
  process.exit(1);
}

const MIME = { png: 'image/png', woff2: 'font/woff2' };
const asset = (p) => `data:${MIME[p.split('.').pop()]};base64,${readFileSync(join(root, 'static', p)).toString('base64')}`;
const escape = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

const css = `
@font-face { font-family: Inter; src: url('${asset('fonts/Inter-Variable-latin.woff2')}') format('woff2'); font-weight: 100 900; }
* { box-sizing: border-box; margin: 0; }
body { width: 1600px; height: 900px; overflow: hidden; position: relative; font-family: Inter, sans-serif; color: #f3faee;
  background: radial-gradient(1000px 700px at 85% 0%, rgba(55,187,61,.32), transparent 62%),
    radial-gradient(800px 600px at 0% 100%, rgba(55,187,61,.14), transparent 60%), #040b01; }
.brand { position: absolute; top: 70px; left: 90px; display: flex; align-items: center; gap: 18px; font-weight: 700; font-size: 38px; letter-spacing: -.03em; }
.brand img { width: 64px; height: 64px; border-radius: 16px; }
.tag { position: absolute; top: 200px; left: 90px; font-size: 28px; font-weight: 600; letter-spacing: .14em; text-transform: uppercase; color: #7fdc84; }
h1 { position: absolute; left: 90px; top: 256px; width: 980px; font-size: 76px; line-height: 1.04; font-weight: 800; letter-spacing: -.045em; }
.foot { position: absolute; left: 90px; bottom: 70px; font-size: 32px; font-weight: 700; color: #37bb3d; }
.mascot { position: absolute; right: -20px; bottom: -10px; width: 560px; filter: drop-shadow(0 30px 60px rgba(0,0,0,.55)); }
`;

/**
 * Launch Playwright's own browser, or fall back to any Chromium already on the
 * machine. Sandboxes often ship a different browser build than the installed
 * playwright package expects, and the image does not care which build draws it.
 */
async function launchBrowser() {
  try {
    return await chromium.launch();
  } catch (error) {
    const roots = [process.env.PLAYWRIGHT_BROWSERS_PATH, '/opt/pw-browsers', join(process.env.HOME || '', '.cache/ms-playwright')].filter(Boolean);
    const candidates = [];
    for (const dir of roots) {
      if (!existsSync(dir)) continue;
      for (const name of readdirSync(dir)) {
        candidates.push(
          join(dir, name, 'chrome-headless-shell-linux64/chrome-headless-shell'),
          join(dir, name, 'chrome-linux/headless_shell'),
          join(dir, name, 'chrome-linux/chrome'),
          join(dir, name, 'chrome-linux64/chrome')
        );
      }
    }
    const executablePath = candidates.find((p) => existsSync(p));
    if (!executablePath) throw error;
    console.warn(`Playwright browser missing; using ${executablePath}`);
    return chromium.launch({ executablePath });
  }
}

const browser = await launchBrowser();
const page = await browser.newPage({ viewport: { width: 1600, height: 900 } });
for (const slug of slugs) {
  const mod = await import(pathToFileURL(join(root, 'src/content/blog', `${slug}.js`)).href);
  const post = mod.default;
  await page.setContent(
    `<!doctype html><html><head><meta charset="utf-8"><style>${css}</style></head><body>
      <div class="brand"><img src="${asset('login-scout-mark.png')}" alt="">LoginScout</div>
      <p class="tag">${escape(post.tag)}</p>
      <h1>${escape(post.title)}</h1>
      <img class="mascot" src="${asset('raccoon-scout.png')}" alt="">
      <p class="foot">loginscout.com/blog</p>
    </body></html>`,
    { waitUntil: 'load' }
  );
  await page.evaluate(() => document.fonts.ready);
  const jpg = await page.screenshot({ type: 'jpeg', quality: 84 });
  writeFileSync(join(root, 'static/blog', `${slug}.jpg`), jpg);
  const png = await page.screenshot({ type: 'png' });
  const webpB64 = await page.evaluate(async (b64) => {
    const img = new Image();
    img.src = `data:image/png;base64,${b64}`;
    await img.decode();
    const canvas = document.createElement('canvas');
    canvas.width = img.width;
    canvas.height = img.height;
    canvas.getContext('2d').drawImage(img, 0, 0);
    return canvas.toDataURL('image/webp', 0.82).split(',')[1];
  }, png.toString('base64'));
  writeFileSync(join(root, 'static/blog', `${slug}.webp`), Buffer.from(webpB64, 'base64'));
  console.log(`static/blog/${slug}.jpg + .webp`);
}
await browser.close();
