/**
 * Fail the build if public pages lose titles, canonicals, or leak into the
 * sitemap from private routes.
 */
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { blogPosts } from '../src/lib/redesign/landing-content.js';
import { guidePages } from '../src/lib/redesign/guide-pages.js';
import { gameAccountHowTos, homeFaqs } from '../src/lib/redesign/seo-pages.js';
import { comparePagePaths } from '../src/lib/redesign/compare-data.js';
import { glossaryTerms } from '../src/lib/redesign/glossary-terms.js';
import {
  contentLastmod,
  guideLinks,
  isPrivatePath,
  uniquePublicCatalog
} from '../src/lib/seo-catalog.js';
import { SITE_URL, canonicalUrl, isApexHttpsUrl, isStructuredDataImage } from '../src/lib/seo.js';
import { DEFAULT_INDEXNOW_KEY, isIndexNowUrl } from '../src/lib/indexnow.js';
import {
  INDEXNOW_KEY_PATH,
  SITEMAP_CACHE_CONTROL,
  isValidSitemapXml
} from '../src/lib/sitemap-xml.js';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const dist = join(root, 'dist');
const errors = [];

if (!existsSync(dist)) {
  console.error('seo-check: dist/ missing. Run the production build first.');
  process.exit(1);
}

function htmlPathFor(route) {
  if (route === '/') return join(dist, 'index.html');
  return join(dist, `${route.replace(/^\//, '')}.html`);
}

function decodeEntities(value) {
  return String(value || '')
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>');
}

function visibleHtml(html) {
  return decodeEntities(
    html
      .replace(/<script[\s\S]*?<\/script>/gi, ' ')
      .replace(/<style[\s\S]*?<\/style>/gi, ' ')
  );
}

function attr(html, pattern) {
  const match = html.match(pattern);
  return match ? decodeEntities(match[1].trim()) : '';
}

function parseJsonLd(html) {
  const blocks = [];
  for (const match of html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)) {
    try {
      const parsed = JSON.parse(match[1]);
      if (Array.isArray(parsed)) blocks.push(...parsed);
      else if (parsed) blocks.push(parsed);
    } catch {
      blocks.push({ invalid: true, raw: match[1] });
    }
  }
  return blocks;
}

function hasType(node, type) {
  if (!node || typeof node !== 'object') return false;
  if (node.invalid) return false;
  const value = node['@type'];
  if (value === type) return true;
  if (Array.isArray(value) && value.includes(type)) return true;
  if (Array.isArray(node['@graph'])) return node['@graph'].some((item) => hasType(item, type));
  return false;
}

const sitemap = readFileSync(join(dist, 'sitemap.xml'), 'utf8');
if (!isValidSitemapXml(sitemap)) {
  errors.push('dist/sitemap.xml is not a valid urlset (must not be HTML or empty)');
}
if (/<html[\s>]/i.test(sitemap)) {
  errors.push('dist/sitemap.xml looks like HTML rather than a urlset');
}
const sitemapLocs = [...sitemap.matchAll(/<loc>\s*([^<]+)\s*<\/loc>/g)].map((m) => m[1].trim());
const sitemapLastmod = new Map(
  [...sitemap.matchAll(/<loc>\s*([^<]+)\s*<\/loc>[\s\S]*?<lastmod>\s*([^<]+)\s*<\/lastmod>/g)].map((m) => [
    m[1].trim(),
    m[2].trim()
  ])
);

for (const loc of sitemapLocs) {
  const path = loc.replace(SITE_URL, '') || '/';
  if (isPrivatePath(path)) {
    errors.push(`sitemap includes private URL ${loc}`);
  }
  if (!isApexHttpsUrl(loc)) {
    errors.push(`sitemap loc is not apex https: ${loc}`);
  }
  if (/www\.loginscout\.com/i.test(loc) || /^http:\/\//i.test(loc)) {
    errors.push(`sitemap must not list www or http URLs: ${loc}`);
  }
}

const expected = new Set(uniquePublicCatalog.map((e) => canonicalUrl(e.path)));
for (const loc of expected) {
  if (!sitemapLocs.includes(loc)) errors.push(`sitemap missing ${loc}`);
}

for (const link of guideLinks) {
  const loc = canonicalUrl(link.href);
  if (!sitemapLocs.includes(loc)) errors.push(`sitemap missing guide ${loc}`);
}

if (!sitemapLocs.includes(canonicalUrl('/glossary'))) {
  errors.push('sitemap missing glossary');
}

for (const post of blogPosts) {
  const loc = canonicalUrl(`/blog/${post.slug}`);
  if (!sitemapLocs.includes(loc)) errors.push(`sitemap missing blog ${loc}`);
  const lastmod = sitemapLastmod.get(loc);
  const expectedLastmod = contentLastmod(post);
  if (lastmod && lastmod !== expectedLastmod) {
    errors.push(`${loc} lastmod ${lastmod} != ${expectedLastmod}`);
  }
}

const titles = new Map();
const descriptions = new Map();
const canonicals = new Map();

