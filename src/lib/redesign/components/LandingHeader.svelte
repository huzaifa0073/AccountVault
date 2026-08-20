<script>
  import Button from './Button.svelte';
  import LogoMark from './LogoMark.svelte';
  import ThemeToggle from './ThemeToggle.svelte';
  import { getRedesignTheme } from '../theme.js';

  const { theme, toggleTheme } = getRedesignTheme();
</script>

<header
  class="relative z-20 border-b border-[var(--color-line)]/80 bg-[var(--color-paper)]/80 backdrop-blur-md"
>
  <div class="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-5">
    <a href="/" class="flex items-center gap-2.5">
      <LogoMark size={30} />
      <span class="text-[15px] font-semibold tracking-[-0.02em]">LoginScout</span>
    </a>
    <nav class="hidden items-center gap-6 text-[13px] text-mute md:flex">
      <a href="/#product" class="transition-colors hover:text-ink">Product</a>
      <a href="/#trusted" class="transition-colors hover:text-ink">Platforms</a>
      <a href="/#stories" class="transition-colors hover:text-ink">Stories</a>
      <a href="/blog" class="transition-colors hover:text-ink">Blog</a>
      <a href="/#pricing" class="transition-colors hover:text-ink">Pricing</a>
    </nav>
    <div class="flex items-center gap-2">
      <ThemeToggle theme={$theme} on:click={toggleTheme} />
      <Button variant="ghost" size="sm" href="/login">Sign in</Button>
      <Button size="sm" href="/signup">Get started</Button>
    </div>
  </div>
</header>
