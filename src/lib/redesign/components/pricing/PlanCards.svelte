<script>
  import { onMount } from 'svelte';
  import { tweened } from 'svelte/motion';
  import { cubicOut } from 'svelte/easing';
  import Button from '../Button.svelte';
  import { IconArrowRight, IconCheck, IconSparkles } from '../../icons.js';
  import {
    DEFAULT_BILLING_INTERVAL,
    clearCheckoutIntent,
    premiumPricing,
    pricingPlans,
    saveCheckoutIntent,
    signupHrefFor
  } from '../../pricing.js';
  import { reveal } from '../../reveal.js';

  /** @type {'monthly' | 'yearly'} */
  export let interval = DEFAULT_BILLING_INTERVAL;
  /** Plan names sit under the page's own heading: h2 on /pricing, h3 inside a homepage section. */
  export let headingLevel = 2;
  /** Each feature list is named "<plan> <listLabel>", e.g. "Premium includes". */
  export let listLabel = 'includes';

  let reducedMotion = false;

  $: pricing = premiumPricing(interval);
  $: isYearly = interval === 'yearly';
  $: premiumHref = signupHrefFor('premium', interval);
  $: planHeading = `h${headingLevel}`;

  // The displayed per-month number glides between $4.99 and $4.08 instead of snapping.
  const price = tweened(premiumPricing(interval).perMonth, {
    duration: 360,
    easing: cubicOut
  });
  $: price.set(pricing.perMonth, { duration: reducedMotion ? 0 : 360 });
  $: priceText = $price.toFixed(2);
  $: priceDollars = priceText.slice(0, priceText.indexOf('.'));
  $: priceCents = priceText.slice(priceText.indexOf('.') + 1);

  function rememberPremiumIntent() {
    saveCheckoutIntent({ plan: 'premium', interval });
  }

  function forgetIntent() {
    clearCheckoutIntent();
  }

  /** Soft spotlight that follows the pointer over the featured card (CSS vars only; no layout work). */
  function spotlight(node) {
    let frame = 0;
    const move = (event) => {
      if (reducedMotion) return;
      const rect = node.getBoundingClientRect();
      const x = ((event.clientX - rect.left) / rect.width) * 100;
      const y = ((event.clientY - rect.top) / rect.height) * 100;
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        node.style.setProperty('--mx', `${x}%`);
        node.style.setProperty('--my', `${y}%`);
      });
    };
    node.addEventListener('pointermove', move, { passive: true });
    return {
      destroy() {
        cancelAnimationFrame(frame);
        node.removeEventListener('pointermove', move);
      }
    };
  }

  onMount(() => {
    const media = window.matchMedia('(prefers-reduced-motion: reduce)');
    const sync = () => (reducedMotion = media.matches);
    sync();
    media.addEventListener?.('change', sync);
    return () => media.removeEventListener?.('change', sync);
  });
</script>