for (const entry of uniquePublicCatalog) {
  const file = htmlPathFor(entry.path);
  if (!existsSync(file)) {
    errors.push(`missing prerendered HTML for ${entry.path} (${file})`);
    continue;
  }
  const html = readFileSync(file, 'utf8');
  const title = attr(html, /<title>([^<]+)<\/title>/i);
  const description = attr(html, /<meta[^>]+name="description"[^>]+content="([^"]*)"/i) ||
    attr(html, /<meta[^>]+content="([^"]*)"[^>]+name="description"/i);
  const canonical = attr(html, /rel="canonical" href="([^"]+)"/i);
  const expectedCanonical = canonicalUrl(entry.path);

  if (!title) errors.push(`${entry.path} missing <title>`);
  if (!description) errors.push(`${entry.path} missing description`);
  if (canonical !== expectedCanonical) {
    errors.push(`${entry.path} missing canonical ${expectedCanonical}`);
  }
  if (canonical && !isApexHttpsUrl(canonical)) {
    errors.push(`${entry.path} canonical is not apex https: ${canonical}`);
  }
  if (canonical && (/www\.loginscout\.com/i.test(canonical) || /^http:\/\//i.test(canonical))) {
    errors.push(`${entry.path} canonical must not use www or http: ${canonical}`);
  }

  if (title) {
    const prev = titles.get(title);
    if (prev) errors.push(`duplicate title "${title}" on ${prev} and ${entry.path}`);
    else titles.set(title, entry.path);
  }
  if (description) {
    const prev = descriptions.get(description);
    if (prev) errors.push(`duplicate description on ${prev} and ${entry.path}`);
    else descriptions.set(description, entry.path);
  }
  if (canonical) {
    const prev = canonicals.get(canonical);
    if (prev) errors.push(`duplicate canonical ${canonical} on ${prev} and ${entry.path}`);
    else canonicals.set(canonical, entry.path);
  }

  const jsonBlocks = parseJsonLd(html);
  for (const block of jsonBlocks) {
    if (block.invalid) errors.push(`${entry.path} has invalid JSON-LD`);
  }

  if (entry.path !== '/' && !jsonBlocks.some((block) => hasType(block, 'BreadcrumbList'))) {
    errors.push(`${entry.path} missing BreadcrumbList JSON-LD`);
  }

  if (!jsonBlocks.some((block) => hasType(block, 'Organization'))) {
    errors.push(`${entry.path} missing Organization JSON-LD`);
  }
  if (!jsonBlocks.some((block) => hasType(block, 'WebPage'))) {
    errors.push(`${entry.path} missing WebPage JSON-LD`);
  }

  const h1Count = (html.match(/<h1[\s>]/gi) || []).length;
  if (h1Count !== 1) {
    errors.push(`${entry.path} should have exactly one H1 (found ${h1Count})`);
  }

  const h2Texts = [...html.matchAll(/<h2\b[^>]*>([\s\S]*?)<\/h2>/gi)].map((match) =>
    decodeEntities(match[1].replace(/<[^>]+>/g, ' ')).replace(/\s+/g, ' ').trim()
  );
  const seenH2 = new Set();
  for (const heading of h2Texts) {
    if (!heading) continue;
    if (seenH2.has(heading)) {
      errors.push(`${entry.path} duplicate H2 "${heading}"`);
    }
    seenH2.add(heading);
  }

  const ogImage = attr(html, /property="og:image"[^>]+content="([^"]+)"/i) ||
    attr(html, /content="([^"]+)"[^>]+property="og:image"/i);
  if (!ogImage) errors.push(`${entry.path} missing og:image`);
  else {
    const ogPath = ogImage.replace(SITE_URL, '').split('?')[0];
    if (!isStructuredDataImage(ogPath)) {
      errors.push(`${entry.path} og:image is not an image file: ${ogImage}`);
    }
    const ogFile = join(dist, ogPath.replace(/^\//, ''));
    if (ogPath.startsWith('/') && !existsSync(ogFile)) {
      errors.push(`${entry.path} og:image 404 locally (${ogPath})`);
    }
  }

  if (!/name="twitter:card"/i.test(html)) errors.push(`${entry.path} missing twitter:card`);
  if (!/name="twitter:image:alt"/i.test(html)) errors.push(`${entry.path} missing twitter:image:alt`);

  const robotsMeta = attr(html, /name="robots"[^>]+content="([^"]+)"/i) ||
    attr(html, /content="([^"]+)"[^>]+name="robots"/i);
  if (!/index\s*,\s*follow/i.test(robotsMeta) || /noindex/i.test(robotsMeta)) {
    errors.push(`${entry.path} public page robots should be index, follow`);
  }

  const rawLd = jsonBlocks.map((block) => JSON.stringify(block)).join(' ');
  if (/aggregateRating/i.test(rawLd) || /"@type":"Review"/i.test(rawLd)) {
    errors.push(`${entry.path} has review/rating JSON-LD (not allowed)`);
  }

  for (const block of jsonBlocks) {
    if (!hasType(block, 'HowTo')) continue;
    const image = block.image || block['@graph']?.find((n) => n['@type'] === 'HowTo')?.image;
    if (image && !isStructuredDataImage(typeof image === 'string' ? image : image.url || '')) {
      errors.push(`${entry.path} HowTo image is not an image file`);
    }
  }
}

for (const page of Object.values(guidePages)) {
  const file = htmlPathFor(page.path);
  if (!existsSync(file)) {
    errors.push(`editorial guide missing HTML: ${page.path}`);
    continue;
  }
  const html = readFileSync(file, 'utf8');
  const jsonBlocks = parseJsonLd(html);
  if (!jsonBlocks.some((block) => hasType(block, 'HowTo'))) {
    errors.push(`${page.path} missing HowTo JSON-LD`);
  }
  if (!jsonBlocks.some((block) => hasType(block, 'FAQPage'))) {
    errors.push(`${page.path} missing FAQPage JSON-LD`);
  }
  const h1 = html.match(/<h1[^>]*>([\s\S]*?)<\/h1>/i);
  const h1Text = h1 ? decodeEntities(h1[1].replace(/<[^>]+>/g, ' ')).replace(/\s+/g, ' ').trim() : '';
  if (h1Text && page.title && h1Text !== page.title) {
    errors.push(`${page.path} H1 "${h1Text}" != catalog title "${page.title}"`);
  }
}

