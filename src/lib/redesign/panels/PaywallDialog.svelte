<script>
  import { createEventDispatcher } from 'svelte';
  import { fade, scale } from 'svelte/transition';
  import { cubicOut } from 'svelte/easing';
  import Button from '../components/Button.svelte';
  import IconButton from '../components/IconButton.svelte';
  import LogoMark from '../components/LogoMark.svelte';
  import { billingOptions } from '../demo-data.js';
  import {
    IconCheck,
    IconCloud,
    IconCrown,
    IconLink,
    IconLock,
    IconMail,
    IconPhone,
    IconSparkles,
    IconUser,
    IconX
  } from '../icons.js';

  export let open = false;
  export let selected = 'yearly';
  export let busy = false;
  export let reason = 'Unlock the full Login Scout library.';

  const dispatch = createEventDispatcher();

  const premiumFeatures = [
    { label: 'Store up to 100 accounts', icon: IconUser },
    { label: 'Encrypted cloud sync', icon: IconCloud },
    { label: 'Unlimited temporary mailbox addresses', icon: IconMail },
    { label: 'Burner number access', icon: IconPhone },
    { label: 'Quick links and reminders', icon: IconLink }
  ];

  $: checkoutLabel = selected === 'yearly' ? 'Start 3-day free trial' : 'Continue to checkout';
  $: selectedOption = billingOptions.find((option) => option.id === selected) || billingOptions[0];

  function close() {
    dispatch('close');
  }

  function onKeydown(e) {
    if (e.key === 'Escape' && open) close();
  }

  function checkout() {
    dispatch('checkout', selected);
  }
</script>

<svelte:window on:keydown={onKeydown} />

