<script>
  import { onMount } from 'svelte';
  import Button from './Button.svelte';
  import LogoMark from './LogoMark.svelte';
  import ThemeToggle from './ThemeToggle.svelte';
  import { IconMenu2, IconX } from '../icons.js';
  import { getRedesignTheme } from '../theme.js';
  import { headerLinks } from '../nav.js';
  import { ensureMarketingAuth, headerAuthButtons, marketingAuth } from '$lib/auth-session.js';
  import { androidApp, androidAppLinks } from '../../../app/android-app-mode.js';

  const { theme, toggleTheme } = getRedesignTheme();
  let menuOpen = false;
  let scrollSentinel;
  let scrolled = false;

  // The Android app leaves out marketing pages like Pricing (Google Play rules).
  $: links = androidAppLinks(headerLinks, $androidApp);

  // Signed-out buttons show right away; a known session swaps them for "My vault".
  $: auth = $marketingAuth;
  $: authButtons = headerAuthButtons(auth.authenticated);
  $: mobileCta = auth.authenticated ? { href: '/app', label: 'My vault' } : { href: '/signup', label: 'Sign up free' };

  function closeMenu() {
    menuOpen = false;
  }

  onMount(() => {
    void ensureMarketingAuth();
    if (!scrollSentinel || !('IntersectionObserver' in window)) return;
    const observer = new IntersectionObserver(([entry]) => {
      scrolled = !entry.isIntersecting;
    });
    observer.observe(scrollSentinel);
    return () => observer.disconnect();
  });
</script>

<div bind:this={scrollSentinel} class="lp-scroll-sentinel" aria-hidden="true"></div>

<header class:lp-header-scrolled={scrolled} class="lp-header sticky top-0 z-40 border-b border-[var(--color-line)]/80 bg-[color-mix(in_oklab,var(--color-paper)_86%,transparent)] backdrop-blur-xl">
  <div class="mx-auto flex h-[68px] max-w-6xl items-center justify-between gap-4 px-5">
    <a href="/" class="flex shrink-0 items-center gap-2.5 text-ink" aria-label="LoginScout home">
      <LogoMark size={36} />
      <span class="text-[15px] font-semibold tracking-[-0.03em]">LoginScout</span>
    </a>

    <nav class="hidden items-center gap-6 text-[13px] font-medium text-mute lg:flex" aria-label="Primary navigation">
      {#each links as link}
        <a href={link.href} class="transition-colors duration-150 hover:text-ink focus-visible:text-ink">{link.label}</a>
      {/each}
    </nav>

    <div class="hidden items-center gap-1.5 sm:flex">
      <ThemeToggle theme={$theme} on:click={toggleTheme} />
      <div class="flex min-h-9 min-w-[11.5rem] items-center justify-end gap-1.5">
        {#each authButtons as cta (cta.label)}
          <Button variant={cta.variant} size="sm" href={cta.href}>{cta.label}</Button>
        {/each}
      </div>
    </div>

    <div class="flex items-center gap-1.5 sm:hidden">
      <Button size="sm" href={mobileCta.href}>{mobileCta.label}</Button>
      <ThemeToggle theme={$theme} on:click={toggleTheme} size="sm" />
      <button
        type="button"
        class="inline-flex h-8 w-8 items-center justify-center rounded-full text-ink transition-colors hover:bg-[var(--color-paper-3)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-focus)]"
        aria-label={menuOpen ? 'Close navigation' : 'Open navigation'}
        aria-expanded={menuOpen}
        aria-controls="landing-mobile-nav"
        on:click={() => (menuOpen = !menuOpen)}
      >
        {#if menuOpen}
          <IconX size={18} stroke={1.8} />
        {:else}
          <IconMenu2 size={19} stroke={1.8} />
        {/if}
      </button>
    </div>
  </div>

  {#if menuOpen}
    <nav id="landing-mobile-nav" class="border-t border-[var(--color-line)] bg-[var(--color-paper)] px-5 py-4 sm:hidden" aria-label="Mobile navigation">
      <div class="mx-auto grid max-w-6xl gap-1">
        {#each links as link}
          <a href={link.href} class="rounded-[10px] px-3 py-2.5 text-[15px] font-medium text-ink hover:bg-[var(--color-paper-3)]" on:click={closeMenu}>
            {link.label}
          </a>
        {/each}
        <div
          class="mt-2 grid grid-cols-2 gap-2 border-t border-[var(--color-line)] pt-3"
          class:auth-ctas-single={auth.authenticated}
        >
          {#each authButtons as cta (cta.label)}
            <Button variant={cta.variant === 'ghost' ? 'secondary' : cta.variant} size="md" href={cta.href}>{cta.label}</Button>
          {/each}
        </div>
      </div>
    </nav>
  {/if}
</header>

<style>
  .lp-scroll-sentinel {
    position: absolute;
    top: 0;
    left: 0;
    width: 1px;
    height: 1px;
    pointer-events: none;
  }

  .lp-header {
    transition: background-color 200ms ease, border-color 200ms ease, box-shadow 200ms ease;
  }

  :global(:root[data-theme='light'] .rd-root:not(.dark)) .lp-header {
    border-color: transparent;
    background: color-mix(in oklab, #f8faf8 78%, transparent);
    box-shadow: none;
  }

  :global(:root[data-theme='light'] .rd-root:not(.dark)) .lp-header-scrolled {
    border-color: rgba(75, 96, 82, 0.2);
    background: color-mix(in oklab, #f8faf8 94%, transparent);
    box-shadow: 0 8px 28px rgba(33, 53, 40, 0.075);
  }

  .auth-ctas-single :global(a) {
    grid-column: 1 / -1;
  }

  @media (prefers-reduced-motion: reduce) {
    .lp-header { transition: none; }
  }
</style>