const homeHtml = existsSync(htmlPathFor('/')) ? readFileSync(htmlPathFor('/'), 'utf8') : '';
if (homeHtml) {
  const homeVisible = visibleHtml(homeHtml);
  if (!/private vault for gaming logins/i.test(homeVisible)) {
    errors.push('homepage H1/copy missing keyword-rich vault phrase');
  }
  if (!/<h1[\s>][\s\S]*?LoginScout[\s\S]*?<\/h1>/i.test(homeHtml)) {
    errors.push('homepage missing LoginScout H1');
  }
  const homeJson = parseJsonLd(homeHtml);
  if (!homeJson.some((block) => hasType(block, 'FAQPage'))) {
    errors.push('homepage missing FAQPage JSON-LD');
  }
  for (const faq of homeFaqs) {
    if (!homeVisible.includes(faq.question)) {
      errors.push(`homepage visible HTML missing FAQ question: ${faq.question}`);
    }
    const snippet = faq.answer.slice(0, 48);
    if (!homeVisible.includes(snippet)) {
      errors.push(`homepage visible HTML missing FAQ answer: ${faq.question}`);
    }
  }
  if (/http-equiv="Cache-Control"/i.test(homeHtml) && /no-store/i.test(homeHtml)) {
    errors.push('homepage HTML still sets no-store via http-equiv Cache-Control');
  }
  for (const page of Object.values(guidePages)) {
    if (!homeHtml.includes(`href="${page.path}"`)) {
      errors.push(`homepage missing internal link to ${page.path}`);
    }
  }
  if (!homeHtml.includes('href="/compare/loginscout-vs-bitwarden"')) {
    errors.push('homepage missing internal link to /compare/loginscout-vs-bitwarden');
  }
  if (!homeHtml.includes('href="/compare/loginscout-vs-1password"')) {
    errors.push('homepage missing internal link to /compare/loginscout-vs-1password');
  }
  if (!homeHtml.includes('href="/compare/loginscout-vs-proton-pass"')) {
    errors.push('homepage missing internal link to /compare/loginscout-vs-proton-pass');
  }
  if (!homeHtml.includes('href="/compare/loginscout-vs-temp-mail"')) {
    errors.push('homepage missing internal link to /compare/loginscout-vs-temp-mail');
  }
  if (!homeHtml.includes('href="/compare/loginscout-vs-receive-sms"')) {
    errors.push('homepage missing internal link to /compare/loginscout-vs-receive-sms');
  }
  if (!homeHtml.includes('href="/how-to-make-a-gta-6-account"')) {
    errors.push('homepage missing internal link to /how-to-make-a-gta-6-account');
  }
  if (!/Is LoginScout the same as Guerrilla Mail or Temp-Mail.org/i.test(homeHtml)) {
    errors.push('homepage missing FAQ vs public temp-mail');
  }

  const homeFreeList = homeHtml.match(/aria-label="Free plan includes"[\s\S]*?<\/ul>/i)?.[0] || '';
  const homePremiumList = homeHtml.match(/aria-label="Premium plan includes"[\s\S]*?<\/ul>/i)?.[0] || '';
  if (!homeFreeList) {
    errors.push('homepage missing Free plan feature list');
  } else {
    if (/Temp mail/i.test(homeFreeList)) {
      errors.push('homepage Free plan must not list Temp mail (Premium-only mailbox)');
    }
    if (!/Notes &amp; authenticator codes|Notes & authenticator codes/i.test(homeFreeList)) {
      errors.push('homepage Free plan should list Notes & authenticator codes');
    }
  }
  if (!homePremiumList) {
    errors.push('homepage missing Premium plan feature list');
  } else {
    if (!/Private temp mailbox/i.test(homePremiumList)) {
      errors.push('homepage Premium plan missing private temp mailbox');
    }
    if (!/Burner SMS/i.test(homePremiumList)) {
      errors.push('homepage Premium plan missing burner SMS');
    }
  }
  if (!/hero-raccoon/.test(homeHtml)) {
    errors.push('homepage missing hero-raccoon image');
  }
  if (!/raccoon-scout\.webp/i.test(homeHtml)) {
    errors.push('homepage missing raccoon WebP source');
  }
  if (!/raccoon-scout-560\.webp/i.test(homeHtml)) {
    errors.push('homepage missing 560w raccoon WebP srcset');
  }
  if (!/560w/.test(homeHtml)) {
    errors.push('homepage raccoon missing 560w srcset descriptor');
  }
  const raccoonTag = homeHtml.match(/<img\b[^>]*hero-raccoon[^>]*>/i);
  if (!raccoonTag) {
    errors.push('homepage raccoon img tag missing');
  } else {
    if (!/\balt="[^"]+"/i.test(raccoonTag[0])) errors.push('homepage raccoon missing alt');
    if (!/\bwidth="/i.test(raccoonTag[0])) errors.push('homepage raccoon missing width');
    if (!/\bheight="/i.test(raccoonTag[0])) errors.push('homepage raccoon missing height');
  }
  if (!homeHtml.includes('href="/integrations"')) {
    errors.push('homepage missing internal link to /integrations');
  }
  if (!/"width":128/.test(homeHtml) || !homeHtml.includes('login-scout-mark.png')) {
    errors.push('Organization logo JSON-LD should include width 128');
  }
}

const pricingHtml = existsSync(htmlPathFor('/pricing')) ? readFileSync(htmlPathFor('/pricing'), 'utf8') : '';
if (pricingHtml) {
  const pricingFreeList = pricingHtml.match(/aria-label="Free includes"[\s\S]*?<\/ul>/i)?.[0] || '';
  const pricingPremiumList = pricingHtml.match(/aria-label="Premium includes"[\s\S]*?<\/ul>/i)?.[0] || '';
  if (!pricingFreeList) {
    errors.push('pricing missing Free plan feature list');
  } else {
    if (/Temp mail/i.test(pricingFreeList)) {
      errors.push('pricing Free plan must not list Temp mail (Premium-only mailbox)');
    }
    if (!/Notes &amp; authenticator codes|Notes & authenticator codes/i.test(pricingFreeList)) {
      errors.push('pricing Free plan should list Notes & authenticator codes');
    }
  }
  if (!pricingPremiumList) {
    errors.push('pricing missing Premium plan feature list');
  } else {
    if (!/Private temp mailbox/i.test(pricingPremiumList)) {
      errors.push('pricing Premium plan missing private temp mailbox');
    }
    if (!/Burner SMS/i.test(pricingPremiumList)) {
      errors.push('pricing Premium plan missing burner SMS');
    }
  }
  if (!/Private temp mailbox[\s\S]*?Not included[\s\S]*?Included/i.test(pricingHtml)) {
    errors.push('pricing comparison must mark private temp mailbox as not included on Free');
  }
  if (!/Store recovery email on the card/i.test(pricingHtml)) {
    errors.push('pricing comparison should list storing recovery email on the card');
  }
  if (!/Does Free include temp mail/i.test(pricingHtml)) {
    errors.push('pricing missing FAQ that Free does not include issued temp mail');
  }
}

const featuresHtml = existsSync(htmlPathFor('/features')) ? readFileSync(htmlPathFor('/features'), 'utf8') : '';
if (featuresHtml) {
  if (!/Is temp mail on the free plan/i.test(featuresHtml)) {
    errors.push('features missing FAQ: Is temp mail on the free plan');
  } else if (!/LoginScout-issued disposable inbox/i.test(featuresHtml)) {
    errors.push('features FAQ should say a LoginScout-issued disposable inbox is Premium');
  }
}

const compareHtml = existsSync(htmlPathFor('/compare')) ? readFileSync(htmlPathFor('/compare'), 'utf8') : '';
if (compareHtml) {
  for (const path of [
    ...comparePagePaths,
    '/guides/organize-gaming-alt-accounts',
    '/guides/temp-email-for-game-signups',
    '/guides/burner-sms-for-game-signups'
  ]) {
    if (!compareHtml.includes(`href="${path}"`)) {
      errors.push(`compare hub missing internal link to ${path}`);
    }
  }
  const compareJson = parseJsonLd(compareHtml);
  if (!compareJson.some((block) => hasType(block, 'ItemList'))) {
    errors.push('compare hub missing ItemList JSON-LD');
  }
  if (!compareJson.some((block) => hasType(block, 'FAQPage'))) {
    errors.push('compare hub missing FAQPage JSON-LD');
  }
  if (!/Does Free include a LoginScout-issued temp inbox/i.test(compareHtml)) {
    errors.push('compare hub should say Free does not include an issued temp inbox');
  }
}

const resourcesHtml = existsSync(htmlPathFor('/resources')) ? readFileSync(htmlPathFor('/resources'), 'utf8') : '';
if (resourcesHtml) {
  for (const page of Object.values(guidePages)) {
    if (!resourcesHtml.includes(`href="${page.path}"`)) {
      errors.push(`resources missing internal link to ${page.path}`);
    }
  }
  for (const path of comparePagePaths) {
    if (!resourcesHtml.includes(`href="${path}"`)) {
      errors.push(`resources missing internal link to ${path}`);
    }
  }
}

const organizePath = '/guides/organize-gaming-alt-accounts';
const organizeHtml = existsSync(htmlPathFor(organizePath)) ? readFileSync(htmlPathFor(organizePath), 'utf8') : '';
if (!organizeHtml) {
  errors.push('missing HTML for organize-gaming-alt-accounts checklist check');
} else {
  if (!/Practical checklist: one card per alt/i.test(organizeHtml)) {
    errors.push('organize guide missing practical checklist heading');
  }
  if (!/Can I run this checklist on the free plan/i.test(organizeHtml)) {
    errors.push('organize guide missing FAQ that the checklist works on Free');
  }
  if (!/No LoginScout-issued temp inbox on Free/i.test(organizeHtml)) {
    errors.push('organize guide checklist must say Free does not get an issued inbox');
  }
  if (!organizeHtml.includes('href="/compare/loginscout-vs-proton-pass"')) {
    errors.push('organize guide missing internal link to /compare/loginscout-vs-proton-pass');
  }
  if (!organizeHtml.includes('href="/compare/loginscout-vs-temp-mail"')) {
    errors.push('organize guide missing internal link to /compare/loginscout-vs-temp-mail');
  }
}

for (const path of ['/compare/loginscout-vs-proton-pass', '/compare/loginscout-vs-temp-mail', '/compare/loginscout-vs-receive-sms']) {
  const file = htmlPathFor(path);
  if (!existsSync(file)) {
    errors.push(`missing HTML for ${path}`);
    continue;
  }
  const html = readFileSync(file, 'utf8');
  const jsonBlocks = parseJsonLd(html);
  if (!jsonBlocks.some((block) => hasType(block, 'FAQPage'))) {
    errors.push(`${path} missing FAQPage JSON-LD`);
  }
  if (/aggregateRating/i.test(html) || /"@type":"Review"/i.test(html)) {
    errors.push(`${path} has review/rating JSON-LD (not allowed)`);
  }
  if (!/Premium/i.test(html) || !/does not issue|do not get|not get that issued|Issued LoginScout inboxes are Premium|issued inbox are Premium|Free does not/i.test(html)) {
    errors.push(`${path} must keep Premium-issued inbox messaging honest`);
  }
  if (!/do not copy their prices|Not listed here/i.test(html)) {
    errors.push(`${path} must not invent competitor prices`);
  }
  if (!html.includes('href="/guides/burner-sms-for-game-signups"')) {
    errors.push(`${path} missing internal link to burner SMS guide`);
  }
}

const receiveSmsPath = '/compare/loginscout-vs-receive-sms';
const receiveSmsFile = htmlPathFor(receiveSmsPath);
if (existsSync(receiveSmsFile)) {
  const receiveSmsHtml = readFileSync(receiveSmsFile, 'utf8');
  if (!/SMS24/i.test(receiveSmsHtml) || !/Quackr/i.test(receiveSmsHtml)) {
    errors.push(`${receiveSmsPath} should name public receive-SMS examples (SMS24, Quackr)`);
  }
  if (!/not a second burner-numbers product URL/i.test(receiveSmsHtml)) {
    errors.push(`${receiveSmsPath} must stay distinct from /burner-numbers`);
  }
  if (!receiveSmsHtml.includes('href="/burner-numbers"')) {
    errors.push(`${receiveSmsPath} missing internal link to /burner-numbers`);
  }
  if (!/Burner (SMS|numbers) are Premium|burner numbers are Premium/i.test(receiveSmsHtml)) {
    errors.push(`${receiveSmsPath} must say burner SMS is Premium`);
  }
}

const gta6Path = '/how-to-make-a-gta-6-account';
const gta6Html = existsSync(htmlPathFor(gta6Path)) ? readFileSync(htmlPathFor(gta6Path), 'utf8') : '';
if (!gta6Html) {
  errors.push('missing HTML for GTA 6 how-to');
} else {
  const gta6Json = parseJsonLd(gta6Html);
  if (!gta6Json.some((block) => hasType(block, 'HowTo'))) {
    errors.push(`${gta6Path} missing HowTo JSON-LD`);
  }
  if (!gta6Json.some((block) => hasType(block, 'FAQPage'))) {
    errors.push(`${gta6Path} missing FAQPage JSON-LD`);
  }
  const gta6H1 = gta6Html.match(/<h1[^>]*>([\s\S]*?)<\/h1>/i);
  const gta6H1Text = gta6H1
    ? decodeEntities(gta6H1[1].replace(/<[^>]+>/g, ' ')).replace(/\s+/g, ' ').trim()
    : '';
  if (!/GTA 6/i.test(gta6H1Text) || !/Rockstar/i.test(gta6H1Text)) {
    errors.push(`${gta6Path} H1 should name GTA 6 and Rockstar`);
  }
  if (!/Launch-day vault checklist/i.test(gta6Html)) {
    errors.push(`${gta6Path} missing launch-day vault checklist`);
  }
  if (!/Should I use temporary email for a GTA 6 Rockstar login/i.test(gta6Html)) {
    errors.push(`${gta6Path} missing FAQ that temp mail is a poor fit for this Rockstar login`);
  }
  if (!gta6Html.includes('href="/how-to-make-a-gta-5-account"')) {
    errors.push(`${gta6Path} missing internal link to GTA 5 how-to`);
  }
}

if (organizeHtml && !organizeHtml.includes(`href="${gta6Path}"`)) {
  errors.push('organize guide missing internal link to /how-to-make-a-gta-6-account');
}

const tempEmailHtml = existsSync(htmlPathFor('/temporary-email'))
  ? readFileSync(htmlPathFor('/temporary-email'), 'utf8')
  : '';
if (!tempEmailHtml) {
  errors.push('missing HTML for /temporary-email');
} else {
  const tempEmailJson = parseJsonLd(tempEmailHtml);
  if (!tempEmailJson.some((block) => hasType(block, 'HowTo'))) {
    errors.push('temporary-email missing HowTo JSON-LD');
  }
  if (!tempEmailJson.some((block) => hasType(block, 'FAQPage'))) {
    errors.push('temporary-email missing FAQPage JSON-LD');
  }
  const tempEmailH1 = tempEmailHtml.match(/<h1[^>]*>([\s\S]*?)<\/h1>/i);
  const tempEmailH1Text = tempEmailH1
    ? decodeEntities(tempEmailH1[1].replace(/<[^>]+>/g, ' ')).replace(/\s+/g, ' ').trim()
    : '';
  if (!/permanent temp mail/i.test(tempEmailH1Text)) {
    errors.push('temporary-email H1 should lead with permanent temp mail');
  }
  if (!/they do not issue a LoginScout mailbox/i.test(tempEmailHtml)) {
    errors.push('temporary-email should say Free does not issue a LoginScout mailbox');
  }
  if (!tempEmailHtml.includes('href="/compare/loginscout-vs-temp-mail"')) {
    errors.push('temporary-email missing internal link to /compare/loginscout-vs-temp-mail');
  }
  if (!tempEmailHtml.includes('href="/pricing"')) {
    errors.push('temporary-email missing Premium CTA to /pricing');
  }
  if (!/Guerrilla Mail/i.test(tempEmailHtml) || !/Temp-Mail\.org/i.test(tempEmailHtml)) {
    errors.push('temporary-email should compare Guerrilla Mail and Temp-Mail.org');
  }
  if (!/not an unlimited forever/i.test(tempEmailHtml)) {
    errors.push('temporary-email should say the inbox is not an unlimited forever mailbox');
  }
  if (/never expires|ranks #1|guaranteed to rank|we rank/i.test(tempEmailHtml)) {
    errors.push('temporary-email must not claim the inbox never expires or promise rankings');
  }
  if (!/account generator/i.test(tempEmailHtml)) {
    errors.push('temporary-email should say it is not an account generator');
  }
  const tempEmailCanon = attr(tempEmailHtml, /<link[^>]+rel="canonical"[^>]+href="([^"]+)"/i);
  if (tempEmailCanon !== 'https://loginscout.com/temporary-email') {
    errors.push(`temporary-email canonical should stay the product URL (found ${tempEmailCanon || 'none'})`);
  }
}

const tempEmailCatalog = uniquePublicCatalog.find((entry) => entry.path === '/temporary-email');
if (!tempEmailCatalog) {
  errors.push('temporary-email missing from public catalog (sitemap + IndexNow)');
} else if (!isIndexNowUrl(canonicalUrl('/temporary-email'))) {
  errors.push('temporary-email is not IndexNow-eligible');
}
if (!readFileSync(join(root, 'static/_redirects'), 'utf8').includes('/permanent-temp-mail /temporary-email 301')) {
  errors.push('permanent-temp-mail alias must 301 to /temporary-email');
}

const tempMailLinkTargets = ['/', '/resources', '/guides', '/compare'];
for (const path of tempMailLinkTargets) {
  const file = htmlPathFor(path);
  if (!existsSync(file)) {
    errors.push(`missing HTML for permanent temp mail link check: ${path}`);
    continue;
  }
  const html = readFileSync(file, 'utf8');
  if (!html.includes('href="/temporary-email"') || !/Permanent temp mail/i.test(html)) {
    errors.push(`${path} should link to /temporary-email with “Permanent temp mail” anchor text`);
  }
}

if (!glossaryTerms.some((term) => term.id === 'hide-my-email')) {
  errors.push('glossary missing hide-my-email term');
}
if (!glossaryTerms.some((term) => term.id === 'public-temp-mail')) {
  errors.push('glossary missing public-temp-mail term');
}

const burnerSmsPath = '/guides/burner-sms-for-game-signups';
const pagesThatMustLinkBurnerSms = [
  '/about',
  '/faq',
  '/features',
  '/how-it-works',
  '/help',
  '/contact',
  '/compare/loginscout-vs-1password',
  '/compare/loginscout-vs-bitwarden',
  '/how-to-make-a-fortnite-account',
  '/blog/temp-mail-for-signups'
];
for (const path of pagesThatMustLinkBurnerSms) {
  const file = htmlPathFor(path);
  if (!existsSync(file)) {
    errors.push(`missing HTML for burner-sms link check: ${path}`);
    continue;
  }
  const html = readFileSync(file, 'utf8');
  if (!html.includes(`href="${burnerSmsPath}"`)) {
    errors.push(`${path} missing internal link to ${burnerSmsPath}`);
  }
}

const pagesThatMustLinkNewCompares = [
  '/about',
  '/faq',
  '/features',
  '/help',
  '/how-it-works',
  '/gaming-password-manager',
  '/account-storage',
  '/blog/temp-mail-for-signups',
  '/compare/loginscout-vs-1password',
  '/compare/loginscout-vs-bitwarden'
];
for (const path of pagesThatMustLinkNewCompares) {
  const file = htmlPathFor(path);
  if (!existsSync(file)) {
    errors.push(`missing HTML for new-compare link check: ${path}`);
    continue;
  }
  const html = readFileSync(file, 'utf8');
  for (const target of ['/compare/loginscout-vs-proton-pass', '/compare/loginscout-vs-temp-mail', '/compare/loginscout-vs-receive-sms']) {
    if (!html.includes(`href="${target}"`)) {
      errors.push(`${path} missing internal link to ${target}`);
    }
  }
}

const aboutHtml = existsSync(htmlPathFor('/about')) ? readFileSync(htmlPathFor('/about'), 'utf8') : '';
if (aboutHtml && !/Where LoginScout is made/.test(aboutHtml)) {
  errors.push('about page should use a unique location heading (Where LoginScout is made)');
}

const helpHtml = existsSync(htmlPathFor('/help')) ? readFileSync(htmlPathFor('/help'), 'utf8') : '';
if (helpHtml) {
  const helpJson = parseJsonLd(helpHtml);
  if (!helpJson.some((block) => hasType(block, 'FAQPage'))) {
    errors.push('help missing FAQPage JSON-LD');
  }
  if (!/Does Free include a LoginScout-issued temp inbox/i.test(helpHtml)) {
    errors.push('help missing FAQ that Free does not include issued temp mail');
  }
}

const blogHubHtml = existsSync(htmlPathFor('/blog')) ? readFileSync(htmlPathFor('/blog'), 'utf8') : '';
if (blogHubHtml && !parseJsonLd(blogHubHtml).some((block) => hasType(block, 'ItemList'))) {
  errors.push('blog hub missing ItemList JSON-LD');
}

for (const post of blogPosts) {
  const path = `/blog/${post.slug}`;
  const file = htmlPathFor(path);
  if (!existsSync(file)) {
    errors.push(`missing HTML for blog FAQ check: ${path}`);
    continue;
  }
  const html = readFileSync(file, 'utf8');
  const jsonBlocks = parseJsonLd(html);
  if (!jsonBlocks.some((block) => hasType(block, 'FAQPage'))) {
    errors.push(`${path} missing FAQPage JSON-LD`);
  }
  if (post.imageWebp && !html.includes(post.imageWebp)) {
    errors.push(`${path} missing WebP source ${post.imageWebp}`);
  }
  const visible = visibleHtml(html);
  for (const faq of post.faqs || []) {
    if (!visible.includes(faq.question)) {
      errors.push(`${path} visible HTML missing FAQ question: ${faq.question}`);
    }
  }
}

if (featuresHtml && !/Is LoginScout the same as Guerrilla Mail or Temp-Mail.org/i.test(featuresHtml)) {
  errors.push('features missing FAQ vs public temp-mail');
}

const integrationsFile = htmlPathFor('/integrations');
if (existsSync(integrationsFile)) {
  const integrationsHtml = readFileSync(integrationsFile, 'utf8');
  const integrationsTitle = attr(integrationsHtml, /<title>([^<]+)<\/title>/i);
  if (!/Google sign-in, Stripe, and 5sim/i.test(integrationsTitle)) {
    errors.push('integrations title should name Google, Stripe, and 5sim');
  }
  if (!/What you will actually see in the product/i.test(integrationsHtml)) {
    errors.push('integrations missing product-surface section');
  }
}

for (const path of [
  '/compare',
  '/compare/loginscout-vs-1password',
  '/compare/loginscout-vs-bitwarden',
  '/compare/loginscout-vs-proton-pass',
  '/compare/loginscout-vs-temp-mail',
  '/compare/loginscout-vs-receive-sms'
]) {
  const file = htmlPathFor(path);
  if (!existsSync(file)) continue;
  const html = readFileSync(file, 'utf8');
  const description =
    attr(html, /<meta[^>]+name="description"[^>]+content="([^"]*)"/i) ||
    attr(html, /<meta[^>]+content="([^"]*)"[^>]+name="description"/i);
  if (description.length > 165) {
    errors.push(`${path} description ${description.length} chars (keep compare snippets ≤165)`);
  }
}

