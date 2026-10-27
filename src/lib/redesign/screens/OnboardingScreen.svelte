<script>
  import { createEventDispatcher, onMount } from 'svelte';
  import { fly } from 'svelte/transition';
  import { cubicOut } from 'svelte/easing';
  import Button from '../components/Button.svelte';
  import LogoMark from '../components/LogoMark.svelte';
  import ThemeToggle from '../components/ThemeToggle.svelte';
  import { getRedesignTheme } from '../theme.js';
  import { billingOptions, onboardingSteps } from '../demo-data.js';
  import { trustedPlatforms } from '../landing-content.js';
  import { premiumPricing, pricingPlans, readCheckoutIntent } from '../pricing.js';
  import { androidApp } from '../../../app/android-app-mode.js';
  import {
    IconAlertTriangle,
    IconArrowRight,
    IconCheck,
    IconChevronLeft,
    IconKey,
    IconLock,
    IconNotes,
    IconSearch,
    IconShieldLock,
    IconSparkles
  } from '../icons.js';

  export let step = 0;
  export let isUnlocked = false;
  export let billingBusy = false;
  export let billingMessage = '';

  const dispatch = createEventDispatcher();
  const { theme, toggleTheme } = getRedesignTheme();

  const icons = { search: IconSearch, notes: IconNotes, key: IconKey, lock: IconLock, shield: IconShieldLock, check: IconCheck };
  const platforms = trustedPlatforms.slice(0, 8);
  const premiumFeatures = pricingPlans.find((plan) => plan.id === 'premium')?.features ?? [];
  const trialDays = premiumPricing('yearly').trialDays;

  let billing = 'yearly';
  let direction = 1;

  // If the visitor picked Monthly/Annual on the marketing pricing page, start the plan step there.
  onMount(() => {
    const intent = readCheckoutIntent();
    if (intent?.interval) billing = intent.interval;
  });

  // The Android app has no plan step: nothing is sold there (Google Play rules).
  $: steps = $androidApp ? onboardingSteps.filter((s) => s.id !== 'plan') : onboardingSteps;
  $: total = steps.length;
  $: index = Math.min(Math.max(Number(step) || 0, 0), total - 1);
  $: current = steps[index];
  // ...and no "No card required" line, which hints at a paid plan.
  $: bullets = $androidApp ? current.bullets?.filter((b) => !b.appHidden) : current.bullets;
  $: isLast = index === total - 1;
  $: checkoutLabel = !isUnlocked
    ? 'Create my vault'
    : billing === 'yearly'
      ? `Start ${trialDays}-day free trial`
      : 'Continue to checkout';

  function go(target) {
    direction = target >= index ? 1 : -1;
    step = target;
  }

  function next() {
    if (current.id === 'setup' && !isUnlocked) {
      dispatch('createVault', index);
      return;
    }
    if (index < total - 1) go(index + 1);
  }

  function back() {
    if (index > 0) go(index - 1);
  }

  /** @param {boolean} addFirst open the add-account form when a vault is unlocked */
  function finish(addFirst = false) {
    dispatch('finish', addFirst);
  }

  function checkout() {
    // Checkout needs a signed-in vault; send newcomers through setup and back to this step.
    if (!isUnlocked) {
      dispatch('createVault', index);
      return;
    }
    dispatch('checkout', billing);
  }
</script>

