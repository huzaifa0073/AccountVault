<script>
  import BlogPostScreen from '$redesign/screens/BlogPostScreen.svelte';
  import { page } from '$app/stores';
  import { getBlogPost } from '$redesign/landing-content.js';

  $: post = getBlogPost($page.params.slug || '');
</script>

<svelte:head>
  <title>{post ? `${post.title} · Account Vault` : 'Post · Account Vault'}</title>
  {#if post}
    <meta name="description" content={post.excerpt} />
  {/if}
</svelte:head>

<BlogPostScreen />
