/**
 * Critical smoke test for LoginScout.
 *
 * Verifies the public shell still loads and the shared Button on:click contract
 * still opens the Add Account UI. Does not sign in with Google or touch
 * production vault data.
 *
 * Usage:
 *   npm run test:smoke
 *
 * Optional:
 *   SMOKE_BASE_URL=http://127.0.0.1:4173 npm run test:smoke
 */
import { spawn } from 'node:child_process';
import { existsSync } from 'node:fs';
import { createServer } from 'node:net';
import { dirname, join } from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const DEFAULT_PORT = 4173;

function canListen(port) {
  return new Promise((resolve) => {
    const server = createServer();
    server.once('error', () => resolve(false));
    server.once('listening', () => {
      server.close(() => resolve(true));
    });
    server.listen(port, '127.0.0.1');
  });
}

async function urlReachable(url) {
  try {
    const response = await fetch(url, { redirect: 'manual' });
    return response.status > 0 && response.status < 500;
  } catch {
    return false;
  }
}

async function waitForUrl(url, timeoutMs = 60_000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    if (await urlReachable(url)) return true;
    await delay(300);
  }
  return false;
}

async function startPreview() {
  const distIndex = join(ROOT, 'dist', 'index.html');
  if (!existsSync(distIndex)) {
    throw new Error(
      'Smoke browser tests need a built site. Run `npm run build` first, or set SMOKE_BASE_URL to a running app.'
    );
  }
  const viteBin = join(ROOT, 'node_modules', 'vite', 'bin', 'vite.js');
  const child = spawn(
    process.execPath,
    [viteBin, 'preview', '--host', '127.0.0.1', '--port', String(DEFAULT_PORT), '--strictPort'],
    { cwd: ROOT, stdio: 'ignore' }
  );
  const url = `http://127.0.0.1:${DEFAULT_PORT}`;
  const ready = await waitForUrl(url);
  if (!ready) {
    child.kill();
    throw new Error('vite preview did not become ready for smoke tests.');
  }
  return { url, child };
}

async function resolveTarget() {
  if (process.env.SMOKE_BASE_URL) {
    return { url: process.env.SMOKE_BASE_URL.replace(/\/$/, ''), child: null };
  }
  for (const candidate of [`http://127.0.0.1:${DEFAULT_PORT}`, 'http://127.0.0.1:5173']) {
    if (await urlReachable(candidate)) return { url: candidate, child: null };
  }
  if (await canListen(DEFAULT_PORT)) {
    return startPreview();
  }
  throw new Error('No LoginScout server is reachable and port 4173 is busy.');
}

function collectPageErrors(page) {
  const errors = [];
  page.on('pageerror', (error) => errors.push(String(error?.message || error)));
  page.on('console', (msg) => {
    if (msg.type() === 'error') errors.push(msg.text());
  });
  return errors;
}

function criticalErrors(errors) {
  return errors.filter((message) => {
    const text = String(message);
    if (/favicon/i.test(text)) return false;
    if (/net::ERR_/i.test(text)) return false;
    if (/Failed to load resource/i.test(text)) return false;
    if (/Download the React DevTools/i.test(text)) return false;
    return true;
  });
}

function chatbotRoots(page) {
  return page.locator('[data-marcel-root="true"]');
}

async function assertSingleChatbot(page, failures, label) {
  await page.getByRole('button', { name: /open marcel|ask marcel/i }).first().waitFor({ timeout: 20_000 });
  const count = await chatbotRoots(page).count();
  if (count !== 1) {
    failures.push(`${label} rendered ${count} chatbot instance(s); expected 1.`);
  }
}

