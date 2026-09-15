<script>
  import Seo from '$redesign/components/Seo.svelte';
  import BlogScreen from '$redesign/screens/BlogScreen.svelte';
</script>

<Seo
  title="Blog · LoginScout — gaming logins, temp email, MFA, and encryption"
  description="Guides on organizing gaming logins, temporary email for signups, burner numbers, MFA imports, and local encryption."
  path="/blog"
  breadcrumbs={[
    { href: '/', name: 'Home' },
    { href: '/blog', name: 'Blog' }
  ]}
/>

<BlogScreen />