for (const entry of uniquePublicCatalog) {
  const file = htmlPathFor(entry.path);
  if (!existsSync(file)) continue;
  const html = readFileSync(file, 'utf8');
  for (const target of ['/integrations', '/authenticator', '/temporary-email', '/burner-numbers', '/compare/loginscout-vs-temp-mail', '/compare/loginscout-vs-receive-sms']) {
    if (!html.includes(`href="${target}"`)) {
      errors.push(`${entry.path} missing footer/tool link to ${target}`);
    }
  }
}

const favicon192 = join(dist, 'favicon-192.png');
if (existsSync(favicon192) && statSync(favicon192).size > 40 * 1024) {
  errors.push(`favicon-192.png too large (${Math.round(statSync(favicon192).size / 1024)}KB)`);
}

const llmsTxt = existsSync(join(dist, 'llms.txt')) ? readFileSync(join(dist, 'llms.txt'), 'utf8') : '';
if (!llmsTxt) {
  errors.push('dist/llms.txt missing');
} else {
  for (const page of Object.values(guidePages)) {
    if (!llmsTxt.includes(page.path)) {
      errors.push(`llms.txt missing ${page.path}`);
    }
  }
  if (!llmsTxt.includes('/compare/loginscout-vs-bitwarden')) {
    errors.push('llms.txt missing /compare/loginscout-vs-bitwarden');
  }
  if (!llmsTxt.includes('/compare/loginscout-vs-1password')) {
    errors.push('llms.txt missing /compare/loginscout-vs-1password');
  }
  if (!llmsTxt.includes('/compare/loginscout-vs-proton-pass')) {
    errors.push('llms.txt missing /compare/loginscout-vs-proton-pass');
  }
  if (!llmsTxt.includes('/compare/loginscout-vs-temp-mail')) {
    errors.push('llms.txt missing /compare/loginscout-vs-temp-mail');
  }
  if (!llmsTxt.includes('/compare/loginscout-vs-receive-sms')) {
    errors.push('llms.txt missing /compare/loginscout-vs-receive-sms');
  }
  if (!llmsTxt.includes('/integrations')) {
    errors.push('llms.txt missing /integrations');
  }
  for (const item of gameAccountHowTos) {
    if (!llmsTxt.includes(item.href)) {
      errors.push(`llms.txt missing ${item.href}`);
    }
  }
}

