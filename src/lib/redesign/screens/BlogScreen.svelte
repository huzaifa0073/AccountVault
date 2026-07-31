<script>
  import Button from '../components/Button.svelte';
  import LogoMark from '../components/LogoMark.svelte';
  import ThemeToggle from '../components/ThemeToggle.svelte';
  import { blogPosts } from '../landing-content.js';
  import { getRedesignTheme } from '../theme.js';

  const { theme, toggleTheme } = getRedesignTheme();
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
        <Button variant="ghost" size="sm" href="/">Home</Button>
        <Button size="sm" href="/signup">Get started</Button>
      </div>
    </div>
  </header>

  <main class="mx-auto max-w-6xl px-5 py-14 md:py-20">
    <p class="text-[12px] font-medium uppercase tracking-[0.14em] text-mute">Blog</p>
    <h1 class="mt-3 text-[clamp(2rem,4vw,3.2rem)] font-semibold tracking-[-0.05em] text-ink">
      Notes from the vault
    </h1>
    <p class="mt-3 max-w-xl text-[16px] leading-relaxed text-mute">
      Guides on organizing logins, disposable mail, MFA migrations, and encryption basics.
    </p>

    <div class="mt-12 grid gap-5 md:grid-cols-2">
      {#each blogPosts as post (post.slug)}
        <a
          href="/blog/{post.slug}"
          class="group overflow-hidden rounded-[18px] border border-[var(--color-line)] bg-[var(--color-paper)] transition-[border-color,transform,box-shadow] duration-200 hover:-translate-y-0.5 hover:border-[var(--color-mute-2)] hover:shadow-[0_18px_48px_rgba(0,0,0,0.08)]"
        >
          <div class="relative aspect-[16/9] overflow-hidden bg-[var(--color-paper-2)]">
            <img
              src={post.image}
              alt={post.imageAlt || ''}
              width="800"
              height="450"
              class="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
              loading="lazy"
            />
            <span
              class="absolute left-3 top-3 rounded-full bg-[color-mix(in_oklab,var(--color-ink)_72%,transparent)] px-2.5 py-1 text-[11px] font-medium text-paper backdrop-blur-sm"
            >
              {post.tag}
            </span>
          </div>
          <div class="p-5 md:p-6">
            <div class="flex flex-wrap items-center gap-2 text-[12px] text-mute">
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
            <h2 class="mt-2 text-[20px] font-semibold tracking-[-0.035em] text-ink md:text-[22px]">
              {post.title}
            </h2>
            <p class="mt-2 text-[14px] leading-relaxed text-mute md:text-[15px]">{post.excerpt}</p>
          </div>
        </a>
      {/each}
    </div>
  </main>
</div>
