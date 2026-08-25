<script>
  import { createEventDispatcher } from 'svelte';
  import { IconCheck, IconChevronRight } from '../icons.js';
  import { CHAT_PLANS } from './conversation.js';

  export let planId = 'free';
  const dispatch = createEventDispatcher();
  $: plan = CHAT_PLANS[planId] || CHAT_PLANS.free;
</script>

<article class="recommendation-card" aria-label="Recommended plan: {plan.name}">
  <p class="recommendation-label">Recommended for you</p>
  <div class="mt-2 flex items-start justify-between gap-3">
    <div>
      <h3 class="text-[16px] font-semibold tracking-[-0.025em] text-ink">LoginScout {plan.name}</h3>
      <p class="mt-1 text-[12px] leading-relaxed text-mute">{plan.summary}</p>
    </div>
    <p class="shrink-0 text-right text-[17px] font-semibold tracking-[-0.03em] text-ink">
      {plan.price}<span class="block text-[10px] font-medium tracking-normal text-mute">{plan.period}</span>
    </p>
  </div>

  {#if plan.note}<p class="mt-3 text-[11px] font-medium text-mute">{plan.note}</p>{/if}

  <ul class="mt-3 grid gap-1.5" aria-label="Included features">
    {#each plan.features as feature}
      <li class="flex items-start gap-2 text-[11px] leading-relaxed text-ink">
        <IconCheck size={14} stroke={2.2} class="mt-0.5 shrink-0 text-ok" />
        <span>{feature}</span>
      </li>
    {/each}
  </ul>

  <div class="mt-4 grid gap-2">
    <button type="button" class="recommendation-primary" on:click={() => dispatch('action', plan.primaryAction)}>
      {plan.primaryLabel}<IconChevronRight size={15} stroke={2} />
    </button>
    <button type="button" class="recommendation-secondary" on:click={() => dispatch('action', plan.secondaryAction)}>{plan.secondaryLabel}</button>
  </div>
</article>

<style>
  .recommendation-card {
    width: min(100%, 320px);
    border: 1px solid var(--chat-accent-line);
    border-radius: 14px;
    background: var(--chat-card);
    padding: 14px;
    box-shadow: 0 10px 26px color-mix(in oklab, var(--color-ink) 8%, transparent);
  }

  .recommendation-label {
    font-size: 10px;
    font-weight: 700;
    letter-spacing: 0.08em;
    text-transform: uppercase;
    color: var(--chat-accent-ink);
  }

  .recommendation-primary,
  .recommendation-secondary {
    display: inline-flex;
    min-height: 38px;
    align-items: center;
    justify-content: center;
    gap: 6px;
    border-radius: 10px;
    font-size: 12px;
    font-weight: 700;
    transition: transform 150ms ease, background-color 150ms ease, border-color 150ms ease;
  }

  .recommendation-primary {
    border: 1px solid color-mix(in oklab, var(--chat-cta) 72%, white);
    background: var(--chat-cta);
    color: var(--chat-cta-text);
    box-shadow: inset 0 1px 0 color-mix(in oklab, white 26%, transparent), 0 6px 14px color-mix(in oklab, var(--chat-cta) 24%, transparent);
  }

  .recommendation-primary:hover {
    background: var(--chat-cta-hover);
    transform: translateY(-1px);
  }
  .recommendation-secondary { border: 1px solid var(--chat-line-strong); color: var(--color-ink); }
  .recommendation-secondary:hover { background: var(--chat-hover); }
  .recommendation-primary:active,
  .recommendation-secondary:active { transform: scale(0.98); }
  .recommendation-primary:focus-visible,
  .recommendation-secondary:focus-visible { outline: 2px solid var(--color-focus); outline-offset: 2px; }
</style>
