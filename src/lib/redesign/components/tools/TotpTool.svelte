<script>
  import { onDestroy, onMount } from 'svelte';
  import Button from '../Button.svelte';
  import CopyButton from '../CopyButton.svelte';
  import Segmented from '../Segmented.svelte';
  import { IconClock, IconShieldLock } from '../../icons.js';
  import { generateTotp, isValidBase32Secret, normalizeAlgorithm, parseOtpAuthUri } from '$lib/redesign/totp.js';
  import { saveHandoff } from '$lib/redesign/first-account-handoff.js';

  /** Carry a valid setup key into the first vault card's notes, where it is encrypted with the vault. */
  function saveKeyToVault() {
    if (!valid) return;
    saveHandoff({
      platform: issuer,
      notes: `2FA setup key: ${secret}\n${Number(digits)} digits, every ${Number(period)} seconds, ${algorithm}.`,
      source: '2fa-code-generator'
    });
  }

  let input = '';
  let digits = '6';
  let period = '30';
  let algorithm = 'SHA-1';
  let showOptions = false;
  let now = Date.now();
  let code = '';
  let nextCode = '';
  let issuer = '';
  let timer;

  $: parsed = parseOtpAuthUri(input);
  $: secret = parsed ? parsed.secret : input.replace(/[\s-]/g, '');
  $: applyUri(parsed);
  $: valid = isValidBase32Secret(secret);
  $: error = input.trim() && !valid ? 'That does not look like a setup key. Keys use the letters A–Z and the numbers 2–7.' : '';
  $: settings = { digits: Number(digits), period: Number(period), algorithm };
  $: remaining = settings.period - (Math.floor(now / 1000) % settings.period);
  $: refresh(secret, valid, settings, Math.floor(now / 1000 / settings.period));

  /** An otpauth:// link carries its own digits, period, and algorithm. */
  function applyUri(uri) {
    if (!uri) {
      issuer = '';
      return;
    }
    issuer = uri.issuer && uri.issuer !== 'MFA' ? uri.issuer : '';
    digits = String(uri.digits === 8 ? 8 : 6);
    period = String(uri.period === 60 ? 60 : 30);
    algorithm = normalizeAlgorithm(uri.algorithm);
  }

  let run = 0;
  async function refresh(key, ok, opts, _step) {
    const id = ++run;
    if (!ok) {
      code = '';
      nextCode = '';
      return;
    }
    const at = Date.now();
    const [current, upcoming] = await Promise.all([
      generateTotp({ secret: key, nowMs: at, ...opts }),
      generateTotp({ secret: key, nowMs: at + opts.period * 1000, ...opts })
    ]);
    // A newer key or setting may have landed while this one was hashing.
    if (id !== run) return;
    code = current;
    nextCode = upcoming;
  }

  /** @param {string} value */
  function spaced(value) {
    return value.length === 8 ? `${value.slice(0, 4)} ${value.slice(4)}` : `${value.slice(0, 3)} ${value.slice(3)}`;
  }

  onMount(() => {
    timer = setInterval(() => (now = Date.now()), 1000);
  });
  onDestroy(() => clearInterval(timer));
</script>

