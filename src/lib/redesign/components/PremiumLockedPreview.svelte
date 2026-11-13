<script>
  import Button from './Button.svelte';
  import {
    IconAlertTriangle,
    IconDeviceMobile,
    IconInfoCircle,
    IconKey,
    IconLock,
    IconMail,
    IconMessage,
    IconPlugConnected,
    IconShieldLock,
    IconSparkles
  } from '../icons.js';
  import { PREMIUM_PREVIEW_CTA, PREMIUM_PREVIEW_LOCK_LABEL, billingNoticeTone, premiumPreviewFinePrint } from '../premium-preview.js';
  import { ANDROID_APP_PREMIUM_NOTE, androidApp } from '../../../app/android-app-mode.js';

  export let headline = '';
  export let body = '';
  /** @type {{ icon: string, title: string, text: string }[]} */
  export let features = [];
  export let alsoIncluded = '';
  export let exampleCaption = '';
  export let ctaLabel = PREMIUM_PREVIEW_CTA;
  export let finePrint = premiumPreviewFinePrint();
  export let busy = false;
  export let message = '';
  export let startTrial = () => {};
  export let seePlans = () => {};

  const ICONS = {
    mail: IconMail,
    key: IconKey,
    plug: IconPlugConnected,
    phone: IconDeviceMobile,
    message: IconMessage,
    shield: IconShieldLock
  };

  $: tone = billingNoticeTone(message);
</script>

