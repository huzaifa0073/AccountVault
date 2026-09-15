<script>
  import Seo from '$redesign/components/Seo.svelte';
  import BlogScreen from '$redesign/screens/BlogScreen.svelte';
  import { blogPosts } from '$redesign/landing-content.js';
  import { itemListJsonLd } from '$lib/seo.js';
</script>

<Seo
  title="Blog · LoginScout — gaming logins, temp email, MFA, and encryption"
  description="Guides on organizing gaming logins, temporary email for signups, burner numbers, MFA imports, and local encryption."
  path="/blog"
  pageType="CollectionPage"
  jsonLd={itemListJsonLd({
    name: 'LoginScout blog',
    description: 'Guides on organizing gaming logins, temporary email, MFA imports, and local encryption.',
    path: '/blog',
    items: blogPosts.map((post) => ({ href: `/blog/${post.slug}`, title: post.title }))
  })}
  breadcrumbs={[
    { href: '/', name: 'Home' },
    { href: '/blog', name: 'Blog' }
  ]}
/>

<BlogScreen />
