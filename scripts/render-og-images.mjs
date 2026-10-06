/**
 * Render the 1200×630 link-preview images in static/og/ (Discord, X,
 * iMessage, Reddit, Slack). Run after changing a headline or the brand:
 *
 *   node scripts/render-og-images.mjs
 *
 * Uses Playwright from devDependencies. Output is committed; the build does
 * not run this.
 */
import { mkdirSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const out = join(root, 'static', 'og');
mkdirSync(out, { recursive: true });

const MIME = { png: 'image/png', woff2: 'font/woff2' };
const asset = (p) => `data:${MIME[p.split('.').pop()]};base64,${readFileSync(join(root, 'static', p)).toString('base64')}`;

const css = `
@font-face { font-family: Inter; src: url('${asset('fonts/Inter-Variable-latin.woff2')}') format('woff2'); font-weight: 100 900; }
@font-face { font-family: Mono; src: url('${asset('fonts/GeistMono-Variable.woff2')}') format('woff2'); font-weight: 100 900; }
* { box-sizing: border-box; margin: 0; }
body { width: 1200px; height: 630px; overflow: hidden; position: relative; font-family: Inter, sans-serif; color: #f3faee;
  background: radial-gradient(800px 560px at 88% 0%, rgba(55,187,61,.30), transparent 62%),
    radial-gradient(600px 500px at 0% 100%, rgba(55,187,61,.12), transparent 60%), #040b01; }
.brand { position: absolute; top: 48px; left: 64px; display: flex; align-items: center; gap: 14px; font-weight: 700; font-size: 30px; letter-spacing: -.03em; }
.brand img { width: 48px; height: 48px; border-radius: 12px; }
.main { position: absolute; left: 64px; top: 128px; width: 760px; }
.kicker { font-size: 21px; font-weight: 600; letter-spacing: .14em; text-transform: uppercase; color: #7fdc84; }
h1 { margin-top: 16px; font-size: 66px; line-height: 1; font-weight: 800; letter-spacing: -.05em; }
h1 em { font-style: normal; color: #37bb3d; }
.sub { margin-top: 18px; font-size: 25px; line-height: 1.35; color: #b9c9ae; max-width: 700px; }
.row { margin-top: 26px; display: flex; flex-wrap: wrap; gap: 12px; max-width: 720px; }
.chip { display: inline-flex; align-items: center; height: 48px; padding: 0 20px; border-radius: 999px; font-family: Mono, monospace; font-weight: 600; font-size: 23px; background: rgba(55,187,61,.14); border: 2px solid rgba(55,187,61,.45); color: #eaffe6; }
.panel { margin-top: 26px; display: inline-flex; flex-direction: column; gap: 12px; padding: 22px 28px; border-radius: 24px; background: rgba(252,255,247,.06); border: 2px solid rgba(213,224,198,.16); }
.mono { font-family: Mono, monospace; font-weight: 700; }
.bar { display: grid; grid-template-columns: repeat(5, 70px); gap: 8px; }
.bar span { height: 10px; border-radius: 99px; background: rgba(213,224,198,.18); }
.foot { position: absolute; left: 64px; bottom: 44px; font-size: 26px; font-weight: 700; letter-spacing: -.02em; color: #f3faee; }
.foot b { color: #37bb3d; }
.mascot { position: absolute; right: -30px; bottom: -6px; width: 430px; filter: drop-shadow(0 26px 50px rgba(0,0,0,.55)); }
`;

const bar = (filled, color) =>
  `<div class="bar">${Array.from({ length: 5 }, (_, i) => `<span style="${i < filled ? `background:${color}` : ''}"></span>`).join('')}</div>`;
const chips = (names) => `<div class="row">${names.map((n) => `<span class="chip">${n}</span>`).join('')}</div>`;

/** @type {Record<string, { kicker: string, title: string, body: string, foot?: string }>} */
const images = {
  loginscout: {
    kicker: 'Account Login Vault',
    title: 'Your accounts.<br><em>One private vault.</em>',
    body: `<p class="sub">Email, social, work, and gaming logins with their passwords, 2FA codes, and recovery notes. Free for 5 accounts.</p>`
  },
  'free-tools': {
    kicker: 'Free · no signup',
    title: 'Free tools for<br>your <em>game accounts</em>',
    body: chips(['AI gamertags', 'Password generator', 'Crack-time checker', '2FA codes', 'Temp inbox'])
  },
  'password-generator': {
    kicker: 'Free password generator',
    title: 'Strong passwords<br>in <em>one click</em>',
    body: `<div class="panel"><span class="mono" style="font-size:34px">q7#Vt!2mLz9@Rw4e</span>${bar(5, '#37bb3d')}<span style="font-size:21px;color:#b9c9ae">Very strong · 12, 16, or 20 characters · passphrases</span></div>`
  },
  'password-strength-checker': {
    kicker: 'Password strength checker',
    title: 'How long to crack<br><em>your password?</em>',
    body: `<div class="panel"><span class="mono" style="font-size:34px">Summer2024!</span>${bar(1, '#e5484d')}<span style="font-size:40px;font-weight:800;color:#ff6b6b;letter-spacing:-.03em">Instantly.</span><span style="font-size:21px;color:#b9c9ae">Found in 3,614 data breaches</span></div>`
  },
  '2fa-code-generator': {
    kicker: '2FA code generator',
    title: 'Get your <em>2FA code</em><br>from a setup key',
    body: `<div class="panel"><span class="mono" style="font-size:64px;letter-spacing:.06em">640 301</span><div style="width:380px;height:10px;border-radius:99px;background:rgba(213,224,198,.18)"><div style="width:62%;height:100%;border-radius:99px;background:#37bb3d"></div></div><span style="font-size:21px;color:#b9c9ae">Runs in your browser · never stores your key</span></div>`
  },
  'username-generator': {
    kicker: 'AI username generator',
    title: 'Describe a vibe.<br><em>Get names that fit.</em>',
    body: chips(['FrostScope', 'TeaFroggy', 'NeonPulse', 'RamenShinobi', 'MoonMeow']) +
      `<p class="sub" style="font-size:22px">Roblox · Fortnite · Xbox · PSN · Discord · Minecraft</p>`
  },
  'roblox-username-generator': {
    kicker: 'Roblox username generator',
    title: 'Roblox names that<br><em>follow the rules</em>',
    body: chips(['CozyBunny', 'MochiFrog', 'Petal_Dewdrop', 'TeaFroggy', 'Zahe']) +
      `<p class="sub" style="font-size:22px">AI or instant ideas · 3–20 characters · one underscore</p>`
  },
  'fortnite-name-generator': {
    kicker: 'Fortnite name generator',
    title: 'Sweaty Fortnite names,<br><em>made by AI</em>',
    body: chips(['FrostScope', 'SilentChill', 'ArcticShot', 'IceVision', 'ColdSight']) +
      `<p class="sub" style="font-size:22px">Fits Epic’s 3–16 character display name rule</p>`
  },
  'gamertag-generator': {
    kicker: 'AI gamertag generator',
    title: 'Xbox and PS5<br><em>gamertags that fit</em>',
    body: chips(['PixelKing', 'RetroDash', 'ArcadeAce', 'NeonPulse', 'BitRunner']) +
      `<p class="sub" style="font-size:22px">Up to 12 characters on Xbox · 3–16 on PlayStation</p>`
  },
  'discord-username-generator': {
    kicker: 'Discord username generator',
    title: 'Discord handles<br>that <em>fit the rules</em>',
    body: chips(['cozy.frog', 'tea_gremlin', 'neon.pulse', 'softbytes', 'late.night']) +
      `<p class="sub" style="font-size:22px">Unique usernames · 2–32 lowercase · not a display name</p>`
  },
  'minecraft-username-generator': {
    kicker: 'Minecraft username generator',
    title: 'Java names that<br><em>fit 3–16 characters</em>',
    body: chips(['FrostScope', 'RedstoneGoblin', 'CottageBee', 'NetherOtter', 'OakHermit']) +
      `<p class="sub" style="font-size:22px">Java Edition rules · Bedrock uses an Xbox gamertag</p>`
  }
};

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 1 });
for (const [name, image] of Object.entries(images)) {
  if (process.argv[2] && process.argv[2] !== name) continue;
  await page.setContent(
    `<!doctype html><html><head><meta charset="utf-8"><style>${css}</style></head><body>
      <div class="brand"><img src="${asset('login-scout-mark.png')}" alt="">LoginScout</div>
      <div class="main"><p class="kicker">${image.kicker}</p><h1>${image.title}</h1>${image.body}</div>
      <img class="mascot" src="${asset('raccoon-scout.png')}" alt="">
      <p class="foot"><b>loginscout.com</b>${image.foot ? ` · ${image.foot}` : ''}</p>
    </body></html>`,
    { waitUntil: 'load' }
  );
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path: join(out, `${name}.jpg`), type: 'jpeg', quality: 86 });
  console.log(`static/og/${name}.jpg`);
}
await browser.close();
