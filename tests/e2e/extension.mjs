/**
 * End-to-end test for the browser extension against a local LoginScout.
 *
 * Loads the extension in Chromium, signs in to fresh test vaults (one username
 * + PIN, one signed-in "Google" session), and walks real flows on stand-in copies
 * of discord.com, accounts.google.com, roblox.com and twitch.tv. Those pages
 * are served by Playwright, so nothing is sent to the real sites, and
 * production LoginScout is never touched.
 *
 * Needs the local stack running (API on 8788, Vite on 5173):
 *   npx wrangler pages dev static --ip 127.0.0.1 --port 8788
 *   npm run dev:vite
 * Then:
 *   node tests/e2e/extension.mjs            (screenshots go to $TMP/loginscout-extension-e2e)
 */
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
import { authHashFor, base64ToBytes, decryptVault, deriveVaultKey, encryptVault } from '../../src/app/crypto.js';
import { normalizeAccount, normalizeVaultPayload } from '../../src/app/accounts.js';
import { createSessionCookie } from '../../functions/_shared/auth.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const BASE = process.env.EXT_E2E_BASE || 'http://127.0.0.1:5173';
const SHOTS = process.env.EXT_E2E_SHOTS || path.join(os.tmpdir(), 'loginscout-extension-e2e');
const EXTENSION = path.join(ROOT, 'extension', 'dist');
const suffix = Math.random().toString(36).slice(2, 8);

fs.mkdirSync(SHOTS, { recursive: true });

