<script>
  /**
   * The empty vault, for someone who just signed up: the raccoon, one line, and a
   * paste box. Whatever they paste goes straight to the Account Assistant, which
   * reads it and saves it. Goes away once the first login is in the vault.
   */
  import { createEventDispatcher } from 'svelte';
  import { IconArrowUp } from '../icons.js';
  import { EXTENSION_STORE_URL, extensionAvailable } from '../extension-link.js';

  const dispatch = createEventDispatcher();
  const storeReady = extensionAvailable();
  const asset = 'v=20260925';

  let text = '';

  function submit() {
    const value = text.trim();
    if (!value) return;
    dispatch('paste', value);
    text = '';
  }

  /** Enter sends; Shift+Enter makes a new line for multi-line pastes. */
  function onKeydown(event) {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault();
      submit();
    }
  }
</script>

<section class="fr" aria-labelledby="fr-title">
  <div class="fr-inner">
    <div class="fr-mascot" aria-hidden="true">
      <img src="/raccoon-scout-560.webp?{asset}" alt="" width="560" height="560" decoding="async" />
    </div>

    <h2 id="fr-title" class="fr-title">Your vault is ready.</h2>
    <p class="fr-hint">Paste a login below, any way you like. It's saved encrypted on this device.</p>

    <form class="fr-paste" on:submit|preventDefault={submit}>
      <label class="sr-only" for="fr-paste">Paste a login</label>
      <textarea
        id="fr-paste"
        class="fr-field"
        rows="2"
        placeholder="Discord · NightOwl7 · you@example.com · password"
        autocomplete="off"
        spellcheck="false"
        bind:value={text}
        on:keydown={onKeydown}
      ></textarea>
      <button type="submit" class="fr-send" aria-label="Save this login" disabled={!text.trim()}>
        <IconArrowUp size={18} stroke={2.4} />
      </button>
    </form>

    <p class="fr-alt">
      <button type="button" class="fr-link" on:click={() => dispatch('add')}>Add by hand</button>
      <span class="fr-dot" aria-hidden="true">·</span>
      {#if storeReady}
        <a class="fr-link" href={EXTENSION_STORE_URL} target="_blank" rel="noopener">Get the browser extension</a>
      {:else}
        <span class="fr-soon">Browser extension coming soon</span>
      {/if}
      <span class="fr-dot" aria-hidden="true">·</span>
      <button type="button" class="fr-link" on:click={() => dispatch('import')}>Import a backup</button>
    </p>
  </div>
</section>

<style>
  .fr {
    display: grid;
    place-items: center;
    min-height: min(62vh, 640px);
    padding: 16px 0 32px;
  }

  .fr-inner {
    display: flex;
    flex-direction: column;
    align-items: center;
    width: min(100%, 460px);
    text-align: center;
    animation: fr-in 520ms cubic-bezier(0.16, 1, 0.3, 1) both;
  }

  @keyframes fr-in {
    from {
      opacity: 0;
      transform: translateY(10px);
    }
    to {
      opacity: 1;
      transform: none;
    }
  }

  .fr-mascot {
    width: 128px;
    height: 128px;
    margin-bottom: 4px;
    animation: fr-float 6s ease-in-out 800ms infinite;
  }

  .fr-mascot img {
    width: 100%;
    height: 100%;
    object-fit: contain;
    filter: drop-shadow(0 14px 22px color-mix(in oklab, var(--color-ink) 22%, transparent));
  }

  @keyframes fr-float {
    0%,
    100% {
      transform: translateY(0);
    }
    50% {
      transform: translateY(-5px);
    }
  }

  .fr-title {
    margin: 0;
    font-size: 24px;
    font-weight: 700;
    letter-spacing: -0.03em;
    line-height: 1.15;
    color: var(--color-ink);
  }

  .fr-hint {
    margin: 8px 0 0;
    max-width: 38ch;
    font-size: 13.5px;
    line-height: 1.5;
    color: var(--color-mute);
  }

  .fr-paste {
    position: relative;
    width: 100%;
    margin-top: 22px;
  }

  .fr-field {
    display: block;
    width: 100%;
    min-height: 74px;
    padding: 14px 58px 14px 16px;
    border: 1px solid var(--color-line);
    border-radius: 18px;
    background: var(--color-paper-2);
    color: var(--color-ink);
    font: inherit;
    font-size: 15px;
    line-height: 1.45;
    resize: none;
    box-shadow: inset 0 1px 0 color-mix(in oklab, #fff 4%, transparent);
    transition:
      border-color 160ms ease,
      box-shadow 160ms ease;
  }

  .fr-field::placeholder {
    color: color-mix(in oklab, var(--color-mute) 80%, transparent);
  }

  .fr-field:focus {
    outline: none;
    border-color: color-mix(in oklab, var(--color-accent) 60%, var(--color-line));
    box-shadow:
      0 0 0 4px color-mix(in oklab, var(--color-accent) 16%, transparent),
      inset 0 1px 0 color-mix(in oklab, #fff 4%, transparent);
  }

  .fr-send {
    position: absolute;
    right: 10px;
    bottom: 10px;
    display: grid;
    place-items: center;
    width: 38px;
    height: 38px;
    border: 0;
    border-radius: 999px;
    background: var(--color-accent);
    color: #08150b;
    cursor: pointer;
    transition:
      transform 160ms cubic-bezier(0.16, 1, 0.3, 1),
      opacity 160ms ease;
  }

  .fr-send:disabled {
    opacity: 0.35;
    cursor: default;
  }

  .fr-send:not(:disabled):hover {
    transform: scale(1.06);
  }

  .fr-send:focus-visible {
    outline: 2px solid var(--color-focus);
    outline-offset: 2px;
  }

  .fr-alt {
    display: flex;
    flex-wrap: wrap;
    justify-content: center;
    gap: 8px;
    margin: 16px 0 0;
    font-size: 13px;
    color: var(--color-mute);
  }

  .fr-link {
    padding: 0;
    border: 0;
    background: none;
    font: inherit;
    font-weight: 500;
    color: var(--color-ink);
    text-decoration: none;
    cursor: pointer;
  }

  .fr-link:hover {
    text-decoration: underline;
    text-underline-offset: 4px;
  }

  .fr-soon {
    color: var(--color-mute);
  }

  .fr-dot {
    color: color-mix(in oklab, var(--color-mute) 60%, transparent);
  }

  @media (max-width: 767px) {
    .fr {
      min-height: 0;
      padding: 18px 0 20px;
    }
    .fr-mascot {
      width: 108px;
      height: 108px;
    }
    .fr-title {
      font-size: 22px;
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .fr-inner,
    .fr-mascot {
      animation: none;
    }
    .fr-send,
    .fr-field {
      transition: none;
    }
  }
</style>