function pngDimensions(file) {
  const buf = readFileSync(file);
  if (buf.length < 24 || buf[0] !== 0x89 || buf[1] !== 0x50) return [0, 0];
  return [buf.readUInt32BE(16), buf.readUInt32BE(20)];
}

const brandsDir = join(dist, 'brands');
if (!existsSync(brandsDir)) {
  errors.push('dist/brands missing');
} else {
  for (const name of readdirSync(brandsDir)) {
    if (!name.endsWith('.png')) continue;
    const file = join(brandsDir, name);
    const size = statSync(file).size;
    if (size > 80 * 1024) {
      errors.push(`brand PNG too large for marquee/vault tiles: ${name} (${Math.round(size / 1024)}KB)`);
    }
    const [width, height] = pngDimensions(file);
    if (Math.max(width, height) > 320 && size > 25 * 1024) {
      errors.push(`brand PNG still oversized: ${name} ${width}x${height}`);
    }
  }
}

const robotsTxt = readFileSync(join(dist, 'robots.txt'), 'utf8');
if (!/Sitemap:\s*https:\/\/loginscout\.com\/sitemap\.xml/i.test(robotsTxt)) {
  errors.push('robots.txt missing Sitemap: https://loginscout.com/sitemap.xml');
}
if (!robotsTxt.includes(`${DEFAULT_INDEXNOW_KEY}.txt`)) {
  errors.push('robots.txt should mention the IndexNow key filename');
}
for (const disallowed of ['/app', '/admin', '/onboarding', '/redesign', '/api/']) {
  if (!robotsTxt.includes(`Disallow: ${disallowed}`)) {
    errors.push(`robots.txt missing Disallow: ${disallowed}`);
  }
}

