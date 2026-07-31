<script>
  import Button from '../components/Button.svelte';
  import LogoMark from '../components/LogoMark.svelte';
  import ThemeToggle from '../components/ThemeToggle.svelte';
  import AccountCard from '../components/AccountCard.svelte';
  import { demoAccounts, demoFeatures, demoPlans } from '../demo-data.js';
  import { getRedesignTheme } from '../theme.js';
  import { IconCheck, IconDeviceGamepad2, IconMail, IconShieldLock, IconWorld } from '../icons.js';

  const { theme, toggleTheme } = getRedesignTheme();
  const featureIcons = [IconShieldLock, IconDeviceGamepad2, IconMail, IconWorld];
</script>

<div class="min-h-[100dvh] bg-[var(--color-paper)] text-ink">
  <header
    class="sticky top-0 z-20 border-b border-[var(--color-line)] bg-[var(--color-paper)]/95 backdrop-blur-sm"
  >
    <div class="mx-auto grid h-16 max-w-6xl grid-cols-[1fr_auto_1fr] items-center px-5">
      <a href="/" class="flex items-center gap-2.5 justify-self-start">
        <LogoMark size={30} />
        <span class="text-[15px] font-semibold tracking-[-0.02em]">Account Vault</span>
      </a>
      <nav class="flex items-center gap-6 text-[13px] text-mute max-md:hidden">
        <a href="/#features" class="hover:text-ink">Features</a>
        <a href="/#pricing" class="hover:text-ink">Pricing</a>
        <a href="/onboarding" class="hover:text-ink">Tour</a>
      </nav>
      <div class="flex items-center justify-end gap-2">
        <ThemeToggle theme={$theme} on:click={toggleTheme} />
        <Button variant="ghost" size="sm" href="/login">Sign in</Button>
        <Button size="sm" href="/signup">Get started</Button>
      </div>
    </div>
  </header>

  <section class="mx-auto max-w-6xl px-5 pb-20 pt-16 md:pt-24">
    <div class="rd-enter mx-auto max-w-3xl text-center">
      <p class="mb-4 text-[12px] font-medium uppercase tracking-[0.14em] text-mute">
        Private account library
      </p>
      <h1
        class="max-w-none text-[clamp(2.5rem,6vw,4.5rem)] font-semibold leading-[1.05] tracking-[-0.05em] text-ink"
      >
        More accounts.<br />More control.
      </h1>
      <p class="mx-auto mt-5 max-w-xl text-[17px] leading-relaxed text-mute">
        A flat, focused vault for gaming and service logins — encrypted on this device, organized like a library.
      </p>
      <div class="mt-8 flex flex-wrap items-center justify-center gap-3">
        <Button size="lg" href="/signup">Create free vault</Button>
        <Button variant="secondary" size="lg" href="/login">Sign in</Button>
      </div>
    </div>

    <div
      class="rd-enter mt-14 overflow-hidden rounded-[var(--radius-lg)] border border-[var(--color-line)] bg-[var(--color-paper-2)] p-4 sm:p-6"
      style="animation-delay: 80ms"
    >
      <div class="mb-4 flex items-center justify-between gap-3 px-1">
        <div class="flex items-center gap-2">
          <LogoMark size={22} />
          <span class="text-[13px] font-medium text-ink">Library</span>
        </div>
        <span class="text-[12px] text-mute">3 saved</span>
      </div>
      <div class="grid gap-3 md:grid-cols-3">
        {#each demoAccounts.slice(0, 3) as account (account.id)}
          <AccountCard {account} />
        {/each}
      </div>
    </div>
  </section>

  <section id="features" class="border-t border-[var(--color-line)] bg-[var(--color-paper-2)] py-20">
    <div class="mx-auto max-w-6xl px-5">
      <h2 class="text-[clamp(1.6rem,3vw,2.2rem)] font-semibold tracking-[-0.04em] text-ink">
        Built for how you actually save accounts
      </h2>
      <p class="mt-3 max-w-xl text-[15px] text-mute">
        No dashboard clutter. One job per surface — find, open, copy, move on.
      </p>
      <div class="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {#each demoFeatures as feature, i}
          <div class="rounded-[var(--radius-md)] border border-[var(--color-line)] bg-[var(--color-paper)] p-5">
            <span
              class="flex h-9 w-9 items-center justify-center rounded-[var(--radius-sm)] bg-[var(--color-paper-3)] text-ink"
            >
              <svelte:component this={featureIcons[i] || IconShieldLock} size={18} stroke={1.7} />
            </span>
            <h3 class="mt-4 text-[15px] font-semibold tracking-[-0.02em] text-ink">{feature.title}</h3>
            <p class="mt-2 text-[13px] leading-relaxed text-mute">{feature.body}</p>
          </div>
        {/each}
      </div>
    </div>
  </section>

  <section id="pricing" class="py-20">
    <div class="mx-auto max-w-6xl px-5">
      <h2 class="text-[clamp(1.6rem,3vw,2.2rem)] font-semibold tracking-[-0.04em] text-ink">Simple pricing</h2>
      <p class="mt-3 max-w-xl text-[15px] text-mute">Start free. Upgrade when the library grows.</p>
      <div class="mt-10 grid gap-4 md:grid-cols-2">
        {#each demoPlans as plan}
          <div
            class="rounded-[var(--radius-lg)] border border-[var(--color-line)] bg-[var(--color-paper)] p-6 {plan.featured
              ? 'border-[var(--color-ink)]'
              : ''}"
          >
            <h3 class="text-[18px] font-semibold tracking-[-0.03em] text-ink">{plan.name}</h3>
            <p class="mt-2 text-[28px] font-semibold tracking-[-0.04em] text-ink">
              {plan.price}<span class="text-[16px] font-medium text-mute">{plan.period}</span>
            </p>
            {#if plan.note}
              <p class="mt-1 text-[13px] text-mute">{plan.note}</p>
            {/if}
            <ul class="mt-5 grid gap-2">
              {#each plan.features as item}
                <li class="flex items-center gap-2 text-[13px] text-ink">
                  <IconCheck size={15} stroke={2.2} class="text-ok" />
                  {item}
                </li>
              {/each}
            </ul>
            <div class="mt-6">
              <Button href={plan.name === 'Premium' ? '/signup' : '/signup'} block>
                {plan.name === 'Premium' ? 'Start Premium' : 'Create free vault'}
              </Button>
            </div>
          </div>
        {/each}
      </div>
    </div>
  </section>

  <footer class="border-t border-[var(--color-line)] px-5 py-8">
    <div class="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 text-[13px] text-mute">
      <span>Encrypted on device. Optional cloud sync.</span>
      <a href="/onboarding" class="text-ink underline decoration-[var(--color-line)] underline-offset-4"
        >Take the tour</a
      >
    </div>
  </footer>
</div>
