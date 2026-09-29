<script>
  import { createEventDispatcher, onDestroy } from 'svelte';
  import { IconAlertTriangle, IconCheck } from '../icons.js';

  export let id = 'custom-address';
  export let value = '';
  export let domain = 'loginscout.com';
  export let credentials = { username: '', authHash: '' };
  export let disabled = false;
  export let placeholder = 'pick-a-name';
  /** Blank is fine when the caller falls back to a random name. */
  export let optional = false;
  /** @type {{ state: 'empty' | 'invalid' | 'checking' | 'available' | 'taken' | 'error', message: string }} */
  export let status = { state: 'empty', message: '' };

  const dispatch = createEventDispatcher();
  let timer = null;
  let seq = 0;

  onDestroy(() => {
    if (timer) window.clearTimeout(timer);
  });

  /** Mirrors validateCustomLocalPart on the server for instant feedback; the server still decides. */
  function quickCheck(name) {
    if (!name) return { state: 'empty', message: '' };
    if (name.length < 3 || name.length > 32) return { state: 'invalid', message: 'Use 3-32 characters.' };
    if (!/^[a-z0-9]+(?:[._-][a-z0-9]+)*$/.test(name)) {
      return { state: 'invalid', message: 'Letters and numbers, with single dots, dashes, or underscores between.' };
    }
    return null;
  }

  function onInput() {
    value = String(value || '').toLowerCase().replace(/\s+/g, '').replace(/@.*$/, '');
    if (timer) window.clearTimeout(timer);
    const request = ++seq;
    const early = quickCheck(value);
    if (early) {
      status = early;
      return;
    }
    status = { state: 'checking', message: 'Checking…' };
    timer = window.setTimeout(() => void check(value, request), 350);
  }

  async function check(name, request) {
    try {
      const response = await fetch('/api/mail/temp', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        credentials: 'same-origin',
        body: JSON.stringify({ action: 'check-address', localPart: name, ...credentials })
      });
      const data = await response.json().catch(() => ({}));
      if (request !== seq) return;
      if (data.domain) domain = data.domain;
      if (!response.ok) {
        status = { state: 'error', message: data.error || 'Could not check that name.' };
      } else if (data.available) {
        status = { state: 'available', message: `${data.address} is available` };
      } else {
        status = {
          state: data.code === 'invalid_address' ? 'invalid' : 'taken',
          message: data.error || 'That address is taken.'
        };
      }
    } catch {
      if (request === seq) status = { state: 'error', message: 'Could not check that name.' };
    }
  }
</script>

<div
  class="flex h-11 w-full items-center rounded-[var(--radius-md)] border bg-[var(--color-paper-2)] transition-colors duration-150 focus-within:border-[var(--color-ink)] {status.state ===
    'invalid' || status.state === 'taken'
    ? 'border-[var(--color-danger)]'
    : 'border-[var(--color-line)]'} {disabled ? 'cursor-not-allowed opacity-50' : ''} {$$props.class || ''}"
>
  <input
    {id}
    {placeholder}
    {disabled}
    class="h-full min-w-0 flex-1 bg-transparent pl-3.5 text-sm text-ink placeholder:text-mute-2 focus:outline-none"
    autocomplete="off"
    autocapitalize="off"
    spellcheck="false"
    maxlength="64"
    aria-describedby="{id}-status"
    aria-invalid={status.state === 'invalid' || status.state === 'taken'}
    bind:value
    on:input={onInput}
    on:keydown={(e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        dispatch('submit');
      }
    }}
  />
  <span class="shrink-0 select-none pr-3.5 text-sm text-mute">@{domain}</span>
</div>
<p
  id="{id}-status"
  class="mt-1.5 flex min-h-[18px] items-center gap-1.5 text-[12px] {status.state === 'available'
    ? 'text-ok'
    : status.state === 'invalid' || status.state === 'taken' || status.state === 'error'
      ? 'text-danger'
      : 'text-mute'}"
  aria-live="polite"
>
  {#if status.state === 'available'}
    <IconCheck size={13} stroke={2} />
  {:else if status.state === 'invalid' || status.state === 'taken' || status.state === 'error'}
    <IconAlertTriangle size={13} stroke={1.8} />
  {/if}
  {status.message || (optional ? 'Leave blank for a random address.' : '')}
</p>
