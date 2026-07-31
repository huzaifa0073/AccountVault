<script>
  import Button from '../components/Button.svelte';
  import LogoMark from '../components/LogoMark.svelte';
  import ThemeToggle from '../components/ThemeToggle.svelte';
  import Badge from '../components/Badge.svelte';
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
      <a href="/redesign" class="flex items-center gap-2.5 justify-self-start">
        <LogoMark size={30} />
        <span class="text-[15px] font-semibold tracking-[-0.02em]">Account Vault</span>
      </a>
      <nav class="flex items-center gap-6 text-[13px] text-mute max-md:hidden">
        <a href="/redesign/landing#features" class="hover:text-ink">Features</a>
        <a href="/redesign/landing#pricing" class="hover:text-ink">Pricing</a>
        <a href="/redesign/onboarding" class="hover:text-ink">Tour</a>
      </nav>
      <div class="flex items-center justify-end gap-2">
        <ThemeToggle theme={$theme} on:click={toggleTheme} />
        <Button variant="ghost" size="sm" href="/redesign/login">Sign in</Button>
        <Button size="sm" href="/redesign/signup">Get started</Button>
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
        <Button size="lg" href="/redesign/signup">Create free vault</Button>
        <Button size="lg" variant="secondary" href="/redesign/login">Sign in</Button>
      </div>
    </div>

    <div
      class="rd-enter rd-enter-delay-2 mx-auto mt-16 max-w-4xl rounded-[var(--radius-lg)] border border-[var(--color-line)] bg-[var(--color-paper-2)] p-4 md:p-6"
    >
      <div class="mb-4 flex items-center justify-between gap-3 px-1">
        <div class="flex items-center gap-2">
          <LogoMark size={22} />
          <span class="text-[13px] font-medium">Library</span>
        </div>
        <Badge>3 saved</Badge>
      </div>
      <div class="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {#each demoAccounts.slice(0, 3) as account, i}
          <div class="rd-enter" style="animation-delay: {120 + i * 60}ms">
            <AccountCard {account} />
          </div>
        {/each}
      </div>
    </div>
  </section>

  <section id="features" class="border-t border-[var(--color-line)] bg-[var(--color-paper-2)] py-20">
    <div class="mx-auto max-w-6xl px-5">
      <h2 class="text-[clamp(1.75rem,3vw,2.5rem)] font-semibold tracking-[-0.04em] text-ink">Built for how you actually save accounts</h2>
      <p class="mt-3 max-w-xl text-[15px] text-mute">
        No dashboard clutter. One job per surface — find, open, copy, move on.
      </p>
      <div class="mt-10 grid gap-px overflow-hidden rounded-[var(--radius-lg)] border border-[var(--color-line)] bg-[var(--color-line)] sm:grid-cols-2">
        {#each demoFeatures as feature, i}
          <div class="bg-[var(--color-paper)] p-6 md:p-8">
            <span
              class="mb-4 flex h-10 w-10 items-center justify-center rounded-[var(--radius-md)] bg-[var(--color-paper-3)] text-ink"
              aria-hidden="true"
            >
              <svelte:component this={featureIcons[i % featureIcons.length]} size={18} stroke={1.7} />
            </span>
            <h3 class="text-[16px] font-semibold tracking-[-0.02em] text-ink">{feature.title}</h3>
            <p class="mt-2 text-[14px] leading-relaxed text-mute">{feature.body}</p>
          </div>
        {/each}
      </div>
    </div>
  </section>

  <section id="pricing" class="py-20">
    <div class="mx-auto max-w-6xl px-5">
      <h2 class="text-[clamp(1.75rem,3vw,2.5rem)] font-semibold tracking-[-0.04em] text-ink">Simple pricing</h2>
      <p class="mt-3 text-[15px] text-mute">Start free. Upgrade when the library grows.</p>
      <div class="mt-10 grid gap-4 md:grid-cols-2 md:max-w-3xl">
        {#each demoPlans as plan}
          <div
            class="rounded-[var(--radius-lg)] border p-6 {plan.featured
              ? 'border-[var(--color-ink)] bg-[var(--color-ink)] text-paper'
              : 'border-[var(--color-line)] bg-[var(--color-paper)]'}"
          >
            <div class="flex items-baseline justify-between gap-3">
              <h3 class="text-[18px] font-semibold tracking-[-0.02em]">{plan.name}</h3>
              {#if plan.featured}
                <Badge class="!bg-white/15 !text-white">Popular</Badge>
              {/if}
            </div>
            <p class="mt-4 text-[2rem] font-semibold tracking-[-0.04em]">
              {plan.price}<span
                class="ml-1 text-[14px] font-normal {plan.featured ? 'text-white/70' : 'text-mute'}"
                >{plan.period}</span
              >
            </p>
            {#if plan.note}
              <p class="mt-1 text-[13px] {plan.featured ? 'text-white/70' : 'text-mute'}">{plan.note}</p>
            {/if}
            <ul class="mt-6 space-y-2.5 text-[14px]">
              {#each plan.features as f}
                <li class="flex items-center gap-2">
                  <IconCheck size={15} stroke={2} class="shrink-0" />
                  <span>{f}</span>
                </li>
              {/each}
            </ul>
            <Button
              class="mt-8"
              block
              variant={plan.featured ? 'secondary' : 'primary'}
              href="/redesign/signup"
            >
              {plan.featured ? 'Start Premium' : 'Create free vault'}
            </Button>
          </div>
        {/each}
      </div>
    </div>
  </section>

  <footer class="border-t border-[var(--color-line)] py-10">
    <div class="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-5 text-[13px] text-mute">
      <div class="flex items-center gap-2 text-ink">
        <LogoMark size={22} />
        <span class="font-medium">Account Vault</span>
      </div>
      <p>Encrypted on device. Optional cloud sync.</p>
      <a href="/redesign" class="hover:text-ink">Redesign index</a>
    </div>
  </footer>
</div>
