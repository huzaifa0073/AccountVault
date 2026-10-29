<script>
  import { createEventDispatcher } from 'svelte';
  import Button from '../components/Button.svelte';
  import CopyButton from '../components/CopyButton.svelte';
  import { COPY, verifyDomainNote } from './copy.js';
  import { verificationOpenPlan } from './verify-link.js';
  import { androidApp } from '../../../app/android-app-mode.js';

  /** @type {'locked' | 'offer' | 'watching' | 'found' | 'timeout' | 'error'} */
  export let phase = 'offer';
  export let draft = {};
  export let result = { emailCode: '', smsCode: '', link: '' };
  export let billingBusy = '';

  const dispatch = createEventDispatcher();

  $: plan = verificationOpenPlan(result.link || '');
  $: domainNote = plan.ok ? verifyDomainNote(plan.domain) : '';

  function verify() {
    if (!plan.ok) return;
    dispatch('verify', plan.href);
  }
</script>

<article class="aa-watch" aria-label="Watch for confirmation">
  {#if phase === 'locked' && $androidApp}
    <!-- Android app (Google Play): no trial, price, or checkout button. -->
    <div class="aa-lock" data-assistant-lock="E001">
      <p class="sr-only">{COPY.lockedControl}</p>
      <p class="aa-kicker">Watch for my code</p>
      <p>{COPY.appWatchLocked}</p>
    </div>
  {:else if phase === 'locked'}
    <div class="aa-lock" data-assistant-lock="E001">
      <p class="sr-only">{COPY.lockedControl}</p>
      <p class="aa-kicker">Watch for my code</p>
      <p>{COPY.watchLocked}</p>
      <p class="aa-sample">{COPY.sampleCode} · {COPY.sampleLabel}</p>
      <Button size="sm" disabled={Boolean(billingBusy)} on:click={() => dispatch('trial')}>
        {COPY.trialCta}
      </Button>
      <p class="aa-fine">{COPY.trialFinePrint}</p>
    </div>
  {:else if phase === 'offer'}
    <p class="aa-kicker">Next step</p>
    <p>{COPY.watchOfferNote}</p>
    <Button size="sm" on:click={() => dispatch('watch')}>{COPY.watchOfferLabel}</Button>
  {:else if phase === 'watching'}
    <p class="aa-kicker">Watching</p>
    <p>{COPY.watchingInbox}</p>
    {#if draft.phone}
      <p class="aa-fine">{COPY.watchingSms} {draft.phone}</p>
    {/if}
  {:else if phase === 'found'}
    <p class="aa-kicker">Code found</p>
    {#if result.emailCode}
      <div class="aa-hit">
        <span>{COPY.watchFoundEmail}</span>
        <strong class="mono">{result.emailCode}</strong>
        <CopyButton value={result.emailCode} label={COPY.copyCodeLabel} />
      </div>
    {/if}
    {#if result.smsCode}
      <div class="aa-hit">
        <span>{COPY.watchFoundSms}</span>
        <strong class="mono">{result.smsCode}</strong>
        <CopyButton value={result.smsCode} label={COPY.copyCodeLabel} />
      </div>
    {/if}
    {#if plan.ok}
      <div class="aa-hit">
        <span>{COPY.watchFoundLink}</span>
        <strong class="link">{plan.domain}</strong>
      </div>
      <p class="aa-fine">{domainNote}</p>
      <Button size="sm" on:click={verify}>{COPY.verifyForMe}</Button>
    {/if}
    <p class="aa-fine">{COPY.watchFoundSaved}</p>
  {:else if phase === 'error'}
    <p>{COPY.watchError}</p>
    <Button size="sm" on:click={() => dispatch('watch')}>{COPY.retryLabel}</Button>
  {:else}
    <p>{COPY.watchTimeout}</p>
    <Button size="sm" on:click={() => dispatch('watch')}>{COPY.retryLabel}</Button>
  {/if}
</article>

<style>
  .aa-watch {
    width: 100%;
    max-width: 480px;
    border: 1px solid var(--color-line);
    border-radius: 20px;
    background: color-mix(in oklab, var(--color-paper-2) 72%, var(--color-paper));
    padding: 16px;
  }
  .aa-kicker {
    margin: 0 0 6px;
    color: var(--color-mute);
    font-size: 10px;
    font-weight: 700;
    letter-spacing: 0.08em;
    text-transform: uppercase;
  }
  p { margin: 0 0 10px; font-size: 13px; line-height: 1.45; }
  .aa-fine, .aa-sample {
    margin: 0 0 10px;
    color: var(--color-mute);
    font-size: 11px;
    line-height: 1.45;
  }
  .aa-lock {
    display: grid;
    gap: 8px;
  }
  .aa-hit {
    display: grid;
    grid-template-columns: minmax(0, 1fr) auto;
    align-items: center;
    gap: 6px 8px;
    margin-bottom: 10px;
    font-size: 12px;
  }
  .aa-hit span { color: var(--color-mute); grid-column: 1 / -1; }
  .mono { font-family: ui-monospace, monospace; overflow-wrap: anywhere; }
  .link { overflow-wrap: anywhere; }
  @media (max-width: 639px) {
    .aa-watch { width: 100%; }
  }
</style>