function devVars() {
  const vars = {};
  const file = path.join(ROOT, '.dev.vars');
  if (!fs.existsSync(file)) return vars;
  for (const line of fs.readFileSync(file, 'utf8').split(/\r?\n/)) {
    const match = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
    if (match) vars[match[1]] = match[2].replace(/^["']|["']$/g, '');
  }
  return vars;
}
const VARS = devVars();

/* ---------- LoginScout API helpers (same crypto as the web app) ---------- */

async function post(pathname, body, cookie = '') {
  const response = await fetch(`${BASE}${pathname}`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', ...(cookie ? { cookie: `av_session=${encodeURIComponent(cookie)}` } : {}) },
    body: JSON.stringify(body)
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(`${pathname} ${body.action || ''} → ${response.status} ${data.error || ''}`);
  return data;
}

async function createPinVault(username, pin, accounts) {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const key = await deriveVaultKey(pin, salt);
  const vault = await encryptVault(normalizeVaultPayload({ accounts, profile: { displayName: 'E2E' } }), key, salt, 'pin');
  await post('/api/vault', { action: 'register', username, authHash: await authHashFor(username, pin), vault, accountCount: accounts.length });
}

async function readPinVault(username, pin) {
  const { vault } = await post('/api/vault', { action: 'login', username, authHash: await authHashFor(username, pin) });
  return decryptVault(vault, await deriveVaultKey(pin, base64ToBytes(vault.salt)));
}

async function googleKey(cookie) {
  const { key } = await post('/api/vault', { action: 'googleKey' }, cookie);
  return crypto.subtle.importKey('raw', base64ToBytes(key), { name: 'AES-GCM' }, false, ['encrypt', 'decrypt']);
}

async function createGoogleVault(cookie) {
  const vault = await encryptVault(normalizeVaultPayload({ accounts: [], profile: {} }), await googleKey(cookie), crypto.getRandomValues(new Uint8Array(16)), 'google');
  await post('/api/vault', { action: 'register', vault, accountCount: 0 }, cookie);
}

async function readGoogleVault(cookie) {
  const { vault } = await post('/api/vault', { action: 'login' }, cookie);
  return decryptVault(vault, await googleKey(cookie));
}

/** Runs SQL on the local D1 database (no shell, so quotes survive on Windows). */
function d1(sql) {
  const wrangler = path.join(ROOT, 'node_modules', 'wrangler', 'bin', 'wrangler.js');
  execFileSync(process.execPath, [wrangler, 'd1', 'execute', 'account-vault-db', '--local', '--command', sql], { cwd: ROOT, stdio: 'ignore' });
}

/* ---------- stand-in websites ---------- */

const page = (title, body) =>
  `<!doctype html><html><head><meta charset="utf-8"><title>${title}</title><style>
  body{font:15px system-ui;margin:0;background:#313338;color:#f2f3f5;display:grid;place-items:center;min-height:100vh}
  .card{background:#2b2d31;padding:32px;border-radius:8px;width:420px;display:grid;gap:14px}
  label{display:grid;gap:6px;font-size:12px;text-transform:uppercase;color:#b5bac1;font-weight:700}
  input{height:40px;border-radius:4px;border:0;background:#1e1f22;color:#fff;padding:0 10px;font-size:15px}
  button{height:44px;border-radius:4px;border:0;background:#5865f2;color:#fff;font-size:15px;font-weight:600}
  </style></head><body>${body}</body></html>`;

const SITES = {
  'https://discord.com/login': page(
    'Discord',
    `<form class="card" id="f"><h2>Welcome back!</h2>
      <label>Email or phone number<input name="email" type="text" autocomplete="username"></label>
      <label>Password<input name="password" type="password" autocomplete="current-password"></label>
      <button type="submit">Log In</button></form>
     <script>f.addEventListener('submit', (e) => { e.preventDefault(); f.password.value = ''; setTimeout(() => location.href = '/channels/@me', 200); });</script>`
  ),
  'https://discord.com/channels/@me': page('Discord', '<div class="card"><h2>Friends</h2><p>You are in.</p></div>'),
  'https://accounts.google.com/signin': page(
    'Sign in - Google Accounts',
    `<div class="card" id="app"><h2>Sign in</h2>
      <input type="email" id="identifierId" autocomplete="username" aria-label="Email or phone">
      <button type="button" id="next">Next</button></div>
     <script>
      next.onclick = () => {
        const email = identifierId.value;
        app.innerHTML = '<h2>Welcome</h2><div id="who"></div><input type="password" name="Passwd" aria-label="Enter your password"><button type="button" id="next2">Next</button>';
        who.textContent = email;
        next2.onclick = () => setTimeout(() => location.href = 'https://myaccount.google.com/', 150);
      };
     </script>`
  ),
  'https://myaccount.google.com/': page('Google Account', '<div class="card"><h2>Welcome to your Google Account</h2></div>'),
  'https://www.roblox.com/login': page(
    'Roblox',
    `<div class="card"><h2>Login to Roblox</h2>
      <input id="login-username" placeholder="Username/Email/Phone">
      <input id="login-password" type="password" placeholder="Password">
      <div><button id="login-button" type="button" style="width:100%">Log In</button></div></div>
     <script>document.getElementById('login-button').onclick = () => setTimeout(() => location.href = '/home', 150);</script>`
  ),
  'https://www.roblox.com/home': page('Roblox', '<div class="card"><h2>Home</h2></div>'),
  'https://www.twitch.tv/signup': page(
    'Twitch',
    `<form class="card" id="s"><h2>Join Twitch today</h2>
      <label>Username<input id="signup-username" autocomplete="username" maxlength="25"></label>
      <label>Password<input id="password-input" type="password" autocomplete="new-password"></label>
      <label>Confirm password<input id="password-input-confirmation" type="password" autocomplete="new-password"></label>
      <label>Date of birth<input name="birthday" placeholder="MM/DD/YYYY"></label>
      <label>Email<input id="email-input" type="email" autocomplete="email"></label>
      <button type="submit">Sign Up</button></form>
     <script>s.addEventListener('submit', (e) => { e.preventDefault(); setTimeout(() => location.href = '/verify', 200); });</script>`
  ),
  'https://www.twitch.tv/verify': page(
    'Twitch',
    `<form class="card"><h2>Verify your email</h2><p>Enter the 6-digit code we sent you.</p>
      <label>Verification code<input id="code" autocomplete="one-time-code" inputmode="numeric"></label>
      <button type="submit">Submit</button></form>`
  )
};

/* ---------- harness ---------- */

let passed = 0;
let activeContext = null;
async function step(name, run) {
  process.stdout.write(`• ${name} … `);
  try {
    await run();
    passed += 1;
    console.log('ok');
  } catch (error) {
    console.log('FAILED');
    for (const [index, open] of (activeContext?.pages() || []).entries()) {
      const text = await open.locator('body').innerText().catch(() => '');
      console.log(`  [page ${index}] ${open.url()}
    ${text.replace(/\s+/g, ' ').slice(0, 300)}`);
      await open.screenshot({ path: path.join(SHOTS, `fail-${index}.png`) }).catch(() => undefined);
    }
    throw error;
  }
}

async function main() {
  const reachable = await fetch(`${BASE}/api/auth/session`).then((r) => r.ok).catch(() => false);
  if (!reachable) throw new Error(`Local LoginScout is not running at ${BASE}. See the top of this file.`);

  execFileSync(process.execPath, [path.join(ROOT, 'scripts', 'build-extension.mjs'), `--api=${BASE}`], { cwd: ROOT, stdio: 'ignore' });

  const pinUser = `ext-e2e-${suffix}`;
  const pin = '4826';
  await createPinVault(pinUser, pin, [normalizeAccount({ gameName: 'Steam', username: 'gaben', password: 'hl3-confirmed' })]);

  const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'ls-ext-profile-'));
  const context = await chromium.launchPersistentContext(profile, {
    channel: 'chromium',
    headless: process.env.EXT_E2E_HEADED ? false : true,
    viewport: { width: 1100, height: 720 },
    colorScheme: 'light',
    args: [`--disable-extensions-except=${EXTENSION}`, `--load-extension=${EXTENSION}`]
  });
  await context.route(/^https:\/\/(discord\.com|accounts\.google\.com|myaccount\.google\.com|www\.roblox\.com|www\.twitch\.tv)\//, (route) => {
    const url = route.request().url().split('?')[0];
    const html = SITES[url];
    return html ? route.fulfill({ status: 200, contentType: 'text/html', body: html }) : route.fulfill({ status: 404, body: 'not here' });
  });

  activeContext = context;
  const worker = context.serviceWorkers()[0] || (await context.waitForEvent('serviceworker'));
  worker.on('console', (message) => {
    if (message.type() === 'error' || process.env.EXT_E2E_VERBOSE) console.log(`  [worker] ${message.text()}`);
  });
  const extensionId = new URL(worker.url()).host;

  const tabIdFor = async (prefix) =>
    worker.evaluate(async (start) => (await chrome.tabs.query({})).find((tab) => tab.url?.startsWith(start))?.id, prefix);

  async function popup(siteUrl) {
    const tabId = siteUrl ? await tabIdFor(siteUrl) : '';
    const view = await context.newPage();
    await view.setViewportSize({ width: 360, height: 600 });
    await view.goto(`chrome-extension://${extensionId}/popup.html${tabId ? `?tab=${tabId}` : ''}`);
    await view.locator('main > *:not(.loading)').first().waitFor();
    return view;
  }

  // Let the toast or menu finish animating in first.
  const shot = async (target, name) => {
    await target.waitForTimeout(450);
    await target.screenshot({ path: path.join(SHOTS, `${name}.png`) });
  };
  const popupShot = async (view, name) => {
    const height = await view.evaluate(() => document.querySelector('main').getBoundingClientRect().height);
    await view.screenshot({ path: path.join(SHOTS, `${name}.png`), clip: { x: 0, y: 0, width: 360, height: Math.ceil(height) } });
  };
  const hasValue = async (locator, value) => {
    for (let i = 0; i < 50 && (await locator.inputValue()) !== value; i += 1) await locator.page().waitForTimeout(100);
    assert.equal(await locator.inputValue(), value);
  };
  const toast = (site) => site.locator('loginscout-ui .toast');
  // "Saved" for this login, not an earlier one still on screen after a redirect.
  const savedToast = (site, detail) =>
    toast(site).filter({ has: site.getByText('Saved to LoginScout', { exact: true }) }).filter({ hasText: detail });
  const menu = (site) => site.locator('loginscout-ui .menu');

  const site = await context.newPage();

  /* ----- username + PIN vault ----- */

  await step('popup starts signed out', async () => {
    await site.goto('https://discord.com/login');
    const view = await popup('https://discord.com/');
    await view.getByText('Continue on LoginScout').waitFor();
    await popupShot(view, '01-popup-signed-out');
    await view.locator('#username').fill(pinUser);
    await view.locator('#pin').fill(pin);
    await view.getByText('No saved logins here yet').waitFor();
    await popupShot(view, '02-popup-unlocked-empty');
    await view.close();
  });

  await step('signing in to Discord saves the login right away', async () => {
    await site.reload();
    await site.locator('input[name=email]').fill('scout.tester@example.com');
    await site.locator('input[name=password]').fill('Disc0rd-pass!');
    await site.getByRole('button', { name: 'Log In' }).click();
    await site.waitForURL('https://discord.com/channels/@me');
    await savedToast(site, 'scout.tester@example.com').waitFor({ timeout: 10_000 });
    await shot(site, '03-saved-toast-after-redirect');
    await toast(site).locator('.close').click();
    const vault = await readPinVault(pinUser, pin);
    const discord = vault.accounts.find((account) => account.gameName === 'Discord');
    assert.ok(discord, 'Discord login is in the vault');
    assert.equal(discord.loginEmail, 'scout.tester@example.com');
    assert.equal(discord.password, 'Disc0rd-pass!');
    assert.equal(vault.accounts.length, 2);
  });

  await step('the saved login is offered and filled on the next visit', async () => {
    await site.goto('https://discord.com/login');
    await site.locator('input[name=email]').click();
    await menu(site).getByText('scout.tester@example.com').waitFor({ timeout: 8000 });
    await shot(site, '04-fill-menu');
    await menu(site).getByText('scout.tester@example.com').click();
    await hasValue(site.locator('input[name=email]'), 'scout.tester@example.com');
    await hasValue(site.locator('input[name=password]'), 'Disc0rd-pass!');
  });

  await step('the same login again changes nothing', async () => {
    await site.getByRole('button', { name: 'Log In' }).click();
    await site.waitForURL('https://discord.com/channels/@me');
    await site.waitForTimeout(2000);
    assert.equal(await toast(site).count(), 0);
    assert.equal((await readPinVault(pinUser, pin)).accounts.length, 2);
  });

  await step('a new password updates the login, and Undo puts it back', async () => {
    await site.goto('https://discord.com/login');
    await site.locator('input[name=email]').fill('scout.tester@example.com');
    await site.locator('input[name=password]').fill('Brand-new-pass-2');
    await site.locator('input[name=password]').press('Enter');
    await site.waitForURL('https://discord.com/channels/@me');
    await toast(site).getByText('Password updated in LoginScout').waitFor({ timeout: 10_000 });
    assert.equal((await readPinVault(pinUser, pin)).accounts.find((a) => a.gameName === 'Discord').password, 'Brand-new-pass-2');
    await toast(site).getByRole('button', { name: 'Undo' }).click();
    await toast(site).getByText('Change undone').waitFor({ timeout: 10_000 });
    assert.equal((await readPinVault(pinUser, pin)).accounts.find((a) => a.gameName === 'Discord').password, 'Disc0rd-pass!');
  });

  await step('two-step Google sign-in is saved as one login', async () => {
    await site.goto('https://accounts.google.com/signin');
    await site.locator('#identifierId').fill('scout.tester@gmail.com');
    await site.getByRole('button', { name: 'Next' }).click();
    await site.locator('input[name=Passwd]').fill('G00gle-secret');
    await site.getByRole('button', { name: 'Next' }).click();
    await site.waitForURL('https://myaccount.google.com/');
    await savedToast(site, 'scout.tester@gmail.com').waitFor({ timeout: 10_000 });
    const google = (await readPinVault(pinUser, pin)).accounts.find((a) => a.loginEmail === 'scout.tester@gmail.com');
    assert.ok(google, 'Google login is in the vault');
    assert.equal(google.password, 'G00gle-secret');
  });

  await step('two-step fill: pick the login, press Next, the password fills itself', async () => {
    await site.goto('https://accounts.google.com/signin');
    await site.locator('#identifierId').click();
    await menu(site).getByText('scout.tester@gmail.com').click();
    await hasValue(site.locator('#identifierId'), 'scout.tester@gmail.com');
    await site.getByRole('button', { name: 'Next' }).click();
    await site.waitForFunction(() => document.querySelector('input[name=Passwd]')?.value === 'G00gle-secret', null, { timeout: 5000 });
  });

  await step('a page without a <form> (Roblox) still saves', async () => {
    await site.goto('https://www.roblox.com/login');
    await site.locator('#login-username').fill('BuilderScout');
    await site.locator('#login-password').fill('R0blox-pass');
    await site.locator('#login-button').click();
    await site.waitForURL('https://www.roblox.com/home');
    await savedToast(site, 'BuilderScout').waitFor({ timeout: 10_000 });
    const roblox = (await readPinVault(pinUser, pin)).accounts.find((a) => a.gameName === 'Roblox');
    assert.equal(roblox?.username, 'BuilderScout');
  });

  await step('a page that clicks its own login button by script saves nothing', async () => {
    await site.goto('https://www.roblox.com/login');
    const before = (await readPinVault(pinUser, pin)).accounts.length;
    await site.evaluate(() => {
      document.getElementById('login-username').value = 'ScriptedScout';
      document.getElementById('login-password').value = 'not-a-person';
      document.getElementById('login-button').click();
    });
    await site.waitForURL('https://www.roblox.com/home');
    await site.waitForTimeout(2000);
    assert.equal(await toast(site).getByText('ScriptedScout').count(), 0);
    assert.equal((await readPinVault(pinUser, pin)).accounts.length, before);
  });

  let generatedName = '';
  await step('create a new Twitch account: generated, filled and saved before submitting', async () => {
    await site.goto('https://www.twitch.tv/signup');
    await site.locator('#signup-username').click();
    await menu(site).getByText('Create a new login').waitFor({ timeout: 8000 });
    await shot(site, '05-signup-menu');
    await menu(site).getByText('Create a new login').click();
    await toast(site).getByText('New login saved to LoginScout').waitFor({ timeout: 10_000 });
    generatedName = await site.locator('#signup-username').inputValue();
    const password = await site.locator('#password-input').inputValue();
    assert.ok(generatedName.length >= 3 && generatedName.length <= 25, generatedName);
    assert.ok(password.length >= 16, 'strong password');
    await hasValue(site.locator('#password-input-confirmation'), password);
    assert.equal(await site.locator('input[name=birthday]').inputValue(), '', 'birthday left alone');
    await shot(site, '06-signup-filled');
    const saved = (await readPinVault(pinUser, pin)).accounts.find((a) => a.gameName === 'Twitch');
    assert.equal(saved?.username, generatedName);
    assert.equal(saved?.password, password);

    // Free PIN vault: no LoginScout inbox, so the user types their own email.
    await hasValue(site.locator('#email-input'), '');
    await site.locator('#email-input').fill('scout.tester@example.com');
    await site.locator('input[name=birthday]').fill('01/01/2000');
    await site.getByRole('button', { name: 'Sign Up' }).click();
    await site.waitForURL('https://www.twitch.tv/verify');
    await savedToast(site, generatedName).waitFor({ timeout: 10_000 });
    const twitch = (await readPinVault(pinUser, pin)).accounts.filter((a) => a.gameName === 'Twitch');
    assert.equal(twitch.length, 1, 'no duplicate');
    assert.equal(twitch[0].loginEmail, 'scout.tester@example.com');
  });

  await step('popup lists the logins for the page and fills from there', async () => {
    await site.goto('https://discord.com/login');
    const view = await popup('https://discord.com/');
    await view.getByText('scout.tester@example.com').waitFor();
    await popupShot(view, '07-popup-site-logins');
    await view.locator('.row.match .fill').first().click();
    await site.waitForFunction(() => document.querySelector('input[name=password]')?.value === 'Disc0rd-pass!', null, { timeout: 5000 });
    if (!view.isClosed()) await view.close();
  });

  await step('a full Free vault says so (5 logins), then Premium has room', async () => {
    await site.goto('https://www.roblox.com/login');
    await site.locator('#login-username').fill('FullScout');
    await site.locator('#login-password').fill('Full-pass-1');
    await site.locator('#login-button').click();
    await site.waitForURL('https://www.roblox.com/home');
    await toast(site).getByText('Your vault is full').waitFor({ timeout: 10_000 });
    await shot(site, '08-vault-full');
    assert.equal((await readPinVault(pinUser, pin)).accounts.length, 5);
    await toast(site).locator('.close').click();
    const now = new Date().toISOString();
    d1(`INSERT OR REPLACE INTO vault_subscriptions (user_id, plan, status, current_period_end, cancel_at_period_end, updated_at) VALUES ('${pinUser}', 'premium', 'active', 4102444800, 0, '${now}')`);
  });

  await step('"ask first" mode asks, then saves on Save', async () => {
    const view = await popup('https://discord.com/');
    await view.locator('#autosave').uncheck();
    await view.waitForTimeout(300);
    await view.close();
    await site.goto('https://www.roblox.com/login');
    await site.locator('#login-username').fill('AltScout');
    await site.locator('#login-password').fill('Alt-pass-9');
    await site.locator('#login-button').click();
    await site.waitForURL('https://www.roblox.com/home');
    await toast(site).getByText('Save this login to LoginScout?').waitFor({ timeout: 10_000 });
    await shot(site, '09-ask-first');
    assert.equal((await readPinVault(pinUser, pin)).accounts.filter((a) => a.gameName === 'Roblox').length, 1);
    await toast(site).getByRole('button', { name: 'Save' }).click();
    await savedToast(site, 'AltScout').waitFor({ timeout: 10_000 });
    assert.equal((await readPinVault(pinUser, pin)).accounts.filter((a) => a.gameName === 'Roblox').length, 2);
    const back = await popup('https://www.roblox.com/');
    await back.locator('#autosave').check();
    await back.waitForTimeout(300);
    await back.close();
  });

  await step('while locked, a login waits and is saved once unlocked', async () => {
    let view = await popup();
    await view.locator('#who').click();
    await view.locator('#lock').click();
    await view.getByText('Unlock LoginScout').waitFor();
    await view.close();
    await site.goto('https://discord.com/login');
    await site.locator('input[name=email]').fill('second.scout@example.com');
    await site.locator('input[name=password]').fill('Second-pass-3');
    await site.getByRole('button', { name: 'Log In' }).click();
    await site.waitForURL('https://discord.com/channels/@me');
    await toast(site).getByText('Connect LoginScout to save this login').waitFor({ timeout: 10_000 });
    await shot(site, '10-connect-toast');
    view = await popup('https://discord.com/');
    await view.locator('#pin').fill(pin);
    await view.locator('.top').waitFor();
    await view.close();
    await savedToast(site, 'second.scout@example.com').waitFor({ timeout: 10_000 });
    assert.ok((await readPinVault(pinUser, pin)).accounts.find((a) => a.loginEmail === 'second.scout@example.com'));
  });

  await step('opening the vault on loginscout.com connects the extension by itself', async () => {
    const view = await popup();
    await view.locator('#who').click();
    await view.locator('#disconnect').click();
    await view.getByText('Continue on LoginScout').waitFor();
    await view.close();
    const app = await context.newPage();
    await app.goto(`${BASE}/about`);
    // What the web app stores while a PIN vault is open.
    await app.evaluate(([user, code]) => {
      localStorage.setItem('account-vault.username.v1', user);
      sessionStorage.setItem('account-vault.session-pin.v1', code);
    }, [pinUser, pin]);
    await app.waitForTimeout(3500);
    const after = await popup();
    await after.locator('.top').waitFor({ timeout: 8000 });
    assert.equal(await after.locator('#who span').textContent(), pinUser);
    await after.close();
    await app.close();
  });

  /* ----- signed in on loginscout.com (Google session) ----- */

  const email = `ext-e2e-${suffix}@example.com`;
  const cookie = await createSessionCookie(email, VARS.SESSION_SECRET, { provider: 'google', name: 'E2E Tester' });
  await createGoogleVault(cookie);

  await step('signed in on loginscout.com: connects with no setup', async () => {
    const view = await popup();
    await view.locator('#who').click();
    await view.locator('#disconnect').click();
    await view.getByText('Continue on LoginScout').waitFor();
    await context.addCookies([
      { name: 'av_session', value: encodeURIComponent(cookie), domain: '127.0.0.1', path: '/', httpOnly: true, secure: true, sameSite: 'Lax' }
    ]);
    await view.reload();
    await view.locator('.top').waitFor({ timeout: 8000 });
    assert.equal(await view.locator('#who span').textContent(), email);
    await view.close();
  });

  await step('Google-session vault saves logins too', async () => {
    await site.goto('https://discord.com/login');
    await site.locator('input[name=email]').fill('google.user@example.com');
    await site.locator('input[name=password]').fill('From-google-vault');
    await site.getByRole('button', { name: 'Log In' }).click();
    await site.waitForURL('https://discord.com/channels/@me');
    await savedToast(site, 'google.user@example.com').waitFor({ timeout: 10_000 });
    const vault = await readGoogleVault(cookie);
    assert.equal(vault.accounts.length, 1);
    assert.equal(vault.accounts[0].password, 'From-google-vault');
  });

  await step('Premium: new account gets a LoginScout inbox, and the code fills itself', async () => {
    const now = new Date().toISOString();
    d1(`INSERT OR REPLACE INTO vault_subscriptions (user_id, plan, status, current_period_end, cancel_at_period_end, updated_at) VALUES ('${email}', 'premium', 'active', 4102444800, 0, '${now}')`);
    await site.goto('https://www.twitch.tv/signup');
    await site.locator('#signup-username').click();
    await menu(site).getByText('Create a new login').click();
    await toast(site).getByText('New login saved to LoginScout').waitFor({ timeout: 15_000 });
    const inbox = await site.locator('#email-input').inputValue();
    assert.match(inbox, /@/, 'inbox address filled');
    await shot(site, '11-premium-inbox-filled');
    await site.getByRole('button', { name: 'Sign Up' }).click();
    await site.waitForURL('https://www.twitch.tv/verify');

    const ingest = await fetch(`${BASE}/api/mail/ingest`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', authorization: `Bearer ${VARS.MAIL_INGEST_SECRET}` },
      body: JSON.stringify({ to: inbox, from: 'no-reply@twitch.tv', subject: '482913 is your Twitch verification code', text: 'Your Twitch code is 482913.' })
    });
    assert.equal(ingest.status, 200, `local mail ingest accepted the test email (${inbox}): ${await ingest.text()}`);
    await site.waitForFunction(() => document.querySelector('#code')?.value === '482913', null, { timeout: 20_000 });
    await toast(site).getByText('Twitch code filled in').waitFor({ timeout: 5000 });
    await shot(site, '12-code-filled');
    const twitch = (await readGoogleVault(cookie)).accounts.find((a) => a.gameName === 'Twitch');
    assert.equal(twitch?.loginEmail, inbox);
  });

  await context.close();
  console.log(`\n${passed} checks passed. Screenshots: ${SHOTS}`);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
