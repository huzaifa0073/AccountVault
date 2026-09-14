<script>
  import { createEventDispatcher, onMount } from 'svelte';
  import { fly } from 'svelte/transition';
  import { cubicOut } from 'svelte/easing';
  import Button from '../components/Button.svelte';
  import LogoMark from '../components/LogoMark.svelte';
  import ProgressBar from '../components/ProgressBar.svelte';
  import ThemeToggle from '../components/ThemeToggle.svelte';
  import { getRedesignTheme } from '../theme.js';
  import { billingOptions, onboardingSteps, paywallFeatures } from '../demo-data.js';
  import { readCheckoutIntent } from '../pricing.js';
  import { IconCheck, IconChevronLeft, IconShieldLock, IconSparkles } from '../icons.js';

  export let step = 0;
  export let isUnlocked = false;
  export let billingBusy = false;

  const dispatch = createEventDispatcher();
  const { theme, toggleTheme } = getRedesignTheme();

  /** @type {string[]} */
  let useCases = ['gaming'];
  let billing = 'yearly';

  // If the visitor picked Monthly/Annual on the marketing pricing page, start the plan step there.
  onMount(() => {
    const intent = readCheckoutIntent();
    if (intent?.interval) billing = intent.interval;
  });

  $: total = onboardingSteps.length;
  $: current = onboardingSteps[Math.min(step, total - 1)];
  $: isLast = step === total - 1;

  function toggleUseCase(id) {
    useCases = useCases.includes(id) ? useCases.filter((u) => u !== id) : [...useCases, id];
  }

  function next() {
    if (current.id === 'setup' && !isUnlocked) {
      dispatch('createVault', step);
      return;
    }
    if (step < total - 1) step += 1;
  }

  function back() {
    if (step > 0) step -= 1;
  }

  function finish(addFirst = false) {
    dispatch('finish', addFirst);
  }

  function checkout() {
    dispatch('checkout', billing);
  }
</script>