{#if open}
  <div class="fixed inset-0 z-50 flex items-center justify-center p-4" role="presentation">
    <div
      class="absolute inset-0 bg-[color-mix(in_oklab,var(--color-ink)_52%,transparent)] backdrop-blur-[3px]"
      transition:fade={{ duration: 160 }}
      on:click={close}
      on:keydown={(e) => e.key === 'Enter' && close()}
      role="presentation"
    ></div>

    <div
      class="paywall-shell relative w-full max-w-[440px] overflow-hidden rounded-[28px] border border-[var(--color-line)] bg-[var(--color-paper)] shadow-[0_30px_80px_-28px_color-mix(in_oklab,var(--color-ink)_55%,transparent)]"
      transition:scale={{ start: 0.96, duration: 220, easing: cubicOut }}
      role="dialog"
      aria-modal="true"
      aria-labelledby="paywall-title"
    >
      <div class="paywall-glow pointer-events-none absolute inset-0" aria-hidden="true"></div>

      <header class="relative px-6 pb-5 pt-6">
        <div class="flex items-start justify-between gap-3">
          <div class="flex min-w-0 items-center gap-3">
            <div
              class="relative flex h-11 w-11 items-center justify-center rounded-2xl border border-[color-mix(in_oklab,var(--color-ink)_10%,var(--color-line))] bg-[var(--color-paper-2)] shadow-[inset_0_1px_0_color-mix(in_oklab,white_8%,transparent)]"
            >
              <LogoMark size={24} />
              <span
                class="absolute -bottom-1 -right-1 flex h-5 w-5 items-center justify-center rounded-full bg-ink text-paper shadow-sm"
              >
                <IconCrown size={11} stroke={2.2} />
              </span>
            </div>
            <div class="min-w-0">
              <p class="text-[11px] font-semibold uppercase tracking-[0.16em] text-mute">
                Login Scout · Premium
              </p>
              <h2
                id="paywall-title"
                class="mt-0.5 text-[22px] font-semibold tracking-[-0.045em] text-ink"
              >
                Level up your vault
              </h2>
            </div>
          </div>
          <IconButton label="Close upgrade" size="sm" on:click={close}>
            <IconX size={16} stroke={1.7} />
          </IconButton>
        </div>
        <p class="mt-3 text-[13.5px] leading-relaxed text-mute">{reason}</p>
      </header>

      <div class="relative space-y-4 px-6 pb-2">
        <div class="grid gap-2.5" role="radiogroup" aria-label="Choose billing frequency">
          {#each billingOptions as option (option.id)}
            {@const active = selected === option.id}
            <button
              type="button"
              role="radio"
              aria-checked={active}
              class="paywall-plan group relative overflow-hidden rounded-[20px] border px-4 py-3.5 text-left transition-all duration-200 {active
                ? 'border-[var(--color-ink)] bg-[var(--color-paper-2)] shadow-[0_0_0_1px_var(--color-ink)]'
                : 'border-[var(--color-line)] bg-[color-mix(in_oklab,var(--color-paper-2)_55%,transparent)] hover:border-[var(--color-mute-2)] hover:bg-[var(--color-paper-2)]'}"
              on:click={() => (selected = option.id)}
            >
              {#if active}
                <span
                  class="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-[color-mix(in_oklab,var(--color-ink)_35%,transparent)] to-transparent"
                  aria-hidden="true"
                ></span>
              {/if}

              <span class="flex items-start justify-between gap-3">
                <span class="min-w-0">
                  <span class="flex flex-wrap items-center gap-2">
                    <span
                      class="flex h-[18px] w-[18px] items-center justify-center rounded-full border transition-colors duration-150 {active
                        ? 'border-ink bg-ink text-paper'
                        : 'border-[var(--color-mute-2)] text-transparent'}"
                      aria-hidden="true"
                    >
                      <span class="h-1.5 w-1.5 rounded-full bg-current"></span>
                    </span>
                    <span class="text-[14px] font-semibold tracking-[-0.02em] text-ink">{option.name}</span>
                    {#if option.badge}
                      <span
                        class="rounded-full bg-[var(--color-paper-3)] px-2 py-0.5 text-[10.5px] font-medium uppercase tracking-[0.04em] text-ink"
                        >{option.badge}</span
                      >
                    {/if}
                    {#if option.save}
                      <span
                        class="rounded-full bg-[color-mix(in_oklab,var(--color-ok)_14%,transparent)] px-2 py-0.5 text-[10.5px] font-semibold text-ok"
                        >{option.save}</span
                      >
                    {/if}
                  </span>
                  <span class="mt-1.5 block pl-[26px] text-[12px] leading-snug text-mute"
                    >{option.detail}</span
                  >
                </span>
                <span class="shrink-0 text-right">
                  <span class="block text-[18px] font-semibold tracking-[-0.03em] text-ink"
                    >{option.price.replace('/mo', '')}<span
                      class="text-[12px] font-medium text-mute">/mo</span
                    ></span
                  >
                </span>
              </span>
            </button>
          {/each}
        </div>

        <div
          class="rounded-[22px] border border-[var(--color-line)] bg-[color-mix(in_oklab,var(--color-paper-2)_70%,transparent)] p-3.5"
        >
          <p class="mb-2.5 px-1 text-[11px] font-semibold uppercase tracking-[0.14em] text-mute">
            Everything in Premium
          </p>
          <ul class="grid gap-1">
            {#each premiumFeatures as feature}
              <li
                class="flex items-center gap-2.5 rounded-[14px] px-1.5 py-1.5 text-[13px] text-ink"
              >
                <span
                  class="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[var(--color-paper)] text-ink shadow-[0_0_0_1px_var(--color-line)]"
                >
                  <svelte:component this={feature.icon} size={15} stroke={1.8} />
                </span>
                <span class="min-w-0 flex-1 font-medium tracking-[-0.01em]">{feature.label}</span>
                <IconCheck size={15} stroke={2.2} class="shrink-0 text-ok" />
              </li>
            {/each}
          </ul>
        </div>
      </div>

      <footer class="relative px-6 pb-6 pt-4">
        <Button
          block
          size="lg"
          class="paywall-cta !h-[52px] !rounded-[16px] !text-[15px]"
          disabled={busy}
          on:click={checkout}
        >
          {#if busy}
            Opening secure checkout…
          {:else}
            <IconSparkles size={16} stroke={1.8} />
            {checkoutLabel}
          {/if}
        </Button>
        <p class="mt-3 text-center text-[12px] leading-relaxed text-mute">
          {#if selected === 'yearly'}
            Free for 3 days, then {selectedOption?.detail?.replace('Then ', '') || '$49/year'}. Cancel anytime.
          {:else}
            {selectedOption?.price || '$4.99/mo'} · cancel anytime.
          {/if}
        </p>
        <p class="mt-1.5 flex items-center justify-center gap-1.5 text-[11.5px] text-mute">
          <IconLock size={12} stroke={1.8} />
          Secure Stripe checkout · Login Scout never stores your card
        </p>
      </footer>
    </div>
  </div>
{/if}

<style>
  .paywall-glow {
    background:
      radial-gradient(
        120% 70% at 15% -10%,
        color-mix(in oklab, var(--color-accent, #7c6af5) 22%, transparent),
        transparent 55%
      ),
      radial-gradient(
        90% 55% at 95% 0%,
        color-mix(in oklab, var(--color-ok) 12%, transparent),
        transparent 50%
      ),
      linear-gradient(
        180deg,
        color-mix(in oklab, var(--color-paper-2) 80%, transparent),
        transparent 42%
      );
  }

  :global(.rd-root.dark) .paywall-shell {
    box-shadow:
      0 30px 90px -24px rgba(0, 0, 0, 0.72),
      0 0 0 1px color-mix(in oklab, white 4%, transparent);
  }

  :global(.paywall-cta.rd-btn-primary) {
    box-shadow:
      0 12px 28px -16px color-mix(in oklab, var(--color-ink) 55%, transparent),
      inset 0 1px 0 color-mix(in oklab, white 14%, transparent);
  }
</style>
