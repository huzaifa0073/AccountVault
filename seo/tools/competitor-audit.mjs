/**
 * Audit the pages in a SERP snapshot and write seo/competitors.csv.
 *
 *   node seo/tools/competitor-audit.mjs [seo/serp-snapshot-YYYY-MM-DD.json]
 *
 * For every ranking URL it records page type, title, meta description,
 * headings, word count, structured-data types, link counts, and which of the
 * query's core topics the page never mentions ("gaps"). Pages that block
 * automated fetches are kept in the file and marked, never guessed.
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const seoDir = join(here, '..');
const snapshotPath = process.argv[2] || join(seoDir, 'serp-snapshot-2026-11-01.json');
const snapshot = JSON.parse(readFileSync(snapshotPath, 'utf8'));

const UA =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/141.0.0.0 Safari/537.36';

/** Topics a complete answer to each query should cover. Used for the gaps column. */
const TOPICS = {
  'password manager for gamers': {
    'launcher logins (Steam/Epic/Battle.net/Riot)': /steam|epic games|battle\.net|riot/i,
    'console accounts (PSN/Xbox/Nintendo)': /playstation|psn|xbox|nintendo/i,
    '2FA / authenticator codes': /2fa|two-factor|authenticator|totp/i,
    'backup or recovery codes': /backup code|recovery code/i,
    'alt / multiple accounts': /\balts?\b|multiple accounts|smurf/i,
    'phishing and scams': /phish|scam/i,
    'free option': /\bfree\b/i
  },
  'steam guard backup codes': {
    'where to find them (Manage Steam Guard)': /manage steam guard/i,
    'one-time use': /one[- ]time|single use|used once/i,
    'backup codes vs recovery code (R-code)': /recovery code|r-code|r\d{5}/i,
    'store them offline / print': /print|write (them )?down|offline|safe place/i,
    'lost phone path': /lost (your )?phone|lose your phone|new phone/i,
    'needs the mobile authenticator': /mobile authenticator/i
  },
  'epic games 2fa': {
    'authenticator app': /authenticator app/i,
    'SMS': /\bsms\b|text message/i,
    'email codes': /email/i,
    'Epic Authenticator / number match': /epic authenticator|number[- ]match/i,
    'backup codes': /backup code/i,
    'Fortnite reward for enabling 2FA': /boogie down|reward/i,
    'locked out / lost device': /locked out|lost|can.t access/i
  },
  'riot account security': {
    'multi-factor sign-in': /mfa|multi-factor|2fa|two-factor/i,
    'phishing emails': /phish|fake email|legit email/i,
    'Riot ID vs sign-in username': /riot id|username/i,
    'recovery / hacked account': /recover|hacked|compromis/i,
    'secure the email account': /secure (your )?email|email account/i,
    'unique password': /unique password|reuse|strong password/i
  },
  'roblox account recovery': {
    'reset with email': /email/i,
    'reset with phone': /phone/i,
    'no email or phone (support form)': /support (form|request)|contact (roblox )?support/i,
    'hacked account steps': /hacked|compromis/i,
    '2-step verification': /2-step|two-step|2sv|two-factor/i,
    'backup codes': /backup code/i,
    'items/Robux may not come back': /robux|virtual items|not guarantee/i
  },
  '2FA for games': {
    'more than one platform': /steam[\s\S]{0,4000}(epic|riot|xbox|playstation)|(epic|riot)[\s\S]{0,4000}steam/i,
    'authenticator apps': /authenticator/i,
    'SMS risk / SIM swap': /sim swap|sms/i,
    'backup codes': /backup code/i,
    'step-by-step enable': /step|settings|enable/i,
    'lost phone': /lost (your )?phone|new phone|lost device/i
  },
  'manage alt accounts': {
    'platform rules on alts': /terms|rules|policy|allowed|ban/i,
    'separate email per account': /email/i,
    'password manager / vault': /password manager|vault/i,
    '2FA on every alt': /2fa|two-factor|authenticator/i,
    'naming / labelling accounts': /name|label|tag/i
  }
};

const MISMATCH = {
  'gaming account manager': 'Intent mismatch: results are job listings for "account manager" roles in the games industry.',
  'store game logins': 'Intent mismatch: results are login pages of shops named "Game Store"; no page answers how to store game logins.'
};

