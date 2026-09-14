<script>
  import { createEventDispatcher } from 'svelte';
  import { IconArrowUp } from '../icons.js';

  export let disabled = false;
  let value = '';
  let input;
  const dispatch = createEventDispatcher();

  export function focus() {
    input?.focus();
  }

  function submit() {
    const message = value.trim();
    if (!message || disabled) return;
    value = '';
    dispatch('submit', message);
  }

  function keydown(event) {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault();
      submit();
    }
  }
</script>

<form class="composer" on:submit|preventDefault={submit}>
  <label class="sr-only" for="loginscout-chat-input">Ask LoginScout anything</label>
  <textarea
    id="loginscout-chat-input"
    bind:this={input}
    bind:value
    rows="1"
    maxlength="400"
    placeholder="Ask LoginScout anything..."
    autocomplete="off"
    autocapitalize="sentences"
    data-private="true"
    aria-describedby="chat-input-help"
    {disabled}
    on:keydown={keydown}
  ></textarea>
  <button type="submit" disabled={disabled || !value.trim()} aria-label="Send message"><IconArrowUp size={17} stroke={2.2} /></button>
  <span id="chat-input-help" class="sr-only">Press Enter to send. Press Shift and Enter for a new line.</span>
</form>

<style>
  .composer {
    display: grid;
    grid-template-columns: minmax(0, 1fr) 36px;
    align-items: end;
    gap: 8px;
    border-top: 1px solid var(--chat-line);
    background: var(--chat-composer);
    padding: 10px 12px 12px;
  }
  textarea {
    min-height: 40px;
    max-height: 92px;
    resize: none;
    overflow-y: auto;
    border: 1px solid var(--chat-line-strong);
    border-radius: 11px;
    background: var(--chat-input);
    padding: 10px 11px;
    color: var(--color-ink);
    font: inherit;
    font-size: 12px;
    line-height: 1.5;
  }
  textarea::placeholder { color: var(--color-mute); opacity: 0.9; }
  textarea:focus { border-color: var(--chat-accent); outline: 2px solid color-mix(in oklab, var(--chat-accent) 25%, transparent); outline-offset: 1px; }
  button {
    display: inline-flex;
    height: 36px;
    width: 36px;
    align-items: center;
    justify-content: center;
    border-radius: 10px;
    background: var(--chat-cta);
    color: var(--chat-cta-text);
    transition: transform 150ms ease, background-color 150ms ease, opacity 150ms ease;
  }
  button:hover:not(:disabled) { background: var(--chat-cta-hover); }
  button:active:not(:disabled) { transform: scale(0.96); }
  button:focus-visible { outline: 2px solid var(--color-focus); outline-offset: 2px; }
  button:disabled { cursor: not-allowed; opacity: 0.38; }
  @media (max-width: 639px) {
    .composer { padding: 10px 16px calc(10px + env(safe-area-inset-bottom)); }
    textarea { min-height: 44px; font-size: 16px; }
    button { height: 42px; width: 42px; }
  }
</style>
