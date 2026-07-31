/**
 * Record landing-page product demos with a visible custom cursor.
 *
 * Usage (dev server must be running on 5173):
 *   node scripts/record-landing-demos.mjs
 */
import { chromium } from 'playwright';
import { spawnSync } from 'node:child_process';
import { mkdirSync, readdirSync, renameSync, rmSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = join(__dirname, '..');
const OUT_DIR = join(ROOT, 'static', 'demos');
const TMP_DIR = join(ROOT, 'output', 'playwright', 'demo-recordings');
const BASE = process.env.DEMO_BASE_URL || 'http://127.0.0.1:5173';
const USER = `demo_${Date.now().toString(36)}`;
const PIN = '4821';

mkdirSync(OUT_DIR, { recursive: true });
mkdirSync(TMP_DIR, { recursive: true });

const CURSOR_INIT = `
(() => {
  if (window.__avDemoCursor) return;
  window.__avDemoCursor = true;
  const style = document.createElement('style');
  style.textContent = \`
    html, body, * { cursor: none !important; }
    #av-demo-cursor {
      position: fixed;
      left: 0; top: 0;
      width: 28px; height: 28px;
      margin-left: -4px; margin-top: -2px;
      z-index: 2147483647;
      pointer-events: none;
      transform: translate3d(-100px, -100px, 0);
      transition: transform 40ms linear, width 120ms ease, height 120ms ease, filter 120ms ease;
      filter: drop-shadow(0 2px 4px rgba(0,0,0,.35));
    }
    #av-demo-cursor.down { transform: translate3d(var(--x), var(--y), 0) scale(.88); }
    #av-demo-cursor svg { display: block; width: 100%; height: 100%; }
  \`;
  document.documentElement.appendChild(style);
  const el = document.createElement('div');
  el.id = 'av-demo-cursor';
  el.innerHTML = \`
    <svg viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg">
      <path d="M5 3.5L5 25.5L11.2 19.8L15.8 28.2L18.9 26.7L14.2 18.1L22.5 17.8L5 3.5Z"
        fill="#F4F1EA" stroke="#111" stroke-width="1.6" stroke-linejoin="round"/>
    </svg>
  \`;
  document.documentElement.appendChild(el);
  window.addEventListener('mousemove', (e) => {
    el.style.setProperty('--x', e.clientX + 'px');
    el.style.setProperty('--y', e.clientY + 'px');
    el.style.transform = \`translate3d(\${e.clientX}px, \${e.clientY}px, 0)\`;
  }, true);
  window.addEventListener('mousedown', () => el.classList.add('down'), true);
  window.addEventListener('mouseup', () => el.classList.remove('down'), true);
})();
`;

async function sleep(ms) {
  await new Promise((r) => setTimeout(r, ms));
}

async function moveTo(page, locator, steps = 28) {
  const box = await locator.boundingBox();
  if (!box) throw new Error('No bounding box for target');
  const x = box.x + box.width / 2;
  const y = box.y + Math.min(box.height / 2, 18);
  await page.mouse.move(x, y, { steps });
  return { x, y };
}

async function clickEl(page, locator) {
  await moveTo(page, locator);
  await sleep(180);
  await page.mouse.down();
  await sleep(90);
  await page.mouse.up();
  await sleep(250);
}

async function typeSlow(page, text, delay = 55) {
  await page.keyboard.type(text, { delay });
}

async function unlockIfNeeded(page) {
  await page.goto(`${BASE}/app`, { waitUntil: 'networkidle' });
  // Finish onboarding if it appears.
  if (page.url().includes('/onboarding')) {
    const skip = page.getByRole('button', { name: /Skip/i }).first();
    if (await skip.isVisible({ timeout: 3000 }).catch(() => false)) {
      await clickEl(page, skip);
      await sleep(700);
    }
  }
  // Explicit unlock when auto-unlock from sessionStorage fails.
  const unlockBtn = page.getByRole('button', { name: /Unlock vault/i });
  if (await unlockBtn.isVisible({ timeout: 2500 }).catch(() => false)) {
    const user = page.locator('#rd-auth-username');
    if (await user.isVisible().catch(() => false)) {
      await user.fill('');
      await clickEl(page, user);
      await typeSlow(page, USER, 35);
    }
    await clickEl(page, page.locator('#rd-auth-password'));
    await page.locator('#rd-auth-password').fill('');
    await typeSlow(page, PIN, 70);
    await clickEl(page, unlockBtn);
    await sleep(1200);
  }
  await page.goto(`${BASE}/app`, { waitUntil: 'networkidle' });
  await page.waitForSelector('text=Add account', { timeout: 25000 });
}

async function ensureVault(page) {
  await page.goto(`${BASE}/signup`, { waitUntil: 'networkidle' });
  await page.waitForSelector('#rd-auth-username', { timeout: 20000 });
  await clickEl(page, page.locator('#rd-auth-username'));
  await typeSlow(page, USER, 40);
  await clickEl(page, page.locator('#rd-auth-password'));
  await typeSlow(page, PIN, 80);
  await clickEl(page, page.locator('#rd-auth-confirm'));
  await typeSlow(page, PIN, 80);
  await clickEl(page, page.getByRole('button', { name: /Create vault/i }));
  await page.waitForURL(/\/(onboarding|app)/, { timeout: 30000 });
  if (page.url().includes('/onboarding')) {
    const skip = page.getByRole('button', { name: /Skip/i }).first();
    if (await skip.isVisible().catch(() => false)) {
      await clickEl(page, skip);
      await sleep(600);
    }
  }
  await page.evaluate(() => {
    localStorage.setItem('account-vault.onboarding.v1', '1');
  });
  await unlockIfNeeded(page);
}

async function seedSession(browser) {
  const context = await browser.newContext({
    viewport: { width: 1360, height: 860 },
    colorScheme: 'dark'
  });
  const page = await context.newPage();
  await page.addInitScript(CURSOR_INIT);
  await ensureVault(page);
  const state = await context.storageState();
  await context.close();
  return state;
}

async function main() {
  console.log(`Recording demos against ${BASE} as ${USER}`);
  const browser = await chromium.launch({
    headless: true,
    args: ['--disable-dev-shm-usage']
  });

  const storageState = await seedSession(browser);

  async function record(name, run) {
    const context = await browser.newContext({
      viewport: { width: 1360, height: 860 },
      deviceScaleFactor: 1.5,
      recordVideo: { dir: TMP_DIR, size: { width: 1360, height: 860 } },
      colorScheme: 'dark',
      storageState
    });
    const page = await context.newPage();
    await page.addInitScript(CURSOR_INIT);
    let failed = null;
    try {
      await unlockIfNeeded(page);
      await run(page);
      await sleep(900);
    } catch (err) {
      failed = err;
    }
    const video = page.video();
    await context.close();
    const rawPath = await video.path();
    const destWebm = join(OUT_DIR, `${name}.webm`);
    const destMp4 = join(OUT_DIR, `${name}.mp4`);
    if (existsSync(destWebm)) rmSync(destWebm);
    renameSync(rawPath, destWebm);
    const ff = spawnSync(
      'ffmpeg',
      [
        '-y',
        '-i',
        destWebm,
        '-vf',
        'scale=1360:-2',
        '-c:v',
        'libx264',
        '-pix_fmt',
        'yuv420p',
        '-crf',
        '26',
        '-preset',
        'fast',
        '-an',
        '-movflags',
        '+faststart',
        destMp4
      ],
      { encoding: 'utf8' }
    );
    if (ff.status !== 0) {
      console.error(ff.stderr.slice(-800));
      throw new Error(`ffmpeg failed for ${name}`);
    }
    rmSync(destWebm, { force: true });
    if (failed) throw failed;
    console.log(`✓ ${name}.mp4`);
  }

  // 1) Library + add account
  await record('library', async (page) => {
    await sleep(600);
    await clickEl(page, page.getByRole('button', { name: 'Add account' }));
    await page.waitForSelector('text=Game or platform');
    await sleep(400);
    const platform = page.getByLabel('Choose a game or platform');
    await clickEl(page, platform);
    await typeSlow(page, 'warframe', 70);
    await sleep(400);
    const warframe = page.getByRole('button', { name: /Warframe/i }).first();
    if (await warframe.isVisible().catch(() => false)) {
      await clickEl(page, warframe);
    } else {
      await page.keyboard.press('Enter');
    }
    await sleep(350);
    await clickEl(page, page.locator('#rd-form-email'));
    await typeSlow(page, 'hatch.wf@example.com', 45);
    await clickEl(page, page.locator('#rd-form-password'));
    await typeSlow(page, 'W8-vault-demo!', 50);
    await sleep(300);
    await clickEl(page, page.getByRole('button', { name: /Add to vault/i }));
    await sleep(1200);
    const card = page.getByText('Warframe').first();
    if (await card.isVisible().catch(() => false)) {
      await clickEl(page, card);
      await sleep(900);
    }
  });

  // 2) Temp mail
  await record('temp-mail', async (page) => {
    await page.goto(`${BASE}/app/temp-mail`, { waitUntil: 'networkidle' });
    await sleep(400);
    const newBtn = page.getByRole('button', { name: /New address/i }).first();
    await clickEl(page, newBtn);
    await sleep(1800);
    const refresh = page.getByRole('button', { name: /Refresh/i }).first();
    if (await refresh.isVisible().catch(() => false)) {
      await clickEl(page, refresh);
      await sleep(800);
    }
    await page.mouse.wheel(0, 200);
    await sleep(700);
  });

  // 3) MFA
  await record('mfa', async (page) => {
    await page.goto(`${BASE}/app/mfa`, { waitUntil: 'networkidle' });
    await sleep(400);
    const add = page.getByRole('button', { name: /^Add$|Add manually/i }).first();
    await clickEl(page, add);
    await sleep(500);
    await page.waitForSelector('text=Add authenticator');
    const issuer = page.getByPlaceholder('Google, Discord, Steam…');
    await clickEl(page, issuer);
    await typeSlow(page, 'Discord', 60);
    const account = page.getByPlaceholder('you@email.com');
    await clickEl(page, account);
    await typeSlow(page, 'hatch#4821', 50);
    const secret = page.getByPlaceholder('JBSWY3DPEHPK3PXP');
    await clickEl(page, secret);
    await typeSlow(page, 'JBSWY3DPEHPK3PXP', 40);
    await clickEl(page, page.getByRole('button', { name: /^Save$/i }));
    await sleep(1400);
    const code = page.locator('.font-mono').first();
    if (await code.isVisible().catch(() => false)) {
      await moveTo(page, code, 20);
      await sleep(1100);
    }
  });

  // 4) Notes
  await record('notes', async (page) => {
    await page.goto(`${BASE}/app/notes`, { waitUntil: 'networkidle' });
    await sleep(400);
    await clickEl(page, page.getByRole('button', { name: /New note/i }).first());
    await sleep(400);
    const title = page.getByPlaceholder(/title|heading/i).first();
    if (await title.isVisible().catch(() => false)) {
      await clickEl(page, title);
      await typeSlow(page, 'Season checklist', 55);
    }
    const body = page.locator('textarea').first();
    if (await body.isVisible().catch(() => false)) {
      await clickEl(page, body);
      await typeSlow(page, 'Renew Xbox · claim Epic rewards · rotate Steam email.', 35);
    }
    await sleep(900);
    // Pick a color chip if present
    const color = page.locator('button[style*="background"]').first();
    if (await color.isVisible().catch(() => false)) {
      await clickEl(page, color);
      await sleep(500);
    }
  });

  // 5) Burner
  await record('burner', async (page) => {
    await page.goto(`${BASE}/app/burner`, { waitUntil: 'networkidle' });
    await sleep(400);
    await clickEl(page, page.getByRole('button', { name: /Generate number/i }).first());
    await sleep(1400);
    const check = page.getByRole('button', { name: /Check SMS|Refresh/i }).first();
    if (await check.isVisible().catch(() => false)) {
      await clickEl(page, check);
      await sleep(1200);
    }
    const code = page.getByText(/\d{6}/).first();
    if (await code.isVisible().catch(() => false)) {
      await moveTo(page, code, 18);
      await sleep(900);
    }
  });

  // 6) Themes / appearance
  await record('themes', async (page) => {
    await page.goto(`${BASE}/app/settings`, { waitUntil: 'networkidle' });
    await sleep(400);
    const appearance = page.getByRole('button', { name: /Appearance/i }).first();
    if (await appearance.isVisible().catch(() => false)) {
      await clickEl(page, appearance);
      await sleep(600);
    }
    await page.waitForSelector('text=Quick themes');
    const presets = page.locator('section >> button').filter({ hasText: /Mint|Glass|Desk|Night|Soft/i });
    const presetCount = await presets.count();
    for (let i = 0; i < Math.min(presetCount, 3); i++) {
      await clickEl(page, presets.nth(i));
      await sleep(650);
    }
    const mint = page.getByRole('button', { name: /Mint/i }).first();
    if (await mint.isVisible().catch(() => false)) {
      await clickEl(page, mint);
      await sleep(500);
    }
    await page.mouse.wheel(0, 280);
    await sleep(500);
    const glass = page.getByRole('button', { name: /^Glass$/i }).first();
    if (await glass.isVisible().catch(() => false)) {
      await clickEl(page, glass);
      await sleep(700);
    }
    await sleep(800);
  });

  await browser.close();

  // Clean leftover webms in tmp
  for (const f of readdirSync(TMP_DIR)) {
    if (f.endsWith('.webm')) rmSync(join(TMP_DIR, f), { force: true });
  }

  console.log('\nDemos written to static/demos/:');
  for (const f of readdirSync(OUT_DIR).filter((x) => x.endsWith('.mp4'))) {
    console.log(' -', f);
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