function decode(value) {
  return String(value || '')
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#0?39;|&#x27;|&apos;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&nbsp;/g, ' ')
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)))
    .replace(/\s+/g, ' ')
    .trim();
}

function stripTags(html) {
  return decode(String(html || '').replace(/<[^>]+>/g, ' '));
}

function metaContent(html, name) {
  const re1 = new RegExp(`<meta[^>]+(?:name|property)=["']${name}["'][^>]*content=["']([^"']*)["']`, 'i');
  const re2 = new RegExp(`<meta[^>]+content=["']([^"']*)["'][^>]*(?:name|property)=["']${name}["']`, 'i');
  return decode((html.match(re1) || html.match(re2) || [])[1] || '');
}

function headings(html, level) {
  return [...html.matchAll(new RegExp(`<h${level}\\b[^>]*>([\\s\\S]*?)<\\/h${level}>`, 'gi'))]
    .map((m) => stripTags(m[1]))
    .filter(Boolean);
}

function mainText(html) {
  let body = html.match(/<body[\s\S]*<\/body>/i)?.[0] || html;
  const main = body.match(/<main\b[\s\S]*?<\/main>/i)?.[0] || body.match(/<article\b[\s\S]*?<\/article>/i)?.[0];
  if (main && main.length > 2000) body = main;
  return stripTags(
    body
      .replace(/<script[\s\S]*?<\/script>/gi, ' ')
      .replace(/<style[\s\S]*?<\/style>/gi, ' ')
      .replace(/<noscript[\s\S]*?<\/noscript>/gi, ' ')
      .replace(/<svg[\s\S]*?<\/svg>/gi, ' ')
      .replace(/<(nav|header|footer|aside|form)\b[\s\S]*?<\/\1>/gi, ' ')
  );
}