async function main() {
  const target = await resolveTarget();
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage();
  const errors = collectPageErrors(page);
  const failures = [];

  try {
    await page.goto(`${target.url}/`, { waitUntil: 'load', timeout: 30_000 });
    await page.getByRole('link', { name: /sign in/i }).first().waitFor({ timeout: 15_000 });
    const homeTitle = await page.title();
    if (homeTitle && !/loginscout/i.test(homeTitle)) {
      failures.push(`Homepage title was "${homeTitle}", expected LoginScout.`);
    }

    await assertSingleChatbot(page, failures, 'Homepage');
    await page.getByRole('button', { name: /open marcel|ask marcel/i }).click();
    await page.getByRole('dialog', { name: /marcel/i }).waitFor({ timeout: 10_000 });
    await page.getByRole('button', { name: /help me get started|see what loginscout does|find the right plan/i }).first().waitFor({ timeout: 15_000 });
    const chatInput = page.getByLabel(/ask loginscout anything/i);
    await chatInput.waitFor({ timeout: 10_000 });
    await chatInput.fill('How much is Premium?');
    await page.getByRole('button', { name: /send message/i }).click();
    await page.getByText(/\$4\.99|Premium is the better fit|yearly/i).first().waitFor({ timeout: 15_000 });
    await page.getByRole('button', { name: /close loginscout assistant/i }).click();

    await page.goto(`${target.url}/pricing`, { waitUntil: 'load', timeout: 30_000 });
    await assertSingleChatbot(page, failures, 'Pricing');
    await page.getByRole('button', { name: /open marcel|ask marcel/i }).click();
    await page.getByRole('dialog', { name: /marcel/i }).waitFor({ timeout: 10_000 });
    if (!(await page.getByText('How much is Premium?').count())) {
      failures.push('Chat conversation did not persist from homepage to pricing.');
    }
    await page.getByRole('button', { name: /close loginscout assistant/i }).click();

    await page.goto(`${target.url}/login`, { waitUntil: 'load', timeout: 30_000 });
    const google = page.getByRole('button', { name: /continue with google/i });
    await google.waitFor({ timeout: 20_000 });
    if (!(await google.isEnabled())) failures.push('Continue with Google is disabled.');
    if (!(await page.getByRole('heading', { name: /welcome back/i }).count())) {
      failures.push('Login page did not render the sign-in heading.');
    }

    await assertSingleChatbot(page, failures, 'Login');
    await page.getByRole('button', { name: /open marcel|ask marcel/i }).click();
    await page.getByRole('dialog', { name: /marcel/i }).waitFor({ timeout: 10_000 });
    if (!(await page.getByText('How much is Premium?').count())) {
      failures.push('Chat conversation did not persist from pricing to login.');
    }
    await page.getByRole('button', { name: /close loginscout assistant/i }).click();

    await page.goto(`${target.url}/features`, { waitUntil: 'load', timeout: 30_000 });
    if (!(await page.getByRole('heading', { level: 1 }).count())) {
      failures.push('Features page did not render a heading.');
    }

    await assertSingleChatbot(page, failures, 'Features');

    await page.goto(`${target.url}/app`, { waitUntil: 'load', timeout: 30_000 });
    await page.waitForURL(/\/(login|app)(\/|$|\?)/, { timeout: 20_000 });
    const appUrl = page.url();
    if (/\/login/.test(appUrl)) {
      await page.getByRole('button', { name: /continue with google/i }).waitFor({ timeout: 20_000 });
      await assertSingleChatbot(page, failures, 'Dashboard auth gate');
    } else if (!/\/app/.test(appUrl)) {
      failures.push(`Dashboard navigation ended on unexpected URL: ${appUrl}`);
    }

    await page.goto(`${target.url}/redesign/components`, { waitUntil: 'load', timeout: 30_000 });
    await assertSingleChatbot(page, failures, 'Component gallery');
    const accountFormButton = page.getByRole('button', { name: /^account form$/i });
    await accountFormButton.waitFor({ timeout: 25_000 });
    await accountFormButton.click();
    const addPanel = page.getByRole('dialog', { name: /add account/i });
    await addPanel.waitFor({ timeout: 10_000 });
    if (!(await addPanel.isVisible())) {
      failures.push('Add Account panel did not open after clicking Account form.');
    }
    const saveButton = addPanel.getByRole('button', { name: /add to vault|save changes/i });
    if (!(await saveButton.count())) {
      failures.push('Opened Add Account UI is missing a Save button.');
    }
    if (!(await saveButton.isVisible())) {
      failures.push('Add to vault was covered or hidden after the chatbot mounted.');
    }

    const critical = criticalErrors(errors);
    if (critical.length) {
      failures.push(`Critical browser errors:\n- ${critical.join('\n- ')}`);
    }
  } catch (error) {
    failures.push(error instanceof Error ? error.stack || error.message : String(error));
  } finally {
    await browser.close();
    if (target.child) target.child.kill();
  }

  if (failures.length) {
    console.error('Smoke test failed:\n- ' + failures.join('\n- '));
    process.exit(1);
  }
  console.log(`Smoke test passed against ${target.url}`);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
