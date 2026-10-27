<script>
  import Button from './Button.svelte';
  import { IconLock } from '../icons.js';
  import {
    PREMIUM_PREVIEW_BENEFITS,
    PREMIUM_PREVIEW_CTA,
    PREMIUM_PREVIEW_LOCK_LABEL,
    premiumPreviewFinePrint
  } from '../premium-preview.js';
  import { ANDROID_APP_PREMIUM_NOTE, androidApp } from '../../../app/android-app-mode.js';

  export let headline = '';
  export let body = '';
  /** @type {string[]} */
  export let benefits = PREMIUM_PREVIEW_BENEFITS;
  export let ctaLabel = PREMIUM_PREVIEW_CTA;
  export let finePrint = premiumPreviewFinePrint();
  export let busy = false;
  export let message = '';
  export let startTrial = () => {};
</script>

<div class="pp-frame" data-premium-preview>
  <div class="pp-sample" aria-hidden="true" inert>
    <p class="pp-example-banner">Example preview: not a real inbox or number</p>
    <slot />
  </div>
  <div class="pp-veil" aria-hidden="true"></div>
  <section class="pp-card" aria-labelledby="pp-headline" data-premium-preview-card>
    <span class="pp-lock" role="img" aria-label={PREMIUM_PREVIEW_LOCK_LABEL}>
      <IconLock size={18} stroke={1.8} />
    </span>
    <h2 id="pp-headline">{headline}</h2>
    <p class="pp-body">{body}</p>
    {#if $androidApp}
      <!-- Android app (Google Play): no trial, price, or checkout button. -->
      <p class="pp-body">{ANDROID_APP_PREMIUM_NOTE}</p>
    {:else}
    <ul>
      {#each benefits as benefit}
        <li>{benefit}</li>
      {/each}
    </ul>
    {#if message}
      <p class="pp-error" role="alert">{message}</p>
    {/if}
    <Button class="pp-cta" size="lg" disabled={busy} on:click={startTrial}>
      {busy ? 'Opening secure checkout…' : ctaLabel}
    </Button>
    <p class="pp-fine">{finePrint}</p>
    {/if}
  </section>
</div>

<style>
  .pp-frame {
    position: relative;
    min-height: 0;
    flex: 1;
    overflow: hidden;
  }

  .pp-sample {
    height: 100%;
    min-height: 28rem;
    overflow: hidden;
    filter: blur(5px);
    transform: scale(1.02);
    user-select: none;
    pointer-events: none;
  }

  .pp-example-banner {
    margin: 0;
    padding: 8px 16px;
    background: color-mix(in oklab, var(--color-warn) 16%, var(--color-paper));
    color: var(--color-ink-2);
    font-size: 11px;
    font-weight: 600;
    letter-spacing: 0.04em;
    text-transform: uppercase;
    text-align: center;
  }

  .pp-veil {
    position: absolute;
    inset: 0;
    background: color-mix(in oklab, var(--color-paper) 42%, transparent);
    pointer-events: none;
  }

  .pp-card {
    position: absolute;
    z-index: 2;
    left: 50%;
    top: 50%;
    width: min(440px, calc(100% - 32px));
    transform: translate(-50%, -50%);
    border: 1px solid var(--color-line);
    border-radius: var(--radius-lg);
    background: var(--color-paper);
    box-shadow:
      0 12px 32px color-mix(in oklab, var(--color-ink) 10%, transparent),
      0 28px 64px color-mix(in oklab, var(--color-ink) 12%, transparent);
    padding: 22px 22px 18px;
    text-align: center;
  }

  .pp-lock {
    display: inline-flex;
    height: 36px;
    width: 36px;
    align-items: center;
    justify-content: center;
    border-radius: 999px;
    background: var(--color-paper-3);
    color: var(--color-ink);
    margin-bottom: 10px;
  }

  h2 {
    margin: 0;
    font-size: 18px;
    font-weight: 650;
    letter-spacing: -0.03em;
    color: var(--color-ink);
  }

  .pp-body {
    margin: 8px 0 0;
    font-size: 13px;
    line-height: 1.5;
    color: var(--color-ink-2);
  }

  ul {
    margin: 12px 0 0;
    padding: 0;
    list-style: none;
    display: grid;
    gap: 6px;
    text-align: left;
  }

  li {
    position: relative;
    padding-left: 16px;
    font-size: 13px;
    color: var(--color-ink);
  }

  li::before {
    content: '';
    position: absolute;
    left: 0;
    top: 0.55em;
    width: 6px;
    height: 6px;
    border-radius: 99px;
    background: var(--color-ok);
  }

  .pp-error {
    margin: 12px 0 0;
    font-size: 12.5px;
    color: var(--color-danger);
  }

  :global(.pp-cta) {
    margin-top: 16px;
    width: 100%;
  }

  .pp-fine {
    margin: 10px 0 0;
    font-size: 12px;
    line-height: 1.45;
    color: var(--color-mute);
  }

  @media (prefers-reduced-motion: reduce) {
    .pp-sample {
      filter: none;
      transform: none;
    }
  }
</style>