const indexNowKeyFile = join(dist, `${DEFAULT_INDEXNOW_KEY}.txt`);
if (!existsSync(indexNowKeyFile)) {
  errors.push(`IndexNow key file missing: /${DEFAULT_INDEXNOW_KEY}.txt`);
} else if (readFileSync(indexNowKeyFile, 'utf8').trim() !== DEFAULT_INDEXNOW_KEY) {
  errors.push('IndexNow key file contents do not match the key filename');
}
if (INDEXNOW_KEY_PATH !== `/${DEFAULT_INDEXNOW_KEY}.txt`) {
  errors.push('sitemap-xml IndexNow path drifted from DEFAULT_INDEXNOW_KEY');
}

const headersFile = readFileSync(join(root, 'static/_headers'), 'utf8');
const sitemapHeaderBlock = (headersFile.match(/\/sitemap\.xml\r?\n(?:[ \t]+[^\r\n]+\r?\n)*/)?.[0] || '').trim();
if (!sitemapHeaderBlock.startsWith('/sitemap.xml')) {
  errors.push('static/_headers missing /sitemap.xml block');
} else {
  if (!/Cache-Control:\s*public/i.test(sitemapHeaderBlock)) {
    errors.push('sitemap _headers Cache-Control must stay public for crawlers');
  }
  if (/no-store/i.test(sitemapHeaderBlock)) {
    errors.push('sitemap _headers must not set no-store');
  }
  if (!sitemapHeaderBlock.includes('stale-if-error')) {
    errors.push('sitemap _headers should keep stale-if-error for crawler retries');
  }
  if (!SITEMAP_CACHE_CONTROL.includes('public') || /no-store/i.test(SITEMAP_CACHE_CONTROL)) {
    errors.push('SITEMAP_CACHE_CONTROL must stay public and must not be no-store');
  }
}

