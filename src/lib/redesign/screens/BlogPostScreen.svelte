<script>
  import { page } from '$app/stores';
  import Button from '../components/Button.svelte';
  import LogoMark from '../components/LogoMark.svelte';
  import ThemeToggle from '../components/ThemeToggle.svelte';
  import { blogBodies, getBlogPost } from '../landing-content.js';
  import { getRedesignTheme } from '../theme.js';

  const { theme, toggleTheme } = getRedesignTheme();

  $: slug = $page.params.slug || '';
  $: post = getBlogPost(slug);
  $: paragraphs = blogBodies[slug] || [];
</script>

<div class="min-h-[100dvh] bg-[var(--color-paper)] text-ink">
  <header class="border-b border-[var(--color-line)] bg-[var(--color-paper)]/90 backdrop-blur-md">
    <div class="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-5">
      <a href="/" class="flex items-center gap-2.5">
        <LogoMark size={28} />
        <span class="text-[15px] font-semibold tracking-[-0.02em]">Account Vault</span>
      </a>
      <div class="flex items-center gap-2">
        <ThemeToggle theme={$theme} on:click={toggleTheme} />
        <Button variant="ghost" size="sm" href="/blog">Blog</Button>
        <Button size="sm" href="/signup">Get started</Button>
      </div>
    </div>
  </header>

  {#if post}
    <div class="border-b border-[var(--color-line)] bg-[var(--color-paper-2)]">
      <div class="relative mx-auto max-w-5xl overflow-hidden px-5 pt-8 md:pt-12">
        <a href="/blog" class="text-[13px] text-mute hover:text-ink">← All posts</a>
        <div class="mt-5 flex flex-wrap items-center gap-2 text-[12px] text-mute">
          <span class="font-medium text-ink-2">{post.tag}</span>
          <span>·</span>
          <span>{post.readTime}</span>
          <span>·</span>
          <span
            >{new Date(post.date).toLocaleDateString(undefined, {
              month: 'short',
              day: 'numeric',
              year: 'numeric'
            })}</span
          >
        </div>
        <h1
          class="mt-4 max-w-3xl text-[clamp(1.9rem,4vw,2.9rem)] font-semibold leading-[1.08] tracking-[-0.045em] text-ink"
        >
          {post.title}
        </h1>
        <p class="mt-4 max-w-2xl text-[17px] leading-relaxed text-mute">{post.excerpt}</p>
        <div
          class="mt-8 overflow-hidden rounded-[18px] border border-[var(--color-line)] bg-[var(--color-paper)] shadow-[0_20px_56px_rgba(0,0,0,0.1)]"
        >
          <img
            src={post.image}
            alt={post.imageAlt || ''}
            width="1600"
            height="900"
            class="aspect-[16/9] w-full object-cover"
            fetchpriority="high"
          />
        </div>
      </div>
      <div class="h-8 md:h-12"></div>
    </div>

    <main class="mx-auto max-w-2xl px-5 py-12 md:py-16">
      <div class="grid gap-5">
        {#each paragraphs as paragraph}
          <p class="text-[16px] leading-[1.7] text-ink-2">{paragraph}</p>
        {/each}
      </div>
      <div
        class="mt-12 rounded-[18px] border border-[var(--color-line)] bg-[var(--color-paper-2)] p-6"
      >
        <p class="text-[15px] font-medium text-ink">Ready to try it?</p>
        <p class="mt-1 text-[13px] text-mute">Create a free vault and keep logins, mail, and MFA together.</p>
        <div class="mt-4">
          <Button href="/signup">Create free vault</Button>
        </div>
      </div>
    </main>
  {:else}
    <main class="mx-auto max-w-2xl px-5 py-14 md:py-20">
      <h1 class="text-[28px] font-semibold tracking-[-0.04em]">Post not found</h1>
      <p class="mt-3 text-mute">That article is missing or the link is outdated.</p>
      <div class="mt-6">
        <Button href="/blog">Back to blog</Button>
      </div>
    </main>
  {/if}
</div>
