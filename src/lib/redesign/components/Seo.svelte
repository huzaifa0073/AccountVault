<script>
  import {
    DEFAULT_DESCRIPTION,
    DEFAULT_TITLE,
    OG_IMAGE,
    OG_IMAGE_HEIGHT,
    OG_IMAGE_WIDTH,
    SITE_NAME,
    absoluteUrl,
    breadcrumbJsonLd,
    canonicalUrl,
    isStructuredDataImage,
    jsonLdListHasType,
    organizationJsonLd,
    webPageJsonLd
  } from '$lib/seo.js';

  export let title = DEFAULT_TITLE;
  export let description = DEFAULT_DESCRIPTION;
  export let path = '/';
  export let image = OG_IMAGE;
  export let noindex = false;
  /** @type {Record<string, any> | Record<string, any>[] | null} */
  export let jsonLd = null;
  export let ogType = 'website';
  /** CollectionPage | AboutPage | ContactPage | WebPage */
  export let pageType = 'WebPage';
  /** @type {{ href: string, name: string }[]} */
  export let breadcrumbs = [];
  export let publishedTime = '';
  export let modifiedTime = '';

  $: canonical = canonicalUrl(path);
  $: imageUrl = absoluteUrl(isStructuredDataImage(image) ? image : OG_IMAGE);
  $: robots = noindex ? 'noindex, nofollow' : 'index, follow';
  $: incomingJsonLd = Array.isArray(jsonLd) ? jsonLd : jsonLd ? [jsonLd] : [];
  $: jsonLdList = noindex
    ? [
        ...incomingJsonLd,
        ...(breadcrumbs.length >= 2 ? [breadcrumbJsonLd(breadcrumbs)] : [])
      ]
    : [
        ...(jsonLdListHasType(incomingJsonLd, 'Organization') ? [] : [organizationJsonLd()]),
        ...(jsonLdListHasType(incomingJsonLd, 'WebPage')
          ? []
          : [webPageJsonLd({ path, title, description, type: pageType })]),
        ...incomingJsonLd,
        ...(breadcrumbs.length >= 2 ? [breadcrumbJsonLd(breadcrumbs)] : [])
      ];
</script>

<svelte:head>
  <title>{title}</title>
  <meta name="description" content={description} />
  <meta name="robots" content={robots} />
  <meta name="googlebot" content={robots} />
  <link rel="canonical" href={canonical} />

  <meta property="og:site_name" content={SITE_NAME} />
  <meta property="og:type" content={ogType} />
  <meta property="og:title" content={title} />
  <meta property="og:description" content={description} />
  <meta property="og:url" content={canonical} />
  <meta property="og:image" content={imageUrl} />
  <meta property="og:image:alt" content={title} />
  <meta property="og:image:width" content={String(OG_IMAGE_WIDTH)} />
  <meta property="og:image:height" content={String(OG_IMAGE_HEIGHT)} />
  <meta property="og:locale" content="en_US" />

  <meta name="twitter:card" content="summary_large_image" />
  <meta name="twitter:title" content={title} />
  <meta name="twitter:description" content={description} />
  <meta name="twitter:image" content={imageUrl} />
  <meta name="twitter:image:alt" content={title} />

  {#if publishedTime}
    <meta property="article:published_time" content={publishedTime} />
  {/if}
  {#if modifiedTime}
    <meta property="article:modified_time" content={modifiedTime} />
  {/if}

  <link rel="alternate" hreflang="en" href={canonical} />
  <link rel="alternate" hreflang="x-default" href={canonical} />

  {#each jsonLdList as node}
    {@html `<script type="application/ld+json">${JSON.stringify(node).replace(/</g, '\\u003c')}</script>`}
  {/each}
</svelte:head>
