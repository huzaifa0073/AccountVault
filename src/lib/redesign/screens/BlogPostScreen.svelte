<script>
  import { page } from '$app/stores';
  import Button from '../components/Button.svelte';
  import Breadcrumbs from '../components/Breadcrumbs.svelte';
  import LandingFooter from '../components/LandingFooter.svelte';
  import LandingHeader from '../components/LandingHeader.svelte';
  import { blogBodies, getBlogPost } from '../landing-content.js';
  import { formatPostDate } from '$lib/seo.js';
  import { linkSegments } from '../../../content/blog/format.js';
  import { hubLinksFor } from '../hubs/links.js';

  $: slug = $page.params.slug || '';
  $: post = getBlogPost(slug);
  // The game hub or 2FA guide for this post's platform goes first, then the post's own picks.
  $: relatedLinks = post
    ? [...hubLinksFor(`/blog/${post.slug}`), ...(post.related || [])].filter(
        (link, i, all) => all.findIndex((other) => other.href === link.href) === i
      )
    : [];
  $: paragraphs = blogBodies[slug] || [];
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

<div class="min-h-[100dvh] bg-[var(--color-paper)] text-ink">
  <LandingHeader />
  <Breadcrumbs items={crumbs} />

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
            >{formatPostDate(post.updated || post.date)}</span
          >
        </div>
        <h1
          class="mt-4 max-w-3xl text-[clamp(1.7rem,3vw,2.3rem)] font-semibold leading-[1.1] tracking-[-0.03em] text-ink"
        >
          {post.title}
        </h1>
        <p class="mt-4 max-w-2xl text-[17px] leading-relaxed text-mute">{post.excerpt}</p>
        <div
          class="mt-8 overflow-hidden rounded-[18px] border border-[var(--color-line)] bg-[var(--color-paper)] shadow-[0_20px_56px_rgba(0,0,0,0.1)]"
        >
          <picture>
            {#if post.imageWebp}
              <source srcset={post.imageWebp} type="image/webp" />
            {/if}
            <img
              src={post.image}
              alt={post.imageAlt || ''}
              width="1600"
              height="900"
              class="aspect-[16/9] w-full object-cover"
              fetchpriority="high"
              loading="eager"
              decoding="async"
            />
          </picture>
        </div>
      </div>
      <div class="h-8 md:h-12"></div>
    </div>

    <main class="mx-auto max-w-2xl px-5 py-12 md:py-16">
      {#if post.body}
        <div class="grid gap-5">
          {#each post.body as block}
            {#if block.type === 'h2'}
              <h2 class="mt-6 text-[22px] font-semibold tracking-[-0.03em] text-ink">{block.text}</h2>
            {:else if block.type === 'h3'}
              <h3 class="mt-2 text-[17px] font-semibold tracking-[-0.02em] text-ink">{block.text}</h3>
            {:else if block.type === 'ul' || block.type === 'ol'}
              <svelte:element
                this={block.type}
                class="grid gap-2 pl-5 text-[16px] leading-[1.7] text-ink-2 {block.type === 'ol' ? 'list-decimal' : 'list-disc'}"
              >
                {#each block.items as item}
                  <li>{#each linkSegments(item) as seg}{#if 'href' in seg}<a class="text-ink underline underline-offset-4" href={seg.href}>{seg.text}</a>{:else}{seg.text}{/if}{/each}</li>
                {/each}
              </svelte:element>
            {:else if block.type === 'tip'}
              <p class="rounded-[14px] border border-[var(--color-line)] bg-[var(--color-paper-2)] px-4 py-3 text-[15px] leading-[1.65] text-ink">
                {#each linkSegments(block.text) as seg}{#if 'href' in seg}<a class="underline underline-offset-4" href={seg.href}>{seg.text}</a>{:else}{seg.text}{/if}{/each}
              </p>
            {:else}
              <p class="text-[16px] leading-[1.7] text-ink-2">
                {#each linkSegments(block.text) as seg}{#if 'href' in seg}<a class="text-ink underline underline-offset-4" href={seg.href}>{seg.text}</a>{:else}{seg.text}{/if}{/each}
              </p>
            {/if}
          {/each}
        </div>
      {:else}
        <div class="grid gap-5">
          {#each paragraphs as paragraph}
            <p class="text-[16px] leading-[1.7] text-ink-2">{paragraph}</p>
          {/each}
        </div>
      {/if}
      {#if post.faqs?.length}
        <section class="mt-12" aria-labelledby="post-faq-heading">
          <h2 id="post-faq-heading" class="text-[20px] font-semibold tracking-[-0.04em] text-ink">
            Questions people ask
          </h2>
          <dl class="mt-6 grid gap-6">
            {#each post.faqs as item}
              <div>
                <dt class="text-[16px] font-semibold tracking-[-0.03em] text-ink">{item.question}</dt>
                <dd class="mt-2 text-[15px] leading-relaxed text-mute">{item.answer}</dd>
              </div>
            {/each}
          </dl>
        </section>
      {/if}
      <div
        class="mt-12 rounded-[18px] border border-[var(--color-line)] bg-[var(--color-paper-2)] p-6"
      >
        <p class="text-[15px] font-medium text-ink">Ready to try it?</p>
        <p class="mt-1 text-[13px] text-mute">Create a free vault and keep logins, mail, and MFA together.</p>
        <div class="mt-4 flex flex-wrap gap-3">
          <Button href="/signup">Create free vault</Button>
          <Button variant="secondary" href="/temporary-email">Permanent temp mail</Button>
          <Button variant="secondary" href="/burner-numbers">Burner numbers</Button>
          <Button variant="secondary" href="/guides">Guides</Button>
        </div>
        {#if relatedLinks.length}
          <p class="mt-4 text-[13px] text-mute">
            Related:
            {#each relatedLinks as link, i}{#if i}{' · '}{/if}<a class="underline underline-offset-4 hover:text-ink" href={link.href}>{link.label}</a>{/each}
          </p>
        {:else if post.slug === 'organize-gaming-logins'}
          <p class="mt-4 text-[13px] text-mute">
            Related:
            <a class="underline underline-offset-4 hover:text-ink" href="/guides/organize-gaming-alt-accounts"
              >How to organize gaming alt accounts</a
            >
            ·
            <a class="underline underline-offset-4 hover:text-ink" href="/guides/temp-email-for-game-signups"
              >Temp email for game signups</a
            >
            ·
            <a class="underline underline-offset-4 hover:text-ink" href="/guides/burner-sms-for-game-signups"
              >Burner SMS for game signups</a
            >
            ·
            <a class="underline underline-offset-4 hover:text-ink" href="/compare/loginscout-vs-bitwarden"
              >LoginScout vs Bitwarden</a
            >
          </p>
        {:else if post.slug === 'temp-mail-for-signups'}
          <p class="mt-4 text-[13px] text-mute">
            Related:
            <a class="underline underline-offset-4 hover:text-ink" href="/guides/temp-email-for-game-signups"
              >Temp email for game signups</a
            >
            ·
            <a class="underline underline-offset-4 hover:text-ink" href="/compare/loginscout-vs-temp-mail"
              >LoginScout vs public temp-mail</a
            >
            ·
            <a class="underline underline-offset-4 hover:text-ink" href="/compare/loginscout-vs-proton-pass"
              >LoginScout vs Proton Pass</a
            >
            ·
            <a class="underline underline-offset-4 hover:text-ink" href="/guides/burner-sms-for-game-signups"
              >Burner SMS for game signups</a
            >
          </p>
        {:else if post.slug === 'local-encryption-basics'}
          <p class="mt-4 text-[13px] text-mute">
            Related:
            <a class="underline underline-offset-4 hover:text-ink" href="/security">Security</a>
            ·
            <a class="underline underline-offset-4 hover:text-ink" href="/privacy">Privacy</a>
            ·
            <a class="underline underline-offset-4 hover:text-ink" href="/how-it-works">How it works</a>
          </p>
        {:else if post.slug === 'mfa-import-checklist'}
          <p class="mt-4 text-[13px] text-mute">
            Related:
            <a class="underline underline-offset-4 hover:text-ink" href="/authenticator">Authenticator</a>
            ·
            <a class="underline underline-offset-4 hover:text-ink" href="/guides/organize-gaming-alt-accounts"
              >Organize gaming alt accounts</a
            >
            ·
            <a class="underline underline-offset-4 hover:text-ink" href="/security">Security</a>
          </p>
        {/if}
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
  <LandingFooter />
</div>
