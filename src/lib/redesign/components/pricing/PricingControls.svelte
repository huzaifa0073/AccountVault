<script>
  import { IconCreditCard, IconLock, IconShieldLock } from '../../icons.js';
  import { premiumPricing } from '../../pricing.js';

  /** @type {'monthly' | 'yearly'} */
  export let interval;

  const savingsLabel = premiumPricing('yearly').savingsLabel;

  const trust = [
    { icon: IconLock, label: 'No card for Free' },
    { icon: IconCreditCard, label: 'Payments by Stripe' },
    { icon: IconShieldLock, label: 'Cancel anytime' }
  ];

  $: isYearly = interval === 'yearly';

  /** @param {'monthly' | 'yearly'} next */
  function selectInterval(next) {
    if (next !== interval) interval = next;
  }

  /** Arrow keys move between the two radio options; Home/End jump. */
  function onToggleKeydown(event) {
    const keys = ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Home', 'End'];
    if (!keys.includes(event.key)) return;
    event.preventDefault();
    const next =
      event.key === 'Home' ? 'monthly' : event.key === 'End' ? 'yearly' : isYearly ? 'monthly' : 'yearly';
    selectInterval(next);
    const target = event.currentTarget.querySelector(`[data-interval="${next}"]`);
    target?.focus();
  }
</script>

<div class="pricing-controls">
  <div
    class="billing-toggle"
    class:is-yearly={isYearly}
    role="radiogroup"
    aria-label="Billing interval"
    tabindex="-1"
    on:keydown={onToggleKeydown}
  >
    <span class="billing-thumb" aria-hidden="true"></span>
    <button
      type="button"
      role="radio"
      data-interval="monthly"
      class="billing-option"
      class:is-active={!isYearly}
      aria-checked={!isYearly}
      tabindex={isYearly ? -1 : 0}
      on:click={() => selectInterval('monthly')}
    >
      Monthly
    </button>
    <button
      type="button"
      role="radio"
      data-interval="yearly"
      class="billing-option"
      class:is-active={isYearly}
      aria-checked={isYearly}
      tabindex={isYearly ? 0 : -1}
      on:click={() => selectInterval('yearly')}
    >
      Annual
      <span class="save-pill">{savingsLabel}</span>
    </button>
  </div>

  <ul class="trust-row" aria-label="Billing reassurance">
    {#each trust as item}
      <li>
        <svelte:component this={item.icon} size={14} stroke={1.9} aria-hidden="true" />
        {item.label}
      </li>
    {/each}
  </ul>
</div>

<style>
  .pricing-controls {
    --pp-accent: var(--color-accent);
    --pp-accent-soft: color-mix(in oklab, var(--color-accent) 14%, transparent);
    --pp-accent-line: color-mix(in oklab, var(--color-accent) 55%, var(--color-line));
    --pp-ease: cubic-bezier(0.16, 1, 0.3, 1);
    --pp-fast: 180ms;

    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 14px 20px;
  }

  @media (min-width: 1024px) {
    .pricing-controls {
      flex-direction: column;
      align-items: flex-end;
      justify-content: flex-end;
      gap: 14px;
      padding-bottom: 4px;
    }
  }

  .billing-toggle {
    --toggle-pad: 4px;
    position: relative;
    display: grid;
    grid-template-columns: 1fr 1fr;
    align-items: stretch;
    padding: var(--toggle-pad);
    border-radius: 999px;
    border: 1px solid var(--color-line);
    background: color-mix(in oklab, var(--color-paper-2) 85%, var(--color-paper));
    box-shadow: inset 0 1px 0 color-mix(in oklab, #fff 4%, transparent), 0 6px 20px -12px rgba(0, 0, 0, 0.5);
    isolation: isolate;
  }

  :global(.rd-root:not(.dark)) .billing-toggle {
    background: #f1f6ec;
    box-shadow: inset 0 1px 2px rgba(20, 40, 24, 0.06);
  }

  .billing-thumb {
    position: absolute;
    top: var(--toggle-pad);
    bottom: var(--toggle-pad);
    left: var(--toggle-pad);
    width: calc(50% - var(--toggle-pad));
    border-radius: 999px;
    background: var(--color-paper);
    border: 1px solid var(--pp-accent-line);
    box-shadow:
      0 1px 0 color-mix(in oklab, #fff 6%, transparent) inset,
      0 6px 16px -8px color-mix(in oklab, var(--color-accent) 45%, transparent),
      0 2px 6px rgba(0, 0, 0, 0.25);
    transform: translateX(0);
    transition: transform 260ms var(--pp-ease);
    z-index: 0;
  }

  .billing-toggle.is-yearly .billing-thumb {
    transform: translateX(100%);
  }

  :global(.rd-root:not(.dark)) .billing-thumb {
    background: #ffffff;
    box-shadow: 0 1px 2px rgba(20, 40, 24, 0.08), 0 6px 14px -8px rgba(20, 40, 24, 0.22);
  }

  .billing-option {
    position: relative;
    z-index: 1;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 8px;
    min-height: 40px;
    padding: 0 18px;
    border-radius: 999px;
    border: 0;
    background: transparent;
    color: var(--color-mute);
    font-size: 14px;
    font-weight: 600;
    letter-spacing: -0.01em;
    white-space: nowrap;
    cursor: pointer;
    transition: color var(--pp-fast) ease;
  }

  .billing-option:hover {
    color: var(--color-ink);
  }

  .billing-option.is-active {
    color: var(--color-ink);
  }

  .billing-option:focus-visible {
    outline: 2px solid var(--color-focus);
    outline-offset: 2px;
  }

  .save-pill {
    display: inline-flex;
    align-items: center;
    height: 20px;
    padding: 0 7px;
    border-radius: 999px;
    font-size: 11px;
    font-weight: 700;
    letter-spacing: 0.02em;
    color: color-mix(in oklab, var(--color-accent) 80%, var(--color-ink));
    background: var(--pp-accent-soft);
    border: 1px solid color-mix(in oklab, var(--color-accent) 30%, transparent);
    transition: background-color var(--pp-fast) ease, color var(--pp-fast) ease;
  }

  .billing-option.is-active .save-pill {
    color: #06140a;
    background: var(--pp-accent);
    border-color: transparent;
  }

  :global(.rd-root:not(.dark)) .save-pill {
    color: #1f7a2e;
  }

  :global(.rd-root:not(.dark)) .billing-option.is-active .save-pill {
    color: #ffffff;
    background: #238638;
  }

  .trust-row {
    display: flex;
    flex-wrap: wrap;
    gap: 6px 18px;
    margin: 0;
    padding: 0;
    list-style: none;
    font-size: 13px;
    color: var(--color-mute);
  }

  .trust-row li {
    display: inline-flex;
    align-items: center;
    gap: 6px;
  }

  .trust-row :global(svg) {
    color: color-mix(in oklab, var(--color-accent) 75%, var(--color-mute));
  }

  @media (max-width: 767px) {
    .trust-row {
      width: 100%;
      gap: 6px 14px;
      font-size: 12.5px;
    }
  }

  @media (max-width: 479px) {
    .billing-toggle {
      width: 100%;
    }

    .billing-option {
      padding: 0 10px;
      font-size: 13.5px;
    }

    .save-pill {
      padding: 0 6px;
      font-size: 10.5px;
    }

    .trust-row li:last-child {
      display: none;
    }
  }

  @media (max-width: 359px) {
    .billing-option {
      gap: 5px;
      padding: 0 6px;
      font-size: 13px;
    }

    .save-pill {
      padding: 0 5px;
      font-size: 10px;
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .billing-thumb {
      transition: none;
    }
  }
</style>