<main class="flex min-h-[100dvh] flex-col bg-[var(--color-paper-2)]">
  <header class="flex items-center justify-between gap-3 px-5 py-4 sm:px-8">
    <a href="/" class="flex items-center gap-2.5">
      <LogoMark size={30} />
      <span class="text-[14px] font-semibold tracking-[-0.02em] text-ink">LoginScout</span>
    </a>
    <div class="flex items-center gap-1">
      <ThemeToggle theme={$theme} on:click={toggleTheme} />
      <Button variant="ghost" size="sm" on:click={() => finish(false)}>Skip</Button>
    </div>
  </header>

  <div class="flex flex-1 items-center justify-center px-4 pb-10">
    <div
      class="w-full max-w-[720px] overflow-hidden rounded-[var(--radius-lg)] border border-[var(--color-line)] bg-[var(--color-paper)]"
    >
      <div class="flex items-center gap-2 border-b border-[var(--color-line)] px-6 py-4">
        {#each onboardingSteps as s, i}
          <ProgressBar class="flex-1" value={i <= step ? 1 : 0} max={1} label="" caption="" />
        {/each}
        <span class="ml-2 shrink-0 text-[12px] text-mute">{step + 1} / {total}</span>
      </div>

      {#key current.id}
        <div class="px-6 py-8 sm:px-9" in:fly={{ x: 16, duration: 220, easing: cubicOut }}>
          <p class="text-[11px] font-medium uppercase tracking-[0.1em] text-mute">{current.kicker}</p>
          <h1 class="mt-2.5 text-[clamp(1.6rem,3.4vw,2rem)] font-semibold leading-[1.12] tracking-[-0.04em] text-ink">
            {current.title}
          </h1>
          <p class="mt-3 max-w-[52ch] text-[14px] leading-relaxed text-mute">{current.body}</p>

          {#if current.cards}
            <div class="mt-6 grid gap-3 sm:grid-cols-3">
              {#each current.cards as card}
                <div class="rounded-[var(--radius-md)] border border-[var(--color-line)] bg-[var(--color-paper-2)] p-4">
                  <p class="text-[13px] font-medium text-ink">{card.title}</p>
                  <p class="mt-1 text-[12px] leading-snug text-mute">{card.body}</p>
                </div>
              {/each}
            </div>
          {/if}

          {#if current.choices}
            <div class="mt-6 grid gap-2 sm:grid-cols-2">
              {#each current.choices as choice}
                <button
                  type="button"
                  class="rounded-[var(--radius-md)] border px-4 py-3.5 text-left transition-colors duration-150 {useCases.includes(
                    choice.id
                  )
                    ? 'border-[var(--color-ink)] bg-[var(--color-paper-2)]'
                    : 'border-[var(--color-line)] hover:border-[var(--color-mute-2)]'}"
                  aria-pressed={useCases.includes(choice.id)}
                  on:click={() => toggleUseCase(choice.id)}
                >
                  <span class="flex items-center justify-between gap-2">
                    <span class="text-[13px] font-medium text-ink">{choice.label}</span>
                    {#if useCases.includes(choice.id)}
                      <IconCheck size={15} stroke={2.2} />
                    {/if}
                  </span>
                  <span class="mt-1 block text-[12px] leading-snug text-mute">{choice.detail}</span>
                </button>
              {/each}
            </div>
          {/if}

          {#if current.bullets}
            <ul class="mt-6 grid gap-2">
              {#each current.bullets as bullet}
                <li class="flex items-center gap-2.5 text-[13px] text-ink">
                  <span
                    class="flex h-7 w-7 shrink-0 items-center justify-center rounded-[var(--radius-sm)] bg-[var(--color-paper-3)]"
                    aria-hidden="true"
                  >
                    <IconShieldLock size={15} stroke={1.8} />
                  </span>
                  {bullet}
                </li>
              {/each}
            </ul>
          {/if}

          {#if current.id === 'setup'}
            <div class="mt-6 flex flex-wrap gap-2">
              <Button href="/signup">Create my vault</Button>
              <Button variant="secondary" href="/login">I already have one</Button>
            </div>
          {/if}

          {#if current.id === 'plan'}
            <div class="mt-6 grid gap-2">
              {#each billingOptions as option}
                <button
                  type="button"
                  class="flex items-center justify-between gap-3 rounded-[var(--radius-md)] border px-4 py-3.5 text-left transition-colors duration-150 {billing ===
                  option.id
                    ? 'border-[var(--color-ink)] bg-[var(--color-paper-2)]'
                    : 'border-[var(--color-line)] hover:border-[var(--color-mute-2)]'}"
                  aria-pressed={billing === option.id}
                  on:click={() => (billing = option.id)}
                >
                  <span class="min-w-0">
                    <span class="flex items-center gap-2">
                      <span class="text-[13px] font-medium text-ink">{option.name}</span>
                      {#if option.badge}
                        <span class="rounded-full bg-[var(--color-paper-3)] px-2 py-0.5 text-[11px] text-ink"
                          >{option.badge}</span
                        >
                      {/if}
                      {#if option.save}
                        <span
                          class="rounded-full bg-[color-mix(in_oklab,var(--color-ok)_12%,transparent)] px-2 py-0.5 text-[11px] font-medium text-ok"
                          >{option.save}</span
                        >
                      {/if}
                    </span>
                    <span class="mt-0.5 block text-[12px] text-mute">{option.detail}</span>
                  </span>
                  <span class="shrink-0 text-[14px] font-semibold text-ink">{option.price}</span>
                </button>
              {/each}
            </div>

            <ul class="mt-4 grid gap-1.5">
              {#each paywallFeatures as feature}
                <li class="flex items-center gap-2 text-[13px] text-ink">
                  <IconCheck size={15} stroke={2.2} class="text-ok" />
                  {feature}
                </li>
              {/each}
            </ul>
          {/if}
        </div>
      {/key}

      <footer class="flex items-center justify-between gap-3 border-t border-[var(--color-line)] px-6 py-4">
        <Button variant="ghost" size="sm" disabled={step === 0} on:click={back}>
          <IconChevronLeft size={16} stroke={1.8} />
          Back
        </Button>

        <div class="flex items-center gap-2">
          {#if isLast}
            <Button variant="secondary" on:click={() => finish(false)}>Start free with 5 accounts</Button>
            <Button disabled={billingBusy} on:click={checkout}>
              <IconSparkles size={16} stroke={1.8} />
              {billing === 'yearly' ? 'Start 3-day free trial' : 'Continue to checkout'}
            </Button>
          {:else}
            <Button variant="ghost" size="sm" on:click={() => finish(false)}>Skip for now</Button>
            <Button on:click={next}>Continue</Button>
          {/if}
        </div>
      </footer>
    </div>
  </div>
</main>