<div class="plan-grid">
  {#each pricingPlans as plan, index}
    {#if plan.featured}
      <article
        class="plan-card plan-featured reveal"
        style="--reveal-delay: {index * 80}ms"
        use:reveal
        use:spotlight
        aria-labelledby="plan-{plan.id}-name"
      >
        <span class="plan-badge">
          <IconSparkles size={13} stroke={2} aria-hidden="true" />
          {plan.badge}
        </span>
        <div class="plan-spot" aria-hidden="true"></div>
        <span class="plan-ring" aria-hidden="true"></span>

        <header class="plan-head">
          <svelte:element this={planHeading} id="plan-{plan.id}-name" class="plan-name">{plan.name}</svelte:element>
          <p class="plan-tagline">{plan.tagline}</p>
        </header>

        <div class="price-block">
          <div class="price-row">
            <span class="price-amount" aria-live="polite" aria-atomic="true">
              <span class="price-currency">$</span>{priceDollars}<span class="price-cents">.{priceCents}</span>
            </span>
            <span class="price-period">/ month</span>
          </div>
          <div class="price-meta">
            <p class="price-meta-line" class:is-active={!isYearly} aria-hidden={isYearly}>
              Billed monthly
            </p>
            <p class="price-meta-line" class:is-active={isYearly} aria-hidden={!isYearly}>
              <span>{premiumPricing('yearly').billedLabel}</span>
              <span class="savings-chip">{pricing.yearlySavingsLabel}</span>
            </p>
          </div>
        </div>

        <ul class="feature-list" aria-label="{plan.name} {listLabel}">
          {#each plan.features as feature, i}
            <li class="feature" class:feature-highlight={feature.highlight} style="--i: {i}">
              <span class="feature-check" aria-hidden="true"><IconCheck size={13} stroke={2.6} /></span>
              <span>
                {feature.label}{#if feature.detail}<span class="feature-detail">· {feature.detail}</span>{/if}
              </span>
            </li>
          {/each}
        </ul>

        <div class="plan-cta">
          <Button href={premiumHref} block size="lg" class="cta-premium" onclick={rememberPremiumIntent}>
            {pricing.ctaLabel}
            <IconArrowRight size={17} stroke={2.1} class="cta-arrow" aria-hidden="true" />
          </Button>
          <div class="cta-hint-stack">
            <p class="cta-hint" class:is-active={!isYearly} aria-hidden={isYearly}>
              {premiumPricing('monthly').ctaHint}
            </p>
            <p class="cta-hint" class:is-active={isYearly} aria-hidden={!isYearly}>
              {premiumPricing('yearly').ctaHint}
            </p>
          </div>
        </div>
      </article>
    {:else}
      <article
        class="plan-card reveal"
        style="--reveal-delay: {index * 80}ms"
        use:reveal
        aria-labelledby="plan-{plan.id}-name"
      >
        <header class="plan-head">
          <svelte:element this={planHeading} id="plan-{plan.id}-name" class="plan-name">{plan.name}</svelte:element>
          <p class="plan-tagline">{plan.tagline}</p>
        </header>

        <div class="price-block">
          <div class="price-row">
            <span class="price-amount"><span class="price-currency">$</span>0</span>
            <span class="price-period">forever</span>
          </div>
          <div class="price-meta">
            <p class="price-meta-line is-active">No card, no trial clock</p>
          </div>
        </div>

        <ul class="feature-list" aria-label="{plan.name} {listLabel}">
          {#each plan.features as feature, i}
            <li class="feature" style="--i: {i}">
              <span class="feature-check" aria-hidden="true"><IconCheck size={13} stroke={2.6} /></span>
              <span>{feature.label}</span>
            </li>
          {/each}
        </ul>

        <div class="plan-cta">
          <Button href={signupHrefFor('free')} variant="secondary" block size="lg" class="cta-free" onclick={forgetIntent}>
            {plan.ctaLabel}
          </Button>
          <div class="cta-hint-stack">
            <p class="cta-hint is-active">{plan.ctaHint}</p>
          </div>
        </div>
      </article>
    {/if}
  {/each}
</div>

<style>
  .plan-grid {
    --pp-accent: var(--color-accent);
    --pp-accent-soft: color-mix(in oklab, var(--color-accent) 14%, transparent);
    --pp-card: color-mix(in oklab, var(--color-paper-2) 92%, var(--color-paper));
    --pp-card-raised: color-mix(in oklab, var(--color-paper-2) 70%, var(--color-paper-3));
    --pp-shadow-sm: 0 1px 0 color-mix(in oklab, #fff 5%, transparent) inset, 0 10px 30px -14px rgba(0, 0, 0, 0.55);
    --pp-shadow-md: 0 1px 0 color-mix(in oklab, #fff 6%, transparent) inset, 0 24px 60px -24px rgba(0, 0, 0, 0.7);
    --pp-ease: cubic-bezier(0.16, 1, 0.3, 1);
    --pp-fast: 180ms;
    --pp-medium: 320ms;

    display: grid;
    gap: 16px;
  }

  :global(.rd-root:not(.dark)) .plan-grid {
    --pp-card: #ffffff;
    --pp-card-raised: #f7fbf3;
    --pp-shadow-sm: 0 1px 2px rgba(20, 40, 24, 0.05), 0 10px 26px -12px rgba(20, 40, 24, 0.14);
    --pp-shadow-md: 0 2px 6px rgba(20, 40, 24, 0.06), 0 26px 60px -26px rgba(20, 40, 24, 0.24);
  }

  @media (min-width: 768px) {
    .plan-grid {
      grid-template-columns: 1fr 1fr;
      gap: 20px;
    }
  }

  @media (min-width: 1024px) {
    .plan-grid {
      gap: 24px;
    }
  }

  /* ---------- plan cards ---------- */
  .plan-card {
    position: relative;
    display: flex;
    flex-direction: column;
    padding: 28px 26px 26px;
    border-radius: 22px;
    border: 1px solid var(--color-line);
    background: var(--pp-card);
    box-shadow: var(--pp-shadow-sm);
    transition:
      transform var(--pp-medium) var(--pp-ease),
      box-shadow var(--pp-medium) var(--pp-ease),
      border-color var(--pp-medium) ease;
    will-change: transform;
  }

  @media (min-width: 768px) {
    .plan-card {
      padding: 32px 30px 30px;
    }
  }

  @media (hover: hover) {
    .plan-card:hover {
      transform: translateY(-4px);
      box-shadow: var(--pp-shadow-md);
      border-color: color-mix(in oklab, var(--color-line) 60%, var(--color-mute-2));
    }
  }

  /* Featured card: gradient border that slowly rotates, soft ambient light, pointer spotlight. */
  .plan-featured {
    border-color: transparent;
    background: var(--pp-card-raised);
    box-shadow:
      0 1px 0 color-mix(in oklab, #fff 7%, transparent) inset,
      0 0 0 1px color-mix(in oklab, var(--color-accent) 12%, transparent),
      0 26px 70px -28px color-mix(in oklab, var(--color-accent) 55%, transparent),
      0 18px 40px -20px rgba(0, 0, 0, 0.6);
  }

  /* The ring is a 1px mask over the border. An oversized conic square spins behind it, so the only
     thing that animates is a transform (compositor only). Animating the gradient angle itself made
     phones restyle and repaint the whole card every frame. */
  .plan-ring {
    position: absolute;
    inset: -1px;
    z-index: 0;
    overflow: hidden;
    border-radius: inherit;
    padding: 1px;
    pointer-events: none;
    -webkit-mask: linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0);
    -webkit-mask-composite: xor;
    mask: linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0);
    mask-composite: exclude;
  }

  .plan-ring::before {
    content: '';
    position: absolute;
    inset: -100%;
    background: conic-gradient(
      from 0deg,
      color-mix(in oklab, var(--color-accent) 24%, var(--color-line)) 0%,
      color-mix(in oklab, var(--color-accent) 95%, #fff) 18%,
      color-mix(in oklab, var(--color-accent) 24%, var(--color-line)) 42%,
      color-mix(in oklab, var(--color-accent) 24%, var(--color-line)) 58%,
      color-mix(in oklab, var(--color-accent) 80%, #fff) 76%,
      color-mix(in oklab, var(--color-accent) 24%, var(--color-line)) 100%
    );
    animation: pp-spin 9s linear infinite;
  }

  @keyframes pp-spin {
    to {
      transform: rotate(360deg);
    }
  }

  @media (hover: hover) {
    .plan-featured:hover {
      border-color: transparent;
      box-shadow:
        0 1px 0 color-mix(in oklab, #fff 8%, transparent) inset,
        0 0 0 1px color-mix(in oklab, var(--color-accent) 22%, transparent),
        0 34px 90px -30px color-mix(in oklab, var(--color-accent) 70%, transparent),
        0 22px 48px -22px rgba(0, 0, 0, 0.65);
    }
  }

  :global(.rd-root:not(.dark)) .plan-featured {
    box-shadow:
      0 0 0 1px color-mix(in oklab, var(--color-accent) 16%, transparent),
      0 26px 60px -28px color-mix(in oklab, var(--color-accent) 45%, transparent),
      0 10px 30px -18px rgba(20, 40, 24, 0.22);
  }

  /* Ambient illumination: a fixed green bloom in the top-right corner. */
  .plan-featured::before {
    content: '';
    position: absolute;
    inset: 0;
    z-index: 0;
    border-radius: inherit;
    background: radial-gradient(60% 45% at 85% 0%, color-mix(in oklab, var(--color-accent) 22%, transparent), transparent 70%);
    pointer-events: none;
  }

  /* Pointer spotlight (CSS variables set from the spotlight action). */
  .plan-spot {
    position: absolute;
    inset: 0;
    z-index: 0;
    border-radius: inherit;
    background: radial-gradient(
      260px circle at var(--mx, 70%) var(--my, 20%),
      color-mix(in oklab, var(--color-accent) 16%, transparent),
      transparent 65%
    );
    opacity: 0;
    transition: opacity 280ms ease;
    pointer-events: none;
  }

  @media (hover: hover) {
    .plan-featured:hover .plan-spot {
      opacity: 1;
    }
  }

  .plan-card > :not(.plan-spot):not(.plan-badge):not(.plan-ring) {
    position: relative;
    z-index: 1;
  }

  .plan-badge {
    position: absolute;
    z-index: 2;
    top: -13px;
    left: 26px;
    display: inline-flex;
    align-items: center;
    gap: 6px;
    height: 26px;
    padding: 0 11px 0 9px;
    border-radius: 999px;
    font-size: 11.5px;
    font-weight: 700;
    letter-spacing: 0.06em;
    text-transform: uppercase;
    color: #06140a;
    background: var(--pp-accent);
    box-shadow:
      0 0 0 4px var(--pp-card-raised),
      0 8px 20px -8px color-mix(in oklab, var(--color-accent) 70%, transparent);
    overflow: hidden;
    isolation: isolate;
  }

  @media (min-width: 768px) {
    .plan-badge {
      left: 30px;
    }
  }

  /* Gentle shimmer sweep across the badge, every few seconds. */
  .plan-badge::after {
    content: '';
    position: absolute;
    inset: 0;
    z-index: 1;
    background: linear-gradient(105deg, transparent 30%, rgba(255, 255, 255, 0.45) 50%, transparent 70%);
    transform: translateX(-120%);
    animation: pp-shimmer 5.5s ease-in-out infinite;
    animation-delay: 1.2s;
    pointer-events: none;
  }

  @keyframes pp-shimmer {
    0%,
    100% {
      transform: translateX(-120%);
    }
    18%,
    100% {
      transform: translateX(120%);
    }
  }

  :global(.rd-root:not(.dark)) .plan-badge {
    color: #ffffff;
    background: #238638;
  }

  .plan-head {
    display: grid;
    gap: 6px;
  }

  .plan-name {
    font-size: 15px;
    font-weight: 600;
    letter-spacing: -0.01em;
    color: var(--color-ink);
  }

  .plan-featured .plan-name {
    color: color-mix(in oklab, var(--color-accent) 70%, var(--color-ink));
  }

  :global(.rd-root:not(.dark)) .plan-featured .plan-name {
    color: #1f7a2e;
  }

  .plan-tagline {
    font-size: 14px;
    line-height: 1.5;
    color: var(--color-mute);
    max-width: 34ch;
  }

  /* ---------- price block ---------- */
  .price-block {
    margin-top: 20px;
    display: grid;
    gap: 8px;
  }

  .price-row {
    display: flex;
    align-items: baseline;
    gap: 8px;
    min-height: 56px;
  }

  .price-amount {
    display: inline-flex;
    align-items: baseline;
    font-size: 52px;
    font-weight: 600;
    line-height: 1;
    letter-spacing: -0.05em;
    color: var(--color-ink);
    font-variant-numeric: tabular-nums;
    font-feature-settings: 'tnum' 1;
  }

  .price-currency {
    font-size: 28px;
    font-weight: 600;
    letter-spacing: -0.03em;
    margin-right: 2px;
    align-self: flex-start;
    margin-top: 6px;
    color: color-mix(in oklab, var(--color-ink) 78%, var(--color-mute));
  }

  .price-cents {
    font-size: 30px;
    letter-spacing: -0.03em;
    color: color-mix(in oklab, var(--color-ink) 85%, var(--color-mute));
  }

  .price-period {
    font-size: 15px;
    font-weight: 500;
    letter-spacing: -0.01em;
    color: var(--color-mute);
  }

  /* Both interval descriptions share one grid cell so switching never shifts layout. */
  .price-meta {
    display: grid;
    min-height: 26px;
  }

  .price-meta-line {
    grid-area: 1 / 1;
    display: inline-flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 6px 10px;
    font-size: 13.5px;
    color: var(--color-mute);
    opacity: 0;
    transform: translateY(6px);
    transition:
      opacity 240ms var(--pp-ease),
      transform 240ms var(--pp-ease);
    pointer-events: none;
  }

  .price-meta-line.is-active {
    opacity: 1;
    transform: translateY(0);
    pointer-events: auto;
    transition-delay: 60ms;
  }

  .savings-chip {
    display: inline-flex;
    align-items: center;
    height: 22px;
    padding: 0 8px;
    border-radius: 999px;
    font-size: 12px;
    font-weight: 600;
    letter-spacing: 0;
    color: color-mix(in oklab, var(--color-accent) 85%, var(--color-ink));
    background: var(--pp-accent-soft);
    border: 1px solid color-mix(in oklab, var(--color-accent) 28%, transparent);
    transform: scale(0.92);
    transition: transform 260ms var(--pp-ease) 90ms;
  }

  .price-meta-line.is-active .savings-chip {
    transform: scale(1);
  }

  :global(.rd-root:not(.dark)) .savings-chip {
    color: #1f7a2e;
    background: #e9f6ea;
    border-color: #bfe3c4;
  }

  /* ---------- feature list ---------- */
  .feature-list {
    display: grid;
    gap: 10px;
    margin: 22px 0 0;
    padding: 20px 0 0;
    list-style: none;
    border-top: 1px solid color-mix(in oklab, var(--color-line) 80%, transparent);
  }

  .feature {
    display: flex;
    align-items: flex-start;
    gap: 11px;
    font-size: 14.5px;
    line-height: 1.45;
    color: var(--color-ink-2);
    opacity: 1;
    transform: none;
  }

  :global(html.rd-js) .reveal:global(.is-visible) .feature {
    animation: pp-feature-in 380ms var(--pp-ease) both;
    animation-delay: calc(160ms + var(--i, 0) * 45ms);
  }

  :global(html.rd-js) .reveal:global(.reveal-ready):not(:global(.is-visible)) .feature {
    animation: none;
    opacity: 0;
    transform: translateY(6px);
  }

  @keyframes pp-feature-in {
    from {
      opacity: 0;
      transform: translateY(6px);
    }
    to {
      opacity: 1;
      transform: translateY(0);
    }
  }

  .feature-check {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 20px;
    height: 20px;
    margin-top: 1px;
    flex: none;
    border-radius: 999px;
    color: var(--pp-accent);
    background: var(--pp-accent-soft);
    border: 1px solid color-mix(in oklab, var(--color-accent) 22%, transparent);
    transition: background-color var(--pp-fast) ease, color var(--pp-fast) ease;
  }

  .plan-featured .feature-check {
    color: #06140a;
    background: var(--pp-accent);
    border-color: transparent;
    box-shadow: 0 4px 10px -4px color-mix(in oklab, var(--color-accent) 60%, transparent);
  }

  :global(.rd-root:not(.dark)) .feature-check {
    color: #1f7a2e;
    background: #e9f6ea;
    border-color: #cfe9d3;
  }

  :global(.rd-root:not(.dark)) .plan-featured .feature-check {
    color: #ffffff;
    background: #238638;
  }

  .feature-highlight {
    color: var(--color-ink);
    font-weight: 600;
  }

  .feature-detail {
    margin-left: 5px;
    color: var(--color-mute);
    font-weight: 400;
  }

  /* ---------- CTA ---------- */
  .plan-cta {
    margin-top: auto;
    padding-top: 24px;
  }

  .plan-grid :global(.cta-premium) {
    height: 52px;
    font-size: 15px;
    font-weight: 600;
    box-shadow:
      0 1px 0 rgba(255, 255, 255, 0.18) inset,
      0 10px 28px -10px color-mix(in oklab, var(--color-accent) 70%, transparent);
    transition:
      transform 160ms var(--pp-ease),
      box-shadow 200ms ease,
      background-color 160ms ease,
      filter 160ms ease;
  }

  .plan-grid :global(.cta-premium:hover) {
    box-shadow:
      0 1px 0 rgba(255, 255, 255, 0.22) inset,
      0 14px 34px -10px color-mix(in oklab, var(--color-accent) 85%, transparent);
    transform: translateY(-1px);
  }

  .plan-grid :global(.cta-premium:active) {
    transform: translateY(0) scale(0.985);
  }

  .plan-grid :global(.cta-premium .cta-arrow) {
    transition: transform 200ms var(--pp-ease);
  }

  .plan-grid :global(.cta-premium:hover .cta-arrow) {
    transform: translateX(3px);
  }

  .plan-grid :global(.cta-free) {
    height: 52px;
    font-size: 15px;
    font-weight: 600;
    transition:
      transform 160ms var(--pp-ease),
      background-color 160ms ease,
      border-color 160ms ease;
  }

  .plan-grid :global(.cta-free:hover) {
    transform: translateY(-1px);
    border-color: color-mix(in oklab, var(--color-line) 40%, var(--color-mute-2));
  }

  .cta-hint-stack {
    display: grid;
    margin-top: 10px;
    min-height: 18px;
  }

  .cta-hint {
    grid-area: 1 / 1;
    text-align: center;
    font-size: 12.5px;
    color: var(--color-mute);
    opacity: 0;
    transform: translateY(4px);
    transition:
      opacity 220ms var(--pp-ease),
      transform 220ms var(--pp-ease);
  }

  .cta-hint.is-active {
    opacity: 1;
    transform: translateY(0);
    transition-delay: 60ms;
  }

  /* ---------- reveal on scroll ----------
     Visible by default so a missed hydration or no-JS visit still shows the plans.
     `html.rd-js` + `.reveal-ready` is the only hidden state, and the action adds
     that only for nodes that are still outside the viewport. */
  .reveal {
    opacity: 1;
  }

  /* Entrance only after the reveal action marks the card visible; see LandingScreen. */
  :global(html.rd-js) .reveal:global(.is-visible) {
    animation: pp-reveal-in 520ms var(--pp-ease) backwards;
    animation-delay: var(--reveal-delay, 0ms);
  }

  @keyframes pp-reveal-in {
    from {
      opacity: 0;
      transform: translateY(14px);
    }
    to {
      opacity: 1;
      transform: translateY(0);
    }
  }

  :global(html.rd-js) .reveal:global(.reveal-ready):not(:global(.is-visible)) {
    animation: none;
    opacity: 0;
    transform: translateY(14px);
    transition: none;
  }

  /* Card hover transform must not fight the reveal transition once visible. */
  .plan-card.reveal:global(.is-visible) {
    opacity: 1;
    transition:
      transform var(--pp-medium) var(--pp-ease),
      box-shadow var(--pp-medium) var(--pp-ease),
      border-color var(--pp-medium) ease,
      opacity 520ms var(--pp-ease);
  }

  @media (max-width: 767px) {
    .plan-card {
      padding: 26px 20px 22px;
      border-radius: 20px;
    }

    .plan-badge {
      left: 20px;
    }

    .price-amount {
      font-size: 46px;
    }

    .price-currency {
      font-size: 24px;
      margin-top: 5px;
    }

    .price-cents {
      font-size: 26px;
    }
  }

  @media (max-width: 359px) {
    .price-amount {
      font-size: 42px;
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .plan-featured,
    .plan-featured.reveal,
    .plan-badge::after,
    .reveal,
    .feature,
    :global(html.rd-js) .reveal:global(.reveal-ready):not(:global(.is-visible)),
    :global(html.rd-js) .reveal:global(.reveal-ready):not(:global(.is-visible)) .feature {
      animation: none;
    }

    .reveal,
    .feature,
    .price-meta-line,
    .cta-hint,
    .savings-chip,
    .plan-card,
    .plan-card.reveal:global(.is-visible),
    .plan-spot,
    :global(html.rd-js) .reveal:global(.reveal-ready):not(:global(.is-visible)) {
      transition: none;
    }

    .reveal,
    .feature,
    :global(html.rd-js) .reveal:global(.reveal-ready):not(:global(.is-visible)),
    :global(html.rd-js) .reveal:global(.reveal-ready):not(:global(.is-visible)) .feature {
      opacity: 1;
      transform: none;
    }

    .plan-card:hover {
      transform: none;
    }

    .plan-spot {
      display: none;
    }

    .plan-ring::before {
      animation: none;
    }
  }
</style>