if (!existsSync(join(root, 'functions/sitemap.xml.js'))) {
  errors.push('functions/sitemap.xml.js missing (sitemap route must fail soft)');
}

const ogDefault = join(dist, 'og-image.jpg');
if (!existsSync(ogDefault)) errors.push('dist/og-image.jpg missing');
if (!existsSync(join(dist, 'raccoon-scout.webp'))) errors.push('dist/raccoon-scout.webp missing');
if (!existsSync(join(dist, 'raccoon-scout.png'))) errors.push('dist/raccoon-scout.png missing');
const raccoon560Webp = join(dist, 'raccoon-scout-560.webp');
const raccoon560Png = join(dist, 'raccoon-scout-560.png');
if (!existsSync(raccoon560Webp)) {
  errors.push('dist/raccoon-scout-560.webp missing');
} else if (statSync(raccoon560Webp).size > 45 * 1024) {
  errors.push(`raccoon 560 WebP too large: ${Math.round(statSync(raccoon560Webp).size / 1024)}KB`);
}
if (!existsSync(raccoon560Png)) {
  errors.push('dist/raccoon-scout-560.png missing');
}

const manifestFile = join(dist, 'site.webmanifest');
if (!existsSync(manifestFile)) {
  errors.push('dist/site.webmanifest missing');
} else {
  try {
    const manifest = JSON.parse(readFileSync(manifestFile, 'utf8'));
    const markIcon = (manifest.icons || []).find((icon) => String(icon.src || '').includes('login-scout-mark.png'));
    if (!markIcon || markIcon.sizes !== '128x128') {
      errors.push('site.webmanifest mark icon sizes should be 128x128');
    }
  } catch {
    errors.push('site.webmanifest is not valid JSON');
  }
}

