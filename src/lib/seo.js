export const APEX_HOST = 'loginscout.com';
export const SITE_URL = `https://${APEX_HOST}`;
export const SITE_NAME = 'LoginScout';
export const DEFAULT_TITLE =
  'LoginScout | Account Login Vault (Free for 5 Accounts)';
export const DEFAULT_DESCRIPTION =
  'Keep email, social, work, and gaming logins together with passwords, 2FA, and recovery notes. Free for 5 accounts with encrypted sync. Premium adds a private temp mailbox and burner SMS.';
export const OG_IMAGE = '/og/loginscout.jpg?v=20261006-accounts';
export const OG_IMAGE_WIDTH = 1200;
export const OG_IMAGE_HEIGHT = 630;
/** Compact mark for Organization.logo — not the 2.4MB full lockup. */
export const ORG_LOGO = '/login-scout-mark.png';
export const CONTACT_EMAIL = 'hello@loginscout.com';
export const INSTAGRAM_URL = 'https://www.instagram.com/login_scout';
export const ORG_ID = `${SITE_URL}/#organization`;
export const WEBSITE_ID = `${SITE_URL}/#website`;
export const APP_ID = `${SITE_URL}/#app`;

/** @param {string} iso */
export function formatPostDate(iso) {
  const [year, month, day] = String(iso).split('-').map(Number);
  if (!year || !month || !day) return iso;
  return new Date(year, month - 1, day).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric'
  });
}

/** @param {string} pathname */
export function isVaultPath(pathname) {
  const path = String(pathname || '');
  return (
    path === '/login' ||
    path === '/signup' ||
    path === '/onboarding' ||
    path === '/admin' ||
    path.startsWith('/admin/') ||
    path === '/app' ||
    path.startsWith('/app/') ||
    path === '/redesign' ||
    path.startsWith('/redesign/') ||
    path === '/connect'
  );
}

/**
 * Pathname only: drop query/hash, force a leading slash, strip trailing slashes
 * except `/`. Accepts a path or a full URL (www/http included).
 * @param {string} path
 */
export function canonicalizePathname(path = '/') {
  const raw = String(path || '').trim() || '/';
  let pathname = '/';
  try {
    if (/^https?:\/\//i.test(raw)) {
      pathname = new URL(raw).pathname || '/';
    } else {
      pathname = raw.startsWith('/') ? raw : `/${raw}`;
    }
  } catch {
    pathname = raw.startsWith('/') ? raw : `/${raw}`;
  }
  pathname = pathname.split('?')[0].split('#')[0] || '/';
  if (pathname !== '/') pathname = pathname.replace(/\/+$/, '') || '/';
  return pathname;
}

/** @param {string} path */
export function canonicalUrl(path = '/') {
  const pathname = canonicalizePathname(path);
  return pathname === '/' ? `${SITE_URL}/` : `${SITE_URL}${pathname}`;
}

/**
 * True when `url` is already the marketing canonical: https apex, no www,
 * no query/hash, no trailing slash except the homepage.
 * @param {string} url
 */
export function isApexHttpsUrl(url) {
  try {
    const parsed = new URL(String(url || ''));
    if (parsed.protocol !== 'https:') return false;
    if (parsed.hostname !== APEX_HOST) return false;
    if (parsed.username || parsed.password) return false;
    if (parsed.search || parsed.hash) return false;
    const pathname = parsed.pathname || '/';
    if (pathname !== canonicalizePathname(pathname)) return false;
    return true;
  } catch {
    return false;
  }
}

/** @param {string} path */
export function absoluteUrl(path = '/') {
  const raw = String(path || '');
  if (/^https?:\/\//i.test(raw)) {
    try {
      const parsed = new URL(raw);
      if (parsed.hostname === APEX_HOST || parsed.hostname === `www.${APEX_HOST}`) {
        const apex = canonicalUrl(parsed.pathname || '/');
        return parsed.search ? `${apex}${parsed.search}` : apex;
      }
      return raw;
    } catch {
      return raw;
    }
  }
  const withSlash = raw.startsWith('/') ? raw : `/${raw}`;
  return `${SITE_URL}${withSlash}`;
}

