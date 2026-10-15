/**
 * Blog posts as data. Each post is one module in this folder, listed in index.js.
 * The quality gate in tests/blog-content.test.mjs runs on every post, so a post
 * that breaks the rules fails `npm test` and never ships.
 *
 * @typedef {{ type: 'p', text: string }
 *   | { type: 'h2', text: string }
 *   | { type: 'h3', text: string }
 *   | { type: 'ul', items: string[] }
 *   | { type: 'ol', items: string[] }
 *   | { type: 'tip', text: string }} BlogBlock
 *
 * Text may contain internal links written as [label](/path). Only paths that
 * start with "/" are links; anything else stays plain text. No HTML.
 *
 * @typedef {{
 *   slug: string,
 *   title: string,
 *   excerpt: string,
 *   keyword: string,
 *   date: string,
 *   updated?: string,
 *   tag: 'Guides' | 'Security' | 'Product',
 *   imageAlt: string,
 *   body: BlogBlock[],
 *   faqs: { question: string, answer: string }[],
 *   related: { href: string, label: string }[]
 * }} BlogPostSource
 */

const LINK = /\[([^\]\n]+)\]\((\/[^)\s]*)\)/g;

/**
 * Split text into plain and link segments for safe rendering.
 * @param {string} text
 * @returns {({ text: string } | { text: string, href: string })[]}
 */
export function linkSegments(text) {
  const out = [];
  let last = 0;
  for (const match of String(text).matchAll(LINK)) {
    if (match.index > last) out.push({ text: text.slice(last, match.index) });
    out.push({ text: match[1], href: match[2] });
    last = match.index + match[0].length;
  }
  if (last < text.length) out.push({ text: text.slice(last) });
  return out;
}

/** Visible words in a post body (links count by their label). @param {BlogBlock[]} body */
export function bodyText(body) {
  return body
    .flatMap((block) => ('items' in block ? block.items : [block.text]))
    .map((text) => linkSegments(text).map((s) => s.text).join(''))
    .join('\n');
}

/** @param {BlogBlock[]} body */
export function wordCount(body) {
  return bodyText(body).split(/\s+/).filter(Boolean).length;
}

/** Every internal path linked from a post body. @param {BlogBlock[]} body */
export function bodyLinks(body) {
  return body
    .flatMap((block) => ('items' in block ? block.items : [block.text]))
    .flatMap((text) => linkSegments(text).filter((s) => 'href' in s).map((s) => s.href));
}

/**
 * Shape a post module into what the blog pages render.
 * @param {BlogPostSource} source
 */
export function toBlogPost(source) {
  return {
    ...source,
    readTime: `${Math.max(3, Math.round(wordCount(source.body) / 220))} min`,
    image: `/blog/${source.slug}.jpg`,
    imageWebp: `/blog/${source.slug}.webp`
  };
}
