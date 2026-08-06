<script>
  import {
    IconCheck,
    IconChevronRight,
    IconLock,
    IconX
  } from '@tabler/icons-svelte';

  export let billing = { plan: 'free' };
  export let busy = '';
  export let message = '';
  export let embedded = false;
  export let onClose = null;
  export let onCheckout = () => {};

  let interval = 'yearly';

  const plan = {
    name: 'Plus',
    monthly: 4.99,
    yearly: 49,
    features: [
      'Store up to 100 accounts',
      'Encrypted cloud sync',
      'Unlimited temporary mailbox addresses',
      'Burner number access',
      'Quick links and reminders'
    ]
  };

  $: yearlyMonthly = plan.yearly / 12;
  $: yearlySavings = Math.round((1 - plan.yearly / (plan.monthly * 12)) * 100);
  $: paidPlanActive = billing.plan === 'premium' || billing.plan === 'pro';
  $: isYearly = interval === 'yearly';
  $: disclosure = isYearly
    ? `Free for 3 days, then $${plan.yearly}/year. Cancel anytime.`
    : `$${plan.monthly.toFixed(2)}/month. Cancel anytime.`;
  $: checkoutLabel = isYearly ? 'Start my 3-day free trial' : 'Continue monthly';
</script>

<section class:embedded class="paywall" aria-labelledby="paywall-title">
  <header class="paywall-topbar">
    <div class="paywall-brand" aria-label="Login Scout Premium">
      <span class="paywall-brand-icon"><IconLock size={18} stroke={2.1} /></span>
      <span class="paywall-brand-copy">
        <strong>Login Scout</strong>
        <small>Premium</small>
      </span>
    </div>
    {#if onClose}
      <button class="paywall-close" type="button" aria-label="Close upgrade" on:click={onClose}>
        <IconX size={19} stroke={2} />
      </button>
    {/if}
  </header>

  <div class="paywall-copy">
    <h2 id="paywall-title">Keep your whole account library together.</h2>
    <p>Upgrade once you need more room. Your existing vault stays private and ready to use.</p>
  </div>

  <div class="billing-choices" role="radiogroup" aria-label="Choose billing frequency">
    <button
      class:selected={isYearly}
      role="radio"
      aria-checked={isYearly}
      type="button"
      on:click={() => (interval = 'yearly')}
    >
      <span class="choice-main">
        <span class="choice-heading">
          <strong>Yearly</strong>
          <small class="trial-badge">3 days free</small>
        </span>
        <small>Then ${plan.yearly} billed once a year</small>
      </span>
      <span class="choice-value">
        <small>Save {yearlySavings}%</small>
        <strong>${yearlyMonthly.toFixed(2)}<span>/mo</span></strong>
      </span>
    </button>

    <button
      class:selected={!isYearly}
      role="radio"
      aria-checked={!isYearly}
      type="button"
      on:click={() => (interval = 'monthly')}
    >
      <span class="choice-main">
        <span class="choice-heading"><strong>Monthly</strong></span>
        <small>Pay month to month with no trial</small>
      </span>
      <span class="choice-value">
        <strong>${plan.monthly.toFixed(2)}<span>/mo</span></strong>
      </span>
    </button>
  </div>

  <ul class="paywall-features" aria-label="Plus plan features">
    {#each plan.features as feature}
      <li>
        <span class="feature-check" aria-hidden="true"><IconCheck size={15} stroke={2.6} /></span>
        <span>{feature}</span>
      </li>
    {/each}
  </ul>

  <button
    class="paywall-continue"
    type="button"
    disabled={Boolean(busy) || paidPlanActive}
    on:click={() => onCheckout('premium', interval)}
  >
    <span>
      {busy === 'premium'
        ? 'Opening secure checkout...'
        : paidPlanActive
          ? 'Your paid plan is active'
          : checkoutLabel}
    </span>
    {#if busy !== 'premium' && !paidPlanActive}<IconChevronRight size={19} stroke={2.4} />{/if}
  </button>

  <p class="paywall-total">{paidPlanActive ? 'Manage your subscription from Account settings.' : disclosure}</p>
  <p class="paywall-security"><IconLock size={14} stroke={2} /> Secure checkout powered by Stripe</p>

  {#if message}
    <p class="paywall-message" role="alert">{message}</p>
  {/if}
</section>

<style>
  .paywall {
    width: min(500px, 100%);
    margin: 0 auto;
    color: var(--text);
  }

  .paywall:not(.embedded) {
    border: 1px solid color-mix(in srgb, var(--accent) 24%, var(--border));
    border-radius: 24px;
    padding: 20px;
    background: var(--panel-strong);
    box-shadow: 0 28px 90px color-mix(in srgb, var(--page) 62%, transparent);
  }

  .paywall-topbar {
    display: flex;
    min-height: 34px;
    align-items: center;
    justify-content: space-between;
  }

  .paywall-brand {
    display: inline-flex;
    align-items: center;
    gap: 9px;
    color: var(--text);
  }

  .paywall-brand-icon {
    display: grid;
    width: 30px;
    height: 30px;
    place-items: center;
    border-radius: 10px;
    background: var(--accent);
    color: #f8fbff;
  }

  .paywall-brand-copy {
    display: grid;
    gap: 1px;
    text-align: left;
  }

  .paywall-brand-copy strong {
    font-size: 0.83rem;
    font-weight: 850;
    line-height: 1.1;
  }

  .paywall-brand-copy small {
    color: var(--muted);
    font-size: 0.67rem;
    font-weight: 700;
    line-height: 1.2;
  }

  .paywall-close {
    display: grid;
    width: 36px;
    height: 36px;
    place-items: center;
    border: 1px solid var(--border);
    border-radius: 12px;
    background: var(--panel-soft);
    color: var(--muted);
    transition: border-color 180ms ease, color 180ms ease, transform 180ms ease;
  }

  .paywall-close:hover {
    border-color: color-mix(in srgb, var(--accent) 50%, var(--border));
    color: var(--text);
  }

  .paywall-copy {
    margin: 18px auto;
    text-align: center;
  }

  h2 {
    max-width: 430px;
    margin: 0 auto;
    font-size: clamp(1.75rem, 5.5vw, 2.3rem);
    line-height: 1.06;
    letter-spacing: -0.045em;
  }

  .paywall-copy > p:last-child {
    max-width: 390px;
    margin: 10px auto 0;
    color: var(--muted);
    font-size: 0.88rem;
    line-height: 1.45;
  }

  .billing-choices {
    display: grid;
    gap: 9px;
  }

  .billing-choices button {
    display: flex;
    min-height: 72px;
    align-items: center;
    justify-content: space-between;
    gap: 18px;
    border: 1px solid var(--border);
    border-radius: 15px;
    padding: 12px 14px;
    background: var(--panel-soft);
    color: var(--text);
    text-align: left;
    transition: border-color 180ms ease, background 180ms ease, transform 180ms ease;
  }

  .billing-choices button.selected {
    border-color: var(--accent);
    background: color-mix(in srgb, var(--accent) 9%, var(--panel-strong));
    box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--accent) 32%, transparent);
  }

  .choice-main,
  .choice-value {
    display: grid;
    gap: 4px;
  }

  .choice-heading {
    display: flex;
    align-items: center;
    gap: 8px;
  }

  .choice-heading strong {
    font-size: 0.92rem;
  }

  .choice-main > small {
    color: var(--muted);
    font-size: 0.7rem;
  }

  .trial-badge {
    border-radius: 999px;
    padding: 3px 7px;
    background: color-mix(in srgb, var(--active) 16%, transparent);
    color: var(--active);
    font-size: 0.63rem;
    font-weight: 900;
  }

  .choice-value {
    justify-items: end;
    white-space: nowrap;
  }

  .choice-value > small {
    color: var(--active);
    font-size: 0.67rem;
    font-weight: 850;
  }

  .choice-value strong {
    font-size: 1rem;
  }

  .choice-value strong span {
    color: var(--muted);
    font-size: 0.7rem;
    font-weight: 700;
  }

  .paywall-features {
    display: grid;
    gap: 8px;
    margin: 16px 0 4px;
    padding: 12px 14px;
    border: 1px solid color-mix(in srgb, var(--border) 92%, transparent);
    border-radius: 14px;
    background: color-mix(in srgb, var(--panel-soft) 88%, transparent);
    list-style: none;
  }

  .paywall-features li {
    display: grid;
    grid-template-columns: auto minmax(0, 1fr);
    align-items: center;
    gap: 10px;
    color: var(--text);
    font-size: 0.82rem;
    font-weight: 650;
    line-height: 1.35;
  }

  .feature-check {
    display: grid;
    width: 22px;
    height: 22px;
    place-items: center;
    border-radius: 999px;
    background: color-mix(in srgb, var(--active) 16%, transparent);
    color: var(--active);
  }

  .paywall-features :global(svg) {
    display: block;
  }

  .paywall-continue {
    position: relative;
    isolation: isolate;
    overflow: hidden;
    display: flex;
    width: 100%;
    min-height: 54px;
    align-items: center;
    justify-content: center;
    padding-inline: 52px;
    border: 1px solid var(--accent);
    border-radius: 15px;
    background: var(--accent);
    color: #f8fbff;
    font-weight: 900;
    box-shadow: 0 12px 28px color-mix(in srgb, var(--accent) 23%, transparent);
    transition:
      transform 200ms cubic-bezier(0.2, 0.8, 0.2, 1),
      box-shadow 200ms ease,
      filter 200ms ease;
  }

  .paywall-continue::before {
    position: absolute;
    inset: -1px;
    z-index: -1;
    content: '';
    background: linear-gradient(
      108deg,
      transparent 28%,
      rgb(255 255 255 / 0.18) 47%,
      transparent 66%
    );
    opacity: 0;
    transform: translateX(-46%);
    transition: transform 360ms cubic-bezier(0.2, 0.8, 0.2, 1), opacity 180ms ease;
  }

  .paywall-continue:not(:disabled):hover {
    filter: brightness(1.06);
    transform: translateY(-2px);
    box-shadow: 0 17px 34px color-mix(in srgb, var(--accent) 34%, transparent);
  }

  .paywall-continue:not(:disabled):hover::before {
    opacity: 1;
    transform: translateX(46%);
  }

  .paywall-continue :global(svg) {
    position: absolute;
    right: 21px;
    width: 19px;
    height: 19px;
    pointer-events: none;
    transition: transform 200ms cubic-bezier(0.2, 0.8, 0.2, 1);
  }

  .paywall-continue:not(:disabled):hover :global(svg) {
    transform: translateX(3px);
  }

  .paywall-continue:not(:disabled):active,
  .billing-choices button:active,
  .paywall-close:active {
    transform: scale(0.985);
  }

  .paywall-continue:disabled {
    cursor: default;
    opacity: 0.68;
  }

  .paywall-total,
  .paywall-security {
    margin: 9px 0 0;
    color: var(--muted);
    text-align: center;
    font-size: 0.72rem;
  }

  .paywall-security {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 5px;
  }

  .paywall-message {
    margin: 12px 0 0;
    border: 1px solid color-mix(in srgb, #dc2626 30%, var(--border));
    border-radius: 12px;
    padding: 10px 12px;
    background: color-mix(in srgb, #dc2626 8%, var(--panel-strong));
    color: color-mix(in srgb, #dc2626 80%, var(--text));
    font-size: 0.78rem;
    font-weight: 750;
  }

  @media (max-width: 520px) {
    .paywall:not(.embedded) {
      border-radius: 22px 22px 0 0;
      padding: 18px 16px 22px;
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .paywall-close,
    .billing-choices button,
    .paywall-continue {
      transition-duration: 0.01ms;
    }

    .paywall-continue::before,
    .paywall-continue :global(svg) {
      transition-duration: 0.01ms;
    }
  }
</style>