/** @param {string} path */
export function isStructuredDataImage(path) {
  const file = String(path || '').split('?')[0].toLowerCase();
  return /\.(jpe?g|png|webp|gif|svg)$/.test(file);
}

export function organizationNode() {
  return {
    '@type': 'Organization',
    '@id': ORG_ID,
    name: SITE_NAME,
    legalName: 'LoginScout',
    url: SITE_URL,
    email: CONTACT_EMAIL,
    sameAs: [INSTAGRAM_URL],
    logo: {
      '@type': 'ImageObject',
      url: absoluteUrl(ORG_LOGO),
      width: 128,
      height: 128
    },
    address: {
      '@type': 'PostalAddress',
      addressLocality: 'Toronto',
      addressRegion: 'ON',
      addressCountry: 'CA'
    }
  };
}

export function websiteNode() {
  return {
    '@type': 'WebSite',
    '@id': WEBSITE_ID,
    url: SITE_URL,
    name: SITE_NAME,
    alternateName: ['LoginScout', 'Login Scout', 'loginscout.com'],
    description: DEFAULT_DESCRIPTION,
    inLanguage: 'en-US',
    publisher: { '@id': ORG_ID }
  };
}

export function softwareApplicationNode() {
  return {
    '@type': 'SoftwareApplication',
    '@id': APP_ID,
    name: SITE_NAME,
    alternateName: ['Login Scout', 'loginscout.com', 'LoginScout vault'],
    url: SITE_URL,
    applicationCategory: 'SecurityApplication',
    operatingSystem: 'Web',
    description: DEFAULT_DESCRIPTION,
    image: absoluteUrl(OG_IMAGE),
    brand: { '@type': 'Brand', name: SITE_NAME },
    provider: { '@id': ORG_ID },
    offers: [
      {
        '@type': 'Offer',
        name: 'Free',
        price: '0',
        priceCurrency: 'USD'
      },
      {
        '@type': 'Offer',
        name: 'Premium monthly',
        price: '4.99',
        priceCurrency: 'USD',
        unitText: 'MONTH'
      },
      {
        '@type': 'Offer',
        name: 'Premium yearly',
        price: '49',
        priceCurrency: 'USD',
        unitText: 'YEAR'
      }
    ]
  };
}

/** Homepage / global graph. Kept as organizationJsonLd() for existing imports. */
export function organizationJsonLd() {
  return {
    '@context': 'https://schema.org',
    '@graph': [organizationNode(), websiteNode(), softwareApplicationNode()]
  };
}

/**
 * Free in-browser tool (password generator, 2FA codes, ...). No ratings:
 * we do not publish reviews we have not collected.
 * @param {{ path: string, name: string, description: string, category?: string }} tool
 */
export function webApplicationJsonLd({ path, name, description, category = 'UtilitiesApplication' }) {
  const url = canonicalUrl(path);
  return {
    '@context': 'https://schema.org',
    '@type': 'WebApplication',
    '@id': `${url}#tool`,
    name,
    url,
    description,
    applicationCategory: category,
    operatingSystem: 'Any',
    browserRequirements: 'Requires JavaScript. Runs in the browser.',
    isAccessibleForFree: true,
    offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
    provider: { '@id': ORG_ID }
  };
}

/**
 * @param {{ path: string, title: string, description: string, type?: string }} page
 */
export function webPageJsonLd({ path, title, description, type = 'WebPage' }) {
  const url = canonicalUrl(path);
  const pageType = type && type !== 'WebPage' ? [type, 'WebPage'] : 'WebPage';
  return {
    '@context': 'https://schema.org',
    '@type': pageType,
    '@id': `${url}#webpage`,
    url,
    name: title,
    description,
    isPartOf: { '@id': WEBSITE_ID },
    about: { '@id': APP_ID }
  };
}

/** @param {unknown} node */
export function jsonLdHasType(node, type) {
  if (!node || typeof node !== 'object') return false;
  const value = /** @type {Record<string, unknown>} */ (node)['@type'];
  if (value === type) return true;
  if (Array.isArray(value) && value.includes(type)) return true;
  const graph = /** @type {Record<string, unknown>} */ (node)['@graph'];
  if (Array.isArray(graph)) return graph.some((item) => jsonLdHasType(item, type));
  return false;
}

