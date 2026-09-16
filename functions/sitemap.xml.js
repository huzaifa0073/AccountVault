import { serveSitemap } from './_shared/sitemap.js';

/** Dedicated /sitemap.xml route so a missing static file cannot 500 crawlers. */
export function onRequest(context) {
  return serveSitemap(context);
}
