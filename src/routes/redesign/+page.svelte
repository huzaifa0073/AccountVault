<script>
  import LogoMark from '$redesign/components/LogoMark.svelte';
  import Button from '$redesign/components/Button.svelte';
  import Badge from '$redesign/components/Badge.svelte';
  import ThemeToggle from '$redesign/components/ThemeToggle.svelte';
  import { getRedesignTheme } from '$redesign/theme.js';

  const { theme, toggleTheme } = getRedesignTheme();

  const screens = [
    { href: '/redesign/landing', title: 'Landing', body: 'Marketing hero, features, pricing' },
    { href: '/redesign/login', title: 'Sign in', body: 'Google, username and password' },
    { href: '/redesign/signup', title: 'Sign up', body: 'Create vault with confirm password' },
    { href: '/redesign/onboarding', title: 'Onboarding', body: 'Seven steps with plan picker' },
    { href: '/redesign/app', title: 'Library', body: 'Cards, detail, add and edit panels' },
    { href: '/redesign/app/settings', title: 'Settings', body: 'Profile, plan, security, vault data' },
    { href: '/redesign/app/temp-mail', title: 'Temp mail', body: 'Addresses, codes, message reader' },
    { href: '/redesign/components', title: 'Components', body: 'Every primitive in one gallery' }
  ];
</script>

<svelte:head>
  <title>Redesign · LoginScout</title>
</svelte:head>

<div class="mx-auto max-w-3xl px-5 py-12">
  <div class="flex items-start justify-between gap-4">
    <div class="rd-enter">
      <div class="flex items-center gap-2.5">
        <LogoMark size={32} />
        <div>
          <p class="text-[15px] font-semibold tracking-[-0.02em]">LoginScout</p>
          <p class="text-[12px] uppercase tracking-[0.1em] text-mute">Redesign lab</p>
        </div>
      </div>
      <h1 class="mt-8 text-[clamp(1.7rem,3.6vw,2.4rem)] font-semibold tracking-[-0.035em] leading-[1.08]">
        Flat, black & white.<br />Dumb UI only.
      </h1>
      <p class="mt-4 max-w-xl text-[15px] leading-relaxed text-mute">
        Isolated Tailwind prototype inspired by Vercel, xAI, OpenAI, Wealthsimple, and Questrade. No vault logic —
        wire state later.
      </p>
      <div class="mt-6 flex flex-wrap gap-2">
        <Badge>Tailwind</Badge>
        <Badge>No gradients</Badge>
        <Badge>SF / Inter</Badge>
        <Badge>Isolated</Badge>
      </div>
    </div>
    <ThemeToggle theme={$theme} on:click={toggleTheme} />
  </div>

  <div class="rd-enter rd-enter-delay-1 mt-10 grid gap-3 sm:grid-cols-2">
    {#each screens as screen, i}
      <a
        href={screen.href}
        class="rounded-[var(--radius-lg)] border border-[var(--color-line)] bg-[var(--color-paper)] p-5 transition-colors duration-150 hover:border-[var(--color-mute-2)]"
        style="animation-delay: {80 + i * 40}ms"
      >
        <h2 class="text-[15px] font-semibold tracking-[-0.02em]">{screen.title}</h2>
        <p class="mt-1 text-[13px] text-mute">{screen.body}</p>
      </a>
    {/each}
  </div>

  <div class="mt-10 flex flex-wrap gap-3">
    <Button href="/redesign/landing">Open landing</Button>
    <Button variant="secondary" href="/">Back to live app</Button>
  </div>
</div>