const markPng = join(dist, 'login-scout-mark.png');
const markWebp = join(dist, 'login-scout-mark.webp');
if (!existsSync(markPng)) {
  errors.push('dist/login-scout-mark.png missing');
} else {
  const markSize = statSync(markPng).size;
  if (markSize > 28 * 1024) {
    errors.push(`header/org mark PNG too large: ${Math.round(markSize / 1024)}KB`);
  }
  const [markW, markH] = pngDimensions(markPng);
  if (Math.min(markW, markH) < 112) {
    errors.push(`Organization logo mark should be at least 112px (found ${markW}x${markH})`);
  }
}
if (!existsSync(markWebp)) {
  errors.push('dist/login-scout-mark.webp missing');
} else if (statSync(markWebp).size > 12 * 1024) {
  errors.push(`header mark WebP too large: ${Math.round(statSync(markWebp).size / 1024)}KB`);
}
const logoMarkSource = readFileSync(join(root, 'src/lib/redesign/components/LogoMark.svelte'), 'utf8');
if (!logoMarkSource.includes('login-scout-mark.webp')) {
  errors.push('LogoMark should serve login-scout-mark.webp');
}

function walkHtml(dir) {
  const out = [];
  for (const name of readdirSync(dir, { withFileTypes: true })) {
    const next = join(dir, name.name);
    if (name.isDirectory()) {
      if (name.name === '_app' || name.name === 'brands' || name.name === 'fonts') continue;
      out.push(...walkHtml(next));
    } else if (name.name.endsWith('.html')) {
      out.push(next);
    }
  }
  return out;
}

for (const file of walkHtml(dist)) {
  const rel = file.slice(dist.length).replace(/\\/g, '/');
  if (rel === '/404.html' || rel === '/200.html') continue;
  const path = rel === '/index.html' ? '/' : rel.replace(/\.html$/, '');
  const html = readFileSync(file, 'utf8');
  if (/href=["']https?:\/\/www\.loginscout\.com/i.test(html) || /href=["']http:\/\/(?:www\.)?loginscout\.com/i.test(html)) {
    errors.push(`${rel} contains www or http loginscout.com href (use apex https or a root-relative path)`);
  }
  if (!isPrivatePath(path)) continue;
  const loc = canonicalUrl(path);
  if (sitemapLocs.includes(loc)) {
    errors.push(`private HTML ${rel} listed in sitemap`);
  }
  if (!/noindex/i.test(html)) {
    errors.push(`private HTML ${rel} missing noindex`);
  }
}

if (errors.length) {
  console.error(`seo-check failed (${errors.length}):\n${errors.map((e) => `- ${e}`).join('\n')}`);
  process.exit(1);
}

console.log(`seo-check passed (${uniquePublicCatalog.length} public URLs)`);
