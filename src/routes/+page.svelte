<script>
  import ClientSessionRedirect from '$lib/ClientSessionRedirect.svelte';
  import Seo from '$redesign/components/Seo.svelte';
  import LandingScreen from '$redesign/screens/LandingScreen.svelte';
  import { DEFAULT_DESCRIPTION, DEFAULT_TITLE, canonicalUrl, faqJsonLd, organizationJsonLd } from '$lib/seo.js';
  import { homeFaqs } from '$redesign/seo-pages.js';

  const assetEpoch = '2026-08-26a';
</script>

<Seo
  title={DEFAULT_TITLE}
  description={DEFAULT_DESCRIPTION}
  path="/"
  jsonLd={[organizationJsonLd(), faqJsonLd(homeFaqs, canonicalUrl('/'))]}
/>

<svelte:head>
  <meta name="av-asset-epoch" content={assetEpoch} />
  <link
    rel="preload"
    as="image"
    href="/raccoon-scout-560.webp?v=20260925"
    type="image/webp"
    imagesrcset="/raccoon-scout-560.webp?v=20260925 560w, /raccoon-scout.webp?v=20260925 900w"
    imagesizes="(max-width: 768px) 90vw, 560px"
    fetchpriority="high"
  />
</svelte:head>

<ClientSessionRedirect />

<LandingScreen />