<div class="pp-page" data-premium-preview>
  <div class="pp-layout">
    <section class="pp-pitch" aria-labelledby="pp-headline" data-premium-preview-card>
      <span class="pp-eyebrow">
        <span class="pp-eyebrow-icon" role="img" aria-label={PREMIUM_PREVIEW_LOCK_LABEL}>
          <IconLock size={13} stroke={2} />
        </span>
        Premium
      </span>
      <h2 id="pp-headline">{headline}</h2>
      <p class="pp-body">{body}</p>

      <ul class="pp-features">
        {#each features as feature (feature.title)}
          <li>
            <span class="pp-feature-icon" aria-hidden="true">
              <svelte:component this={ICONS[feature.icon] || IconSparkles} size={17} stroke={1.8} />
            </span>
            <span>
              <strong>{feature.title}</strong>
              <span class="pp-feature-text">{feature.text}</span>
            </span>
          </li>
        {/each}
      </ul>

      {#if $androidApp}
        <!-- Android app (Google Play): no trial, price, or checkout button. -->
        <p class="pp-note">{ANDROID_APP_PREMIUM_NOTE}</p>
      {:else}
        {#if message}
          <p class="pp-notice" class:pp-notice-error={tone === 'error'} role={tone === 'error' ? 'alert' : 'status'}>
            <svelte:component this={tone === 'error' ? IconAlertTriangle : IconInfoCircle} size={15} stroke={1.9} />
            <span>{message}</span>
          </p>
        {/if}
        <div class="pp-actions">
          <Button size="lg" disabled={busy} on:click={startTrial}>
            {busy ? 'Opening secure checkout…' : ctaLabel}
          </Button>
          <Button size="lg" variant="secondary" disabled={busy} on:click={seePlans}>See all plans</Button>
        </div>
        <p class="pp-fine">{finePrint}</p>
      {/if}

      {#if alsoIncluded}
        <p class="pp-also">{alsoIncluded}</p>
      {/if}
    </section>

    <figure class="pp-example">
      <!-- A sample of the screen, not real data: hidden from screen readers, captioned as an example. -->
      <div class="pp-example-frame" aria-hidden="true" inert>
        <slot />
      </div>
      {#if exampleCaption}
        <figcaption>{exampleCaption}</figcaption>
      {/if}
    </figure>
  </div>
</div>

<style>
  .pp-page {
    flex: 1;
    min-height: 0;
    overflow-y: auto;
    padding: 48px 24px 56px;
  }

  .pp-layout {
    display: grid;
    gap: 48px;
    align-items: center;
    max-width: 1040px;
    margin: 0 auto;
    grid-template-columns: minmax(0, 1fr);
  }

  @media (min-width: 1024px) {
    .pp-layout {
      grid-template-columns: minmax(0, 1fr) minmax(0, 1.05fr);
      gap: 56px;
    }
  }

  .pp-eyebrow {
    display: inline-flex;
    align-items: center;
    gap: 7px;
    border: 1px solid var(--color-line);
    border-radius: 999px;
    padding: 4px 11px 4px 5px;
    font-size: 12px;
    font-weight: 600;
    letter-spacing: 0.01em;
    color: var(--color-ink);
    background: var(--color-paper-2);
  }

  .pp-eyebrow-icon {
    display: inline-flex;
    height: 20px;
    width: 20px;
    align-items: center;
    justify-content: center;
    border-radius: 999px;
    background: color-mix(in oklab, var(--color-accent) 18%, transparent);
    color: var(--color-accent);
  }

  h2 {
    margin: 18px 0 0;
    max-width: 18ch;
    font-size: clamp(26px, 3vw, 34px);
    line-height: 1.12;
    font-weight: 650;
    letter-spacing: -0.035em;
    color: var(--color-ink);
    text-wrap: balance;
  }

  .pp-body {
    margin: 14px 0 0;
    max-width: 46ch;
    font-size: 15px;
    line-height: 1.6;
    color: var(--color-ink-2);
  }

  .pp-features {
    margin: 28px 0 0;
    padding: 0;
    list-style: none;
    display: grid;
    gap: 16px;
  }

  .pp-features li {
    display: grid;
    grid-template-columns: 36px minmax(0, 1fr);
    gap: 14px;
    align-items: start;
  }

  .pp-feature-icon {
    display: inline-flex;
    height: 36px;
    width: 36px;
    align-items: center;
    justify-content: center;
    border: 1px solid var(--color-line);
    border-radius: 10px;
    background: var(--color-paper-2);
    color: var(--color-ink);
  }

  .pp-features strong {
    display: block;
    font-size: 14px;
    font-weight: 600;
    color: var(--color-ink);
  }

  .pp-feature-text {
    display: block;
    margin-top: 2px;
    font-size: 13.5px;
    line-height: 1.5;
    color: var(--color-mute);
  }

  .pp-notice {
    display: flex;
    gap: 8px;
    align-items: flex-start;
    margin: 28px 0 0;
    border: 1px solid var(--color-line);
    border-radius: var(--radius-md);
    background: var(--color-paper-2);
    padding: 10px 12px;
    font-size: 13px;
    line-height: 1.45;
    color: var(--color-ink-2);
  }

  .pp-notice :global(svg) {
    flex-shrink: 0;
    margin-top: 1px;
    color: var(--color-mute);
  }

  .pp-notice-error {
    border-color: color-mix(in oklab, var(--color-danger) 45%, var(--color-line));
    color: var(--color-ink);
  }

  .pp-notice-error :global(svg) {
    color: var(--color-danger);
  }

  .pp-actions {
    display: flex;
    flex-wrap: wrap;
    gap: 10px;
    margin-top: 28px;
  }

  .pp-notice + .pp-actions {
    margin-top: 14px;
  }

  .pp-fine {
    margin: 12px 0 0;
    max-width: 52ch;
    font-size: 12.5px;
    line-height: 1.5;
    color: var(--color-mute);
  }

  .pp-note {
    margin: 28px 0 0;
    font-size: 14px;
    line-height: 1.5;
    color: var(--color-ink-2);
  }

  .pp-also {
    margin: 24px 0 0;
    padding-top: 18px;
    border-top: 1px solid var(--color-line);
    max-width: 52ch;
    font-size: 13px;
    line-height: 1.5;
    color: var(--color-mute);
  }

  .pp-example {
    margin: 0;
    min-width: 0;
  }

  .pp-example-frame {
    user-select: none;
    pointer-events: none;
  }

  figcaption {
    margin-top: 12px;
    text-align: center;
    font-size: 12.5px;
    color: var(--color-mute);
  }

  @media (max-width: 640px) {
    .pp-page {
      padding: 28px 16px 40px;
    }

    .pp-actions :global(button) {
      flex: 1 1 100%;
    }
  }
</style>
