<script>
  import Button from '../components/Button.svelte';
  import LandingFooter from '../components/LandingFooter.svelte';
  import LogoMark from '../components/LogoMark.svelte';
  import ThemeToggle from '../components/ThemeToggle.svelte';
  import { getRedesignTheme } from '../theme.js';

  export let kicker = '';
  export let title = '';
  export let lede = '';

  const { theme, toggleTheme } = getRedesignTheme();
</script>

<div class="min-h-[100dvh] bg-[var(--color-paper)] text-ink">
  <header class="border-b border-[var(--color-line)] bg-[var(--color-paper)]/90 backdrop-blur-md">
    <div class="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-5">
      <a href="/" class="flex items-center gap-2.5">
        <LogoMark size={28} />
        <span class="text-[15px] font-semibold tracking-[-0.02em]">LoginScout</span>
      </a>
      <div class="flex items-center gap-2">
        <ThemeToggle theme={$theme} on:click={toggleTheme} />
        <Button variant="ghost" size="sm" href="/">Home</Button>
        <Button size="sm" href="/signup">Get started</Button>
      </div>
    </div>
  </header>

  <main class="mx-auto max-w-2xl px-5 py-14 md:py-20">
    {#if kicker}
      <p class="text-[12px] font-medium uppercase tracking-[0.14em] text-mute">{kicker}</p>
    {/if}
    <h1 class="mt-3 text-[clamp(2rem,4vw,3rem)] font-semibold tracking-[-0.05em] text-ink">{title}</h1>
    {#if lede}
      <p class="mt-4 text-[16px] leading-relaxed text-mute">{lede}</p>
    {/if}
    <div class="mt-10 grid gap-5 text-[15px] leading-[1.7] text-ink-2">
      <slot />
    </div>
  </main>

  <LandingFooter />
</div>