<div class="min-w-0 rounded-[22px] border border-[var(--color-line)] bg-[var(--color-paper-2)] p-5 md:p-7">
  <label for="totp-secret" class="text-[13px] font-medium text-ink">Setup key or otpauth:// link</label>
  <input
    id="totp-secret"
    class="mt-2 h-12 w-full rounded-[14px] border border-[var(--color-line)] bg-[var(--color-paper)] px-3.5 font-mono text-[15px] text-ink outline-none placeholder:text-mute-2 focus:border-[var(--color-ink)]"
    type="text"
    autocomplete="off"
    autocapitalize="characters"
    spellcheck="false"
    placeholder="JBSW Y3DP EHPK 3PXP"
    bind:value={input}
    aria-invalid={Boolean(error)}
    aria-describedby="totp-hint"
  />
  <p id="totp-hint" class="mt-2 flex items-start gap-1.5 text-[12px] leading-relaxed text-mute">
    <IconShieldLock size={14} stroke={1.8} class="mt-0.5 shrink-0" /> The code is made in your browser. Your key is never sent or saved,
    and it is gone when you close this tab.
  </p>
  {#if error}
    <p class="mt-2 text-[13px] text-danger" role="alert">{error}</p>
  {/if}

  <div class="mt-5 rounded-[16px] border border-[var(--color-line)] bg-[var(--color-paper)] p-5">
    <p class="text-[12px] font-medium uppercase tracking-[0.12em] text-mute">{issuer ? `${issuer} code` : 'Current code'}</p>
    {#if code}
      <div class="mt-2 flex flex-wrap items-center gap-3">
        <output class="font-mono text-[clamp(2.2rem,8vw,3.2rem)] font-semibold tracking-[0.06em] text-ink" aria-live="polite">{spaced(code)}</output>
        <CopyButton value={code} label="Copy code" />
      </div>
      <div class="mt-3 h-1.5 overflow-hidden rounded-full bg-[var(--color-line)]" aria-hidden="true">
        <div
          class="h-full rounded-full bg-[var(--color-ink)] transition-[width] duration-1000 ease-linear"
          style="width: {(remaining / settings.period) * 100}%"
        ></div>
      </div>
      <p class="mt-2 flex items-center gap-1.5 text-[13px] text-mute">
        <IconClock size={14} stroke={1.8} /> New code in {remaining}s · next: <span class="font-mono text-ink-2">{spaced(nextCode)}</span>
      </p>
    {:else}
      <p class="mt-2 font-mono text-[clamp(2.2rem,8vw,3.2rem)] font-semibold tracking-[0.06em] text-mute-2" aria-hidden="true">
        {digits === '8' ? '•••• ••••' : '••• •••'}
      </p>
      <p class="mt-2 text-[13px] text-mute">Paste a key above to see the code.</p>
    {/if}
  </div>

  <button
    type="button"
    class="mt-4 text-[13px] font-medium text-mute underline decoration-[var(--color-line)] underline-offset-4 hover:text-ink"
    aria-expanded={showOptions}
    on:click={() => (showOptions = !showOptions)}
  >
    {showOptions ? 'Hide' : 'Show'} advanced options (digits, period, algorithm)
  </button>
  {#if showOptions}
    <div class="mt-4 grid gap-4 sm:grid-cols-3">
      <div>
        <p class="text-[12px] font-medium text-ink">Digits</p>
        <div class="mt-1.5"><Segmented size="sm" options={[{ id: '6', label: '6' }, { id: '8', label: '8' }]} bind:value={digits} /></div>
      </div>
      <div>
        <p class="text-[12px] font-medium text-ink">Period</p>
        <div class="mt-1.5"><Segmented size="sm" options={[{ id: '30', label: '30s' }, { id: '60', label: '60s' }]} bind:value={period} /></div>
      </div>
      <div>
        <p class="text-[12px] font-medium text-ink">Algorithm</p>
        <div class="mt-1.5">
          <Segmented
            size="sm"
            options={[
              { id: 'SHA-1', label: 'SHA1' },
              { id: 'SHA-256', label: '256' },
              { id: 'SHA-512', label: '512' }
            ]}
            bind:value={algorithm}
          />
        </div>
      </div>
    </div>
    <p class="mt-3 text-[12px] text-mute">Almost every site uses 6 digits, 30 seconds, and SHA1. Change these only if the site says so.</p>
  {/if}

  <div class="mt-6 flex flex-wrap gap-3 border-t border-[var(--color-line)] pt-5">
    <Button size="sm" href="/signup" on:click={saveKeyToVault}>Keep this key in a free vault</Button>
    <Button size="sm" variant="secondary" href="/authenticator">How the vault authenticator works</Button>
  </div>
</div>