function jsonLdTypes(html) {
  const types = new Set();
  const visit = (node) => {
    if (!node || typeof node !== 'object') return;
    if (Array.isArray(node)) return node.forEach(visit);
    const t = node['@type'];
    if (typeof t === 'string') types.add(t);
    if (Array.isArray(t)) t.forEach((x) => typeof x === 'string' && types.add(x));
    for (const value of Object.values(node)) if (value && typeof value === 'object') visit(value);
  };
  for (const m of html.matchAll(/<script[^>]+application\/ld\+json[^>]*>([\s\S]*?)<\/script>/gi)) {
    try {
      visit(JSON.parse(m[1].trim()));
    } catch {
      types.add('(invalid JSON-LD)');
    }
  }
  for (const m of html.matchAll(/itemtype=["']https?:\/\/schema\.org\/([A-Za-z]+)["']/gi)) types.add(`${m[1]} (microdata)`);
  return [...types];
}

function siteKey(host) {
  const parts = host.replace(/^www\./, '').split('.');
  return parts.slice(-2).join('.');
}

function linkCounts(html, pageUrl) {
  const own = siteKey(new URL(pageUrl).hostname);
  let internal = 0;
  let external = 0;
  for (const m of html.matchAll(/<a\b[^>]*href=["']([^"'#][^"']*)["']/gi)) {
    let href;
    try {
      href = new URL(decode(m[1]), pageUrl);
    } catch {
      continue;
    }
    if (!/^https?:$/.test(href.protocol)) continue;
    if (siteKey(href.hostname) === own) internal += 1;
    else external += 1;
  }
  return { internal, external };
}

function pageType(url, html, title) {
  const u = new URL(url);
  const host = u.hostname.replace(/^www\./, '');
  const path = u.pathname.toLowerCase();
  if (/youtube\.com|youtu\.be|tiktok\.com/.test(host)) return 'video';
  if (/reddit\.com|steamcommunity\.com\/discussions|devforum\.|community\.|blackhatworld|facebook\.com\/groups/.test(host + path)) return 'forum / community thread';
  if (/facebook\.com\/fb-answers/.test(host + path)) return 'AI answer page (Facebook)';
  if (/indeed|ziprecruiter|glassdoor|linkedin\.com\/jobs|builtin|djinni|careers\.|jobs\./.test(host)) return 'job listing';
  if (/play\.google\.com\/store|apps\.apple\.com/.test(host + path)) return 'app store listing';
  if (/login|signin|sign-in|\/id\/login/.test(path) || /^login\b|sign in/i.test(title)) return 'login page';
  if (/^(help|support|safety)\.|\/help\/|\/support\/|\/faqs?\//.test(host + path) || /support\.|help\./.test(host)) return 'official help article';
  if (/\/news\/|newswire/.test(path)) return 'official news post';
  if (/\/blog\/|\/article|\/guide|\/compare\//.test(path)) return 'blog / guide';
  if (/learn\.microsoft\.com\/.*answers/.test(host + path)) return 'Q&A thread';
  if (path === '/' || path === '') return 'homepage / product page';
  if (/<article\b/i.test(html)) return 'article';
  return 'web page';
}

function dateSignal(html) {
  const meta =
    metaContent(html, 'article:modified_time') ||
    metaContent(html, 'article:published_time') ||
    (html.match(/"dateModified"\s*:\s*"([^"]+)"/) || [])[1] ||
    (html.match(/"datePublished"\s*:\s*"([^"]+)"/) || [])[1] ||
    '';
  return meta ? meta.slice(0, 10) : '';
}

async function fetchPage(url) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 20000);
  try {
    const res = await fetch(url, {
      redirect: 'follow',
      signal: controller.signal,
      headers: { 'user-agent': UA, accept: 'text/html,application/xhtml+xml', 'accept-language': 'en-US,en;q=0.9' }
    });
    const html = res.headers.get('content-type')?.includes('html') ? await res.text() : '';
    return { status: res.status, finalUrl: res.url, html };
  } catch (err) {
    return { status: 0, finalUrl: url, html: '', error: err?.name === 'AbortError' ? 'timeout' : String(err?.message || err) };
  } finally {
    clearTimeout(timer);
  }
}

const unique = [...new Set(Object.values(snapshot.queries).flat())];
const results = new Map();
let cursor = 0;
async function worker() {
  while (cursor < unique.length) {
    const url = unique[cursor++];
    results.set(url, await fetchPage(url));
    process.stdout.write('.');
  }
}
await Promise.all(Array.from({ length: 6 }, worker));
process.stdout.write('\n');

function isBlocked(page) {
  return (
    !page.status ||
    page.status >= 400 ||
    /captcha|are you a robot|access denied|just a moment|enable javascript and cookies/i.test((page.html || '').slice(0, 20000))
  );
}

/**
 * Official help pages and guides that refuse a plain fetch (or only render
 * with JavaScript) are worth a real browser: they hold the #1 spots. Social,
 * video, job and forum pages are left as they are.
 */
const SKIP_RENDER = /indeed|ziprecruiter|glassdoor|linkedin|facebook|tiktok|youtube|reddit|blackhatworld|secondlife|neal\.fun|directgames|game\.co\.za|discord\.com\/hc\/en-us\/community|hackerone/;
const mismatchUrls = new Set(Object.entries(MISMATCH).flatMap(([q]) => snapshot.queries[q] || []));
const toRender = unique.filter((url) => {
  if (mismatchUrls.has(url) || SKIP_RENDER.test(url)) return false;
  const page = results.get(url);
  return isBlocked(page) || mainText(page.html || '').length < 600;
});
if (toRender.length && !process.argv.includes('--no-render')) {
  const { chromium } = await import('playwright');
  const browser = await chromium.launch();
  const context = await browser.newContext({ userAgent: UA, locale: 'en-US', viewport: { width: 1366, height: 900 } });
  for (const url of toRender) {
    const tab = await context.newPage();
    try {
      const response = await tab.goto(url, { waitUntil: 'domcontentloaded', timeout: 30000 });
      await tab.waitForLoadState('networkidle', { timeout: 12000 }).catch(() => {});
      const html = await tab.content();
      const rendered = { status: response?.status() || 0, finalUrl: tab.url(), html, rendered: true };
      if (!isBlocked(rendered) && mainText(html).length > mainText(results.get(url).html || '').length) {
        results.set(url, rendered);
      }
    } catch {
      /* keep the plain-fetch result */
    } finally {
      await tab.close();
      process.stdout.write('r');
    }
  }
  await browser.close();
  process.stdout.write('\n');
}

const columns = [
  'query',
  'position',
  'url',
  'domain',
  'page_type',
  'fetch_status',
  'title',
  'meta_description',
  'h1',
  'h2_outline',
  'word_count',
  'schema_types',
  'internal_links',
  'external_links',
  'faq_section',
  'date_signal',
  'gaps'
];
const manual = JSON.parse(readFileSync(join(here, 'manual-audits.json'), 'utf8'));
const rows = [];
for (const [query, urls] of Object.entries(snapshot.queries)) {
  urls.forEach((url, index) => {
    if (manual[url] && isBlocked(results.get(url) || {})) {
      const m = manual[url];
      rows.push({
        query,
        position: index + 1,
        url,
        domain: new URL(url).hostname.replace(/^www\./, ''),
        page_type: m.page_type,
        fetch_status: 'read via Firecrawl (markdown only)',
        title: m.title,
        meta_description: m.meta_description,
        h1: m.h1,
        h2_outline: m.h2_outline,
        word_count: 'not captured',
        schema_types: 'not captured',
        internal_links: 'not captured',
        external_links: 'not captured',
        faq_section: 'no',
        date_signal: '',
        gaps: MISMATCH[query] || m.gaps
      });
      return;
    }
    const page = results.get(url) || { status: 0, html: '' };
    const html = page.html || '';
    const blocked = isBlocked(page);
    const title = decode((html.match(/<title[^>]*>([\s\S]*?)<\/title>/i) || [])[1] || '');
    const text = blocked ? '' : mainText(html);
    const words = text ? (text.match(/[\p{L}\p{N}][\p{L}\p{N}'’-]*/gu) || []).length : 0;
    const links = blocked ? { internal: '', external: '' } : linkCounts(html, page.finalUrl || url);
    const types = blocked ? [] : jsonLdTypes(html);
    const h2 = blocked ? [] : headings(html, 2);
    const faq = /FAQPage/.test(types.join(' ')) || h2.some((h) => /faq|frequently asked|questions/i.test(h)) ? 'yes' : 'no';

    let gaps = '';
    if (MISMATCH[query]) gaps = MISMATCH[query];
    else if (blocked) gaps = 'Not audited: page blocks automated fetches or needs JavaScript.';
    else if (words < 120) gaps = 'Little readable text without JavaScript (video, app listing or script-rendered page).';
    else {
      const topics = TOPICS[query] || {};
      const missing = Object.entries(topics)
        .filter(([, re]) => !re.test(text))
        .map(([label]) => label);
      const structural = [];
      if (words < 600) structural.push(`thin (${words} words)`);
      if (faq === 'no') structural.push('no FAQ');
      if (!types.length) structural.push('no structured data');
      if (!dateSignal(html)) structural.push('no visible date metadata');
      gaps = [missing.length ? `Never mentions: ${missing.join('; ')}` : 'Covers all core topics', ...structural].join('. ');
    }

    rows.push({
      query,
      position: index + 1,
      url,
      domain: new URL(url).hostname.replace(/^www\./, ''),
      page_type: pageType(page.finalUrl || url, html, title),
      fetch_status: page.error
        ? `error: ${page.error}`
        : blocked
          ? `blocked (${page.status})`
          : `${page.status}${page.rendered ? ' (browser)' : ''}`,
      title,
      meta_description: blocked ? '' : metaContent(html, 'description') || metaContent(html, 'og:description'),
      h1: blocked ? '' : headings(html, 1).slice(0, 2).join(' | '),
      h2_outline: h2.slice(0, 10).join(' | '),
      word_count: blocked ? '' : words,
      schema_types: types.join('; '),
      internal_links: links.internal,
      external_links: links.external,
      faq_section: blocked ? '' : faq,
      date_signal: blocked ? '' : dateSignal(html),
      gaps
    });
  });
}

const csvCell = (value) => {
  const text = String(value ?? '');
  return /[",\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
};
const csv = [columns.join(','), ...rows.map((row) => columns.map((c) => csvCell(row[c])).join(','))].join('\n') + '\n';
writeFileSync(join(seoDir, 'competitors.csv'), csv);
const audited = rows.filter((r) => /^\d+/.test(r.fetch_status)).length;
console.log(`Wrote seo/competitors.csv: ${rows.length} rows, ${audited} fetched, ${rows.length - audited} blocked or failed.`);