/** @param {unknown} jsonLd */
export function jsonLdListHasType(jsonLd, type) {
  const nodes = Array.isArray(jsonLd) ? jsonLd : jsonLd ? [jsonLd] : [];
  return nodes.some((node) => jsonLdHasType(node, type));
}

/**
 * @param {{ href: string, name: string }[]} items
 */
export function breadcrumbJsonLd(items) {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map((item, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      name: item.name,
      item: canonicalUrl(item.href)
    }))
  };
}

/**
 * @param {{
 *   name: string,
 *   description?: string,
 *   path: string,
 *   items: { href: string, title?: string, name?: string }[]
 * }} list
 */
export function itemListJsonLd(list) {
  return {
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    name: list.name,
    ...(list.description ? { description: list.description } : {}),
    url: canonicalUrl(list.path),
    numberOfItems: list.items.length,
    itemListElement: list.items.map((item, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      name: item.title || item.name,
      url: canonicalUrl(item.href)
    }))
  };
}

/**
 * @param {{ question: string, answer: string }[]} faqs
 * @param {string} [pageUrl]
 */
export function faqJsonLd(faqs, pageUrl) {
  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    ...(pageUrl ? { url: pageUrl } : {}),
    mainEntity: faqs.map((item) => ({
      '@type': 'Question',
      name: item.question,
      acceptedAnswer: {
        '@type': 'Answer',
        text: item.answer
      }
    }))
  };
}

/**
 * @param {{
 *   name: string,
 *   description: string,
 *   steps: { title: string, body: string }[],
 *   path: string,
 *   image?: string
 * }} page
 */
export function howToJsonLd(page) {
  const url = canonicalUrl(page.path);
  return {
    '@context': 'https://schema.org',
    '@type': 'HowTo',
    name: page.name,
    description: page.description,
    url,
    mainEntityOfPage: url,
    ...(page.image && isStructuredDataImage(page.image) ? { image: absoluteUrl(page.image) } : {}),
    step: page.steps.map((step, index) => ({
      '@type': 'HowToStep',
      position: index + 1,
      name: step.title,
      text: step.body,
      url: `${url}#step-${index + 1}`
    }))
  };
}

/**
 * Article node for evergreen guides and game hubs (not blog posts). `citation`
 * lists the official pages the facts come from; `about` names the game.
 * @param {{
 *   path: string,
 *   title: string,
 *   description: string,
 *   image?: string,
 *   published: string,
 *   modified?: string,
 *   about?: Record<string, unknown>,
 *   citations?: string[]
 * }} page
 */
export function guideArticleJsonLd(page) {
  const url = canonicalUrl(page.path);
  return {
    '@context': 'https://schema.org',
    '@type': 'Article',
    '@id': `${url}#article`,
    headline: page.title.length > 110 ? `${page.title.slice(0, 107).trimEnd()}...` : page.title,
    description: page.description,
    ...(page.image && isStructuredDataImage(page.image) ? { image: absoluteUrl(page.image) } : {}),
    datePublished: page.published,
    dateModified: page.modified || page.published,
    mainEntityOfPage: url,
    url,
    inLanguage: 'en-US',
    author: { '@id': ORG_ID },
    publisher: { '@id': ORG_ID },
    ...(page.about ? { about: page.about } : {}),
    ...(page.citations?.length ? { citation: page.citations } : {})
  };
}

/**
 * @param {{ title: string, excerpt: string, image: string, date: string, slug: string }} post
 */
export function articleJsonLd(post) {
  const url = canonicalUrl(`/blog/${post.slug}`);
  return {
    '@context': 'https://schema.org',
    '@type': 'BlogPosting',
    headline: post.title,
    description: post.excerpt,
    image: absoluteUrl(post.image),
    datePublished: post.date,
    dateModified: post.updated || post.date,
    mainEntityOfPage: url,
    url,
    inLanguage: 'en-US',
    author: { '@id': ORG_ID },
    publisher: { '@id': ORG_ID }
  };
}