<main class="onb">
  <div class="onb-glow" aria-hidden="true"></div>

  <header class="onb-header">
    <a href="/" class="flex items-center gap-2.5">
      <LogoMark size={30} />
      <span class="text-[14px] font-semibold tracking-[-0.02em] text-ink">LoginScout</span>
    </a>
    <div class="flex items-center gap-1">
      <ThemeToggle theme={$theme} on:click={toggleTheme} />
      <Button variant="ghost" size="sm" on:click={() => finish(false)}>Skip tour</Button>
    </div>
  </header>

  <div class="onb-stage">
    <div class="onb-card">
      <aside class="onb-rail">
        <p class="onb-rail-title">Getting started</p>
        <ol class="onb-steps" aria-label="Tour steps">
          {#each steps as s, i}
            <li>
              <button
                type="button"
                class="onb-step"
                class:is-current={i === index}
                class:is-done={i < index}
                disabled={i >= index}
                aria-current={i === index ? 'step' : undefined}
                on:click={() => go(i)}
              >
                <span class="onb-step-dot" aria-hidden="true">
                  {#if i < index}<IconCheck size={13} stroke={2.6} />{:else}{i + 1}{/if}
                </span>
                <span>{s.label}</span>
              </button>
            </li>
          {/each}
        </ol>
        <picture class="onb-mascot">
          <source type="image/webp" srcset="/raccoon-scout-560.webp?v=20260925" />
          <img src="/raccoon-scout-560.png?v=20260925" alt="" width="560" height="560" loading="lazy" decoding="async" />
        </picture>
      </aside>

      <section class="onb-main">
        <div class="onb-progress" aria-hidden="true">
          {#each steps as s, i}
            <span class:is-on={i <= index}></span>
          {/each}
        </div>
        <p class="onb-count">Step {index + 1} of {total}</p>

        {#key current.id}
          <div class="onb-body" in:fly={{ x: 18 * direction, duration: 240, easing: cubicOut }}>
            <p class="onb-kicker">{current.kicker}</p>
            <h1 class="onb-title">{current.title}</h1>
            <p class="onb-lead">{current.body}</p>

            {#if current.id === 'welcome'}
              <ul class="onb-platforms" aria-label="Works with the platforms you already play">
                {#each platforms as platform (platform.name)}
                  <li>
                    <img
                      src={platform.logo}
                      alt={platform.name}
                      width={platform.width}
                      height={platform.height}
                      style="--ar: {platform.width / platform.height}"
                      loading="lazy"
                      decoding="async"
                    />
                  </li>
                {/each}
              </ul>
            {/if}

            {#if current.cards}
              <div class="onb-cards">
                {#each current.cards as card}
                  <div class="onb-card-item">
                    <span class="onb-chip"><svelte:component this={icons[card.icon]} size={17} stroke={1.8} /></span>
                    <p class="onb-card-title">{card.title}</p>
                    <p class="onb-card-body">{card.body}</p>
                  </div>
                {/each}
              </div>
            {/if}

            {#if bullets}
              <ul class="onb-bullets">
                {#each bullets as bullet}
                  <li>
                    <span class="onb-chip onb-chip-sm" aria-hidden="true">
                      <svelte:component this={icons[bullet.icon]} size={15} stroke={bullet.icon === 'check' ? 2.4 : 1.8} />
                    </span>
                    {bullet.text}
                  </li>
                {/each}
              </ul>
            {/if}

            {#if current.note}
              <p class="onb-note">{current.note}</p>
            {/if}

            {#if current.id === 'setup'}
              {#if isUnlocked}
                <div class="onb-success" role="status">
                  <span class="onb-success-icon" aria-hidden="true"><IconCheck size={18} stroke={2.6} /></span>
                  <div>
                    <p class="onb-success-title">Your vault is ready</p>
                    <p class="onb-success-body">You are signed in. Next, add your first account.</p>
                  </div>
                </div>
              {:else}
                <p class="onb-alt">Already have a vault? <a href="/login">Sign in</a></p>
              {/if}
            {/if}

            {#if current.id === 'library' && isUnlocked}
              <button type="button" class="onb-inline-cta" on:click={() => finish(true)}>
                Add my first account now
                <IconArrowRight size={15} stroke={2} />
              </button>
            {/if}

            {#if current.id === 'plan'}
              <div class="onb-plans" role="radiogroup" aria-label="Premium billing">
                {#each billingOptions as option (option.id)}
                  <button
                    type="button"
                    role="radio"
                    class="onb-plan"
                    class:is-selected={billing === option.id}
                    aria-checked={billing === option.id}
                    on:click={() => (billing = option.id)}
                  >
                    <span class="onb-radio" aria-hidden="true"></span>
                    <span class="min-w-0 flex-1">
                      <span class="flex flex-wrap items-center gap-2">
                        <span class="onb-plan-name">{option.name}</span>
                        {#if option.badge}<span class="onb-pill">{option.badge}</span>{/if}
                        {#if option.save}<span class="onb-pill onb-pill-save">{option.save}</span>{/if}
                      </span>
                      <span class="onb-plan-detail">{option.detail}</span>
                    </span>
                    <span class="onb-plan-price">{option.price}</span>
                  </button>
                {/each}
              </div>

              <p class="onb-features-title">Premium includes</p>
              <ul class="onb-features">
                {#each premiumFeatures as feature}
                  <li class:is-highlight={feature.highlight}>
                    <IconCheck size={15} stroke={2.4} aria-hidden="true" />
                    <span>{feature.label}{#if feature.detail}<span class="onb-feature-detail"> · {feature.detail}</span>{/if}</span>
                  </li>
                {/each}
              </ul>

              {#if billingMessage}
                <p class="onb-error" role="alert">
                  <IconAlertTriangle size={16} stroke={1.9} aria-hidden="true" />
                  {billingMessage}
                </p>
              {/if}
            {/if}
          </div>
        {/key}

        <footer class="onb-footer" class:is-final={isLast}>
          {#if index > 0}
            <Button variant="ghost" size="sm" on:click={back}>
              <IconChevronLeft size={16} stroke={1.8} />
              Back
            </Button>
          {:else}
            <span></span>
          {/if}

          <div class="onb-actions">
            {#if isLast && $androidApp}
              <Button class="onb-btn" on:click={() => finish(true)}>
                Open my vault
                <IconArrowRight size={16} stroke={2} />
              </Button>
            {:else if isLast}
              <Button variant="secondary" class="onb-btn" on:click={() => finish(true)}>Start free with 5 accounts</Button>
              <Button class="onb-btn" disabled={!!billingBusy} on:click={checkout}>
                <IconSparkles size={16} stroke={1.8} />
                {checkoutLabel}
              </Button>
            {:else}
              <Button class="onb-btn" on:click={next}>
                {current.id === 'setup' && !isUnlocked ? 'Create my vault' : 'Continue'}
                <IconArrowRight size={16} stroke={2} />
              </Button>
            {/if}
          </div>
        </footer>
      </section>
    </div>
  </div>
</main>

<style>
  .onb {
    position: relative;
    display: flex;
    min-height: 100dvh;
    flex-direction: column;
    isolation: isolate;
    overflow-x: clip;
    background: var(--color-paper-2);
  }

  .onb-glow {
    position: absolute;
    inset: 0;
    z-index: -1;
    pointer-events: none;
    background:
      radial-gradient(46% 42% at 78% 30%, color-mix(in oklab, var(--color-accent) 11%, transparent), transparent 72%),
      radial-gradient(34% 36% at 12% 82%, color-mix(in oklab, var(--color-accent) 6%, transparent), transparent 70%);
  }

  .onb-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    padding: 16px 20px;
  }

  @media (min-width: 640px) {
    .onb-header {
      padding: 16px 32px;
    }
  }

  /* Bottom room keeps the floating Ask Lilly button clear of the footer buttons. */
  .onb-stage {
    display: flex;
    flex: 1;
    align-items: center;
    justify-content: center;
    padding: 0 16px 96px;
  }

  @media (min-width: 900px) {
    .onb-stage {
      padding-bottom: 48px;
    }
  }

  .onb-card {
    display: grid;
    width: 100%;
    max-width: 940px;
    overflow: hidden;
    border: 1px solid var(--color-line);
    border-radius: 22px;
    background: var(--color-paper);
    box-shadow: 0 30px 80px -40px color-mix(in oklab, var(--color-ink) 45%, transparent);
  }

  @media (min-width: 900px) {
    .onb-card {
      grid-template-columns: 250px minmax(0, 1fr);
      min-height: 560px;
    }
  }

  /* ---------- step rail (desktop) ---------- */
  .onb-rail {
    display: none;
  }

  @media (min-width: 900px) {
    .onb-rail {
      position: relative;
      display: flex;
      flex-direction: column;
      overflow: hidden;
      padding: 28px 18px 0;
      border-right: 1px solid var(--color-line);
      background:
        radial-gradient(120% 60% at 50% 100%, color-mix(in oklab, var(--color-accent) 14%, transparent), transparent 70%),
        color-mix(in oklab, var(--color-paper-2) 70%, var(--color-paper));
    }
  }

  .onb-rail-title {
    padding: 0 10px 12px;
    color: var(--color-mute);
    font-size: 11px;
    font-weight: 700;
    letter-spacing: 0.12em;
    text-transform: uppercase;
  }

  .onb-steps {
    display: grid;
    gap: 2px;
  }

  .onb-step {
    display: flex;
    width: 100%;
    align-items: center;
    gap: 11px;
    padding: 9px 10px;
    border-radius: 12px;
    color: var(--color-mute);
    font-size: 13.5px;
    font-weight: 500;
    text-align: left;
    transition: background-color 160ms ease, color 160ms ease;
  }

  .onb-step:disabled {
    cursor: default;
  }

  .onb-step.is-done {
    color: var(--color-ink-2);
  }

  .onb-step.is-done:hover {
    background: color-mix(in oklab, var(--color-ink) 5%, transparent);
  }

  .onb-step.is-current {
    background: var(--color-paper);
    color: var(--color-ink);
    box-shadow: 0 1px 0 color-mix(in oklab, #fff 5%, transparent) inset, 0 6px 18px -10px color-mix(in oklab, var(--color-ink) 40%, transparent);
  }

  .onb-step:focus-visible {
    outline: 2px solid var(--color-focus);
    outline-offset: 2px;
  }

  .onb-step-dot {
    display: inline-grid;
    width: 24px;
    height: 24px;
    flex: none;
    place-items: center;
    border: 1px solid var(--color-line);
    border-radius: 999px;
    font-size: 11.5px;
    font-weight: 700;
    font-variant-numeric: tabular-nums;
  }

  .is-current .onb-step-dot {
    border-color: transparent;
    background: var(--color-accent);
    color: #06140a;
  }

  .is-done .onb-step-dot {
    border-color: color-mix(in oklab, var(--color-accent) 40%, var(--color-line));
    background: color-mix(in oklab, var(--color-accent) 14%, transparent);
    color: color-mix(in oklab, var(--color-accent) 70%, var(--color-ink));
  }

  /* The raccoon stands on the rail's bottom edge, like on the homepage hero. */
  .onb-mascot {
    display: block;
    margin: auto -8px -10px;
    padding-top: 16px;
  }

  .onb-mascot img {
    display: block;
    width: 100%;
    height: auto;
    filter: drop-shadow(0 14px 22px color-mix(in oklab, var(--color-ink) 22%, transparent));
  }

  /* ---------- main column ---------- */
  .onb-main {
    display: flex;
    min-width: 0;
    flex-direction: column;
  }

  .onb-progress {
    display: flex;
    gap: 6px;
    padding: 20px 24px 0;
  }

  .onb-progress span {
    height: 4px;
    flex: 1;
    border-radius: 999px;
    background: var(--color-line);
    transition: background-color 240ms ease;
  }

  .onb-progress span.is-on {
    background: var(--color-accent);
  }

  .onb-count {
    padding: 10px 24px 0;
    color: var(--color-mute);
    font-size: 12px;
    font-variant-numeric: tabular-nums;
  }

  @media (min-width: 900px) {
    .onb-progress {
      display: none;
    }

    .onb-count {
      padding: 28px 40px 0;
    }
  }

  .onb-body {
    flex: 1;
    padding: 18px 24px 28px;
  }

  @media (min-width: 900px) {
    .onb-body {
      padding: 14px 40px 32px;
    }
  }

  .onb-kicker {
    color: color-mix(in oklab, var(--color-accent) 70%, var(--color-mute));
    font-size: 11.5px;
    font-weight: 700;
    letter-spacing: 0.12em;
    text-transform: uppercase;
  }

  .onb-title {
    margin-top: 10px;
    max-width: 22ch;
    color: var(--color-ink);
    font-size: clamp(1.5rem, 2.6vw, 1.95rem);
    font-weight: 600;
    line-height: 1.12;
    letter-spacing: -0.03em;
  }

  .onb-lead {
    margin-top: 12px;
    max-width: 54ch;
    color: var(--color-mute);
    font-size: 15px;
    line-height: 1.6;
  }

  .onb-platforms {
    display: grid;
    grid-template-columns: repeat(4, minmax(0, 1fr));
    gap: 10px;
    margin-top: 26px;
  }

  .onb-platforms li {
    display: grid;
    height: 62px;
    place-items: center;
    border: 1px solid var(--color-line);
    border-radius: 14px;
    background: var(--color-logo-tile);
  }

  .onb-platforms img {
    width: auto;
    height: 26px;
    height: min(30px, calc(sqrt(1000 / var(--ar)) * 1px));
    max-width: 80%;
    object-fit: contain;
  }

  .onb-cards {
    display: grid;
    gap: 10px;
    margin-top: 24px;
  }

  @media (min-width: 640px) {
    .onb-cards {
      grid-template-columns: repeat(3, minmax(0, 1fr));
    }
  }

  .onb-card-item {
    padding: 16px;
    border: 1px solid var(--color-line);
    border-radius: 16px;
    background: color-mix(in oklab, var(--color-paper-2) 60%, var(--color-paper));
  }

  .onb-chip {
    display: inline-grid;
    width: 34px;
    height: 34px;
    flex: none;
    place-items: center;
    border: 1px solid color-mix(in oklab, var(--color-accent) 30%, var(--color-line));
    border-radius: 10px;
    background: color-mix(in oklab, var(--color-accent) 11%, var(--color-paper));
    color: color-mix(in oklab, var(--color-accent) 60%, var(--color-ink));
  }

  .onb-chip-sm {
    width: 28px;
    height: 28px;
    border-radius: 8px;
  }

  .onb-card-title {
    margin-top: 12px;
    color: var(--color-ink);
    font-size: 14px;
    font-weight: 600;
    letter-spacing: -0.015em;
  }

  .onb-card-body {
    margin-top: 4px;
    color: var(--color-mute);
    font-size: 13px;
    line-height: 1.5;
  }

  .onb-bullets {
    display: grid;
    gap: 10px;
    margin-top: 24px;
  }

  .onb-bullets li {
    display: flex;
    align-items: center;
    gap: 12px;
    color: var(--color-ink);
    font-size: 14px;
  }

  .onb-note {
    margin-top: 18px;
    max-width: 58ch;
    padding: 12px 14px;
    border: 1px dashed var(--color-line);
    border-radius: 12px;
    color: var(--color-mute);
    font-size: 13px;
    line-height: 1.5;
  }

  .onb-alt {
    margin-top: 22px;
    color: var(--color-mute);
    font-size: 14px;
  }

  .onb-alt a {
    color: var(--color-ink);
    font-weight: 600;
    text-decoration: underline;
    text-decoration-color: var(--color-line);
    text-underline-offset: 4px;
  }

  .onb-alt a:hover {
    text-decoration-color: var(--color-ink);
  }

  .onb-success {
    display: flex;
    align-items: center;
    gap: 14px;
    margin-top: 24px;
    padding: 14px 16px;
    border: 1px solid color-mix(in oklab, var(--color-accent) 40%, var(--color-line));
    border-radius: 16px;
    background: color-mix(in oklab, var(--color-accent) 10%, var(--color-paper));
  }

  .onb-success-icon {
    display: inline-grid;
    width: 36px;
    height: 36px;
    flex: none;
    place-items: center;
    border-radius: 999px;
    background: var(--color-accent);
    color: #06140a;
  }

  .onb-success-title {
    color: var(--color-ink);
    font-size: 14.5px;
    font-weight: 600;
  }

  .onb-success-body {
    margin-top: 2px;
    color: var(--color-mute);
    font-size: 13px;
  }

  .onb-inline-cta {
    display: inline-flex;
    align-items: center;
    gap: 8px;
    margin-top: 20px;
    color: var(--color-ink);
    font-size: 14px;
    font-weight: 600;
    text-decoration: underline;
    text-decoration-color: color-mix(in oklab, var(--color-accent) 60%, var(--color-line));
    text-underline-offset: 5px;
  }

  .onb-inline-cta:focus-visible {
    outline: 2px solid var(--color-focus);
    outline-offset: 3px;
    border-radius: 4px;
  }

  /* ---------- plan step ---------- */
  .onb-plans {
    display: grid;
    gap: 10px;
    margin-top: 22px;
  }

  .onb-plan {
    display: flex;
    align-items: center;
    gap: 14px;
    padding: 14px 16px;
    border: 1px solid var(--color-line);
    border-radius: 16px;
    text-align: left;
    transition: border-color 160ms ease, background-color 160ms ease, box-shadow 160ms ease;
  }

  .onb-plan:hover {
    border-color: var(--color-mute-2);
  }

  .onb-plan.is-selected {
    border-color: color-mix(in oklab, var(--color-accent) 70%, var(--color-line));
    background: color-mix(in oklab, var(--color-accent) 8%, var(--color-paper));
    box-shadow: 0 0 0 3px color-mix(in oklab, var(--color-accent) 16%, transparent);
  }

  .onb-plan:focus-visible {
    outline: 2px solid var(--color-focus);
    outline-offset: 2px;
  }

  .onb-radio {
    width: 18px;
    height: 18px;
    flex: none;
    border: 2px solid var(--color-mute-2);
    border-radius: 999px;
    transition: border-color 160ms ease, box-shadow 160ms ease;
  }

  .is-selected .onb-radio {
    border-color: var(--color-accent);
    box-shadow: inset 0 0 0 3px var(--color-paper), inset 0 0 0 9px var(--color-accent);
  }

  .onb-plan-name {
    color: var(--color-ink);
    font-size: 14.5px;
    font-weight: 600;
  }

  .onb-plan-detail {
    display: block;
    margin-top: 3px;
    color: var(--color-mute);
    font-size: 12.5px;
  }

  .onb-plan-price {
    flex: none;
    color: var(--color-ink);
    font-size: 16px;
    font-weight: 650;
    letter-spacing: -0.02em;
    font-variant-numeric: tabular-nums;
  }

  .onb-pill {
    display: inline-flex;
    align-items: center;
    height: 20px;
    padding: 0 8px;
    border-radius: 999px;
    background: var(--color-paper-3);
    color: var(--color-ink);
    font-size: 11px;
    font-weight: 600;
  }

  .onb-pill-save {
    border: 1px solid color-mix(in oklab, var(--color-accent) 30%, transparent);
    background: color-mix(in oklab, var(--color-accent) 14%, transparent);
    color: color-mix(in oklab, var(--color-accent) 75%, var(--color-ink));
  }

  .onb-features-title {
    margin-top: 22px;
    color: var(--color-mute);
    font-size: 11.5px;
    font-weight: 700;
    letter-spacing: 0.1em;
    text-transform: uppercase;
  }

  .onb-features {
    display: grid;
    gap: 8px 20px;
    margin-top: 10px;
  }

  @media (min-width: 640px) {
    .onb-features {
      grid-template-columns: 1fr 1fr;
    }
  }

  .onb-features li {
    display: flex;
    align-items: flex-start;
    gap: 9px;
    color: var(--color-ink-2);
    font-size: 13.5px;
  }

  .onb-features li.is-highlight {
    color: var(--color-ink);
    font-weight: 600;
  }

  .onb-features :global(svg) {
    margin-top: 2px;
    flex: none;
    color: var(--color-accent);
  }

  .onb-feature-detail {
    color: var(--color-mute);
    font-weight: 400;
  }

  .onb-error {
    display: flex;
    align-items: flex-start;
    gap: 8px;
    margin-top: 18px;
    padding: 11px 14px;
    border: 1px solid color-mix(in oklab, var(--color-danger) 40%, var(--color-line));
    border-radius: 12px;
    background: color-mix(in oklab, var(--color-danger) 9%, var(--color-paper));
    color: var(--color-ink);
    font-size: 13px;
    line-height: 1.45;
  }

  .onb-error :global(svg) {
    margin-top: 1px;
    flex: none;
    color: var(--color-danger);
  }

  /* ---------- footer ---------- */
  .onb-footer {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    padding: 16px 24px;
    border-top: 1px solid var(--color-line);
  }

  @media (min-width: 900px) {
    .onb-footer {
      padding: 18px 40px;
    }
  }

  .onb-actions {
    display: flex;
    align-items: center;
    gap: 8px;
  }

  .onb-actions :global(.onb-btn svg) {
    flex: none;
  }

  /* On phones the two plan buttons stack full-width instead of squeezing their labels. */
  @media (max-width: 639px) {
    .onb-footer.is-final {
      flex-wrap: wrap;
    }

    .onb-footer.is-final .onb-actions {
      order: -1;
      width: 100%;
      flex-direction: column-reverse;
      align-items: stretch;
    }

    .onb-footer.is-final .onb-actions :global(.onb-btn) {
      width: 100%;
    }

    .onb-platforms li {
      height: 54px;
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .onb-step,
    .onb-plan,
    .onb-radio,
    .onb-progress span {
      transition: none;
    }
  }
</style>
