<script>
  import Seo from '$redesign/components/Seo.svelte';
  import BlogPostScreen from '$redesign/screens/BlogPostScreen.svelte';
  import { page } from '$app/stores';
  import { getBlogPost } from '$redesign/landing-content.js';
  import { articleJsonLd, canonicalUrl, DEFAULT_DESCRIPTION, faqJsonLd } from '$lib/seo.js';

  $: post = getBlogPost($page.params.slug || '');
  $: crumbs = post
    ? [
        { href: '/', name: 'Home' },
        { href: '/blog', name: 'Blog' },
        { href: `/blog/${post.slug}`, name: post.title }
      ]
    : [
        { href: '/', name: 'Home' },
        { href: '/blog', name: 'Blog' }
      ];
</script>

{#if post}
  <Seo
    title={`${post.title} · LoginScout`}
    description={post.excerpt}
    path={`/blog/${post.slug}`}
    image={post.image}
    ogType="article"
    jsonLd={[
      articleJsonLd(post),
      ...(post.faqs?.length ? [faqJsonLd(post.faqs, canonicalUrl(`/blog/${post.slug}`))] : [])
    ]}
    breadcrumbs={crumbs}
    publishedTime={post.date}
    modifiedTime={post.updated || post.date}
  />
{:else}
  <Seo
    title="Post · LoginScout"
    description={DEFAULT_DESCRIPTION}
    path={`/blog/${$page.params.slug || ''}`}
    noindex={true}
    breadcrumbs={crumbs}
  />
{/if}

<BlogPostScreen />
