<script>
  import { onMount } from 'svelte';
  import Button from '../Button.svelte';
  import Checkbox from '../Checkbox.svelte';
  import CopyButton from '../CopyButton.svelte';
  import Segmented from '../Segmented.svelte';
  import { IconRefresh } from '../../icons.js';
  import {
    PASSPHRASE_MAX_WORDS,
    PASSPHRASE_MIN_WORDS,
    PASSWORD_MAX_LENGTH,
    PASSWORD_MIN_LENGTH,
    STRENGTH_LABELS,
    formatDuration,
    generatePassphrase,
    generatePassword,
    passphraseEntropy,
    passwordEntropy,
    scoreFromBits,
    secondsToCrack
  } from '$lib/free-tools/password.js';
  import StrengthMeter from './StrengthMeter.svelte';
  import { saveHandoff } from '$lib/redesign/first-account-handoff.js';

  /** Carry this password into the first vault card after signup. */
  function saveToVault() {
    saveHandoff({ password: value, source: 'password-generator' });
  }

  const LENGTH_CHIPS = [8, 12, 15, 16, 20, 32];
  const SEPARATORS = [
    { id: '-', label: 'Dash' },
    { id: '.', label: 'Period' },
    { id: '_', label: 'Underscore' },
    { id: ' ', label: 'Space' }
  ];

  let mode = 'password';
  let length = 16;
  let lower = true;
  let upper = true;
  let digits = true;
  let symbols = true;
  let avoidAmbiguous = false;
  let words = 5;
  let separator = '-';
  let capitalize = true;
  let number = true;
  let value = '';
  let ready = false;

  let lastSets = { lower, upper, digits, symbols };
  // Unticking the last character set puts it straight back. Inline (not in a
  // helper) so Svelte orders it before `options` and the regenerate below.
  $: if (!lower && !upper && !digits && !symbols) {
    ({ lower, upper, digits, symbols } = lastSets);
  } else {
    lastSets = { lower, upper, digits, symbols };
  }

  $: options = mode === 'password' ? { length, lower, upper, digits, symbols, avoidAmbiguous } : { words, separator, capitalize, number };
  $: bits = mode === 'password' ? passwordEntropy(options) : passphraseEntropy(options);
  $: score = scoreFromBits(bits);
  $: crackTime = formatDuration(secondsToCrack(bits, 1e12));
  // Regenerate whenever an option changes (after mount, so SSR ships an empty box, not a shared password).
  $: if (ready) regenerate(options);

  function regenerate(_opts = options) {
    try {
      value = mode === 'password' ? generatePassword(options) : generatePassphrase(options);
    } catch {
      value = '';
    }
  }

  onMount(() => {
    ready = true;
  });
</script>

<div class="min-w-0 rounded-[22px] border border-[var(--color-line)] bg-[var(--color-paper-2)] p-5 md:p-7">
  <Segmented
    size="sm"
    options={[
      { id: 'password', label: 'Password' },
      { id: 'passphrase', label: 'Passphrase' }
    ]}
    bind:value={mode}
  />

  <div class="mt-5 flex min-w-0 items-center gap-2 rounded-[14px] border border-[var(--color-line)] bg-[var(--color-paper)] p-3 md:p-4">
    <output
      class="min-h-[1.6em] min-w-0 flex-1 select-all break-all font-mono text-[17px] font-semibold tracking-tight text-ink md:text-[20px]"
      aria-live="polite"
      aria-label="Generated {mode}">{value || ' '}</output
    >
    <CopyButton value={value} label="Copy {mode}" />
    <button
      type="button"
      class="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-mute transition-colors hover:bg-[var(--color-paper-3)] hover:text-ink"
      aria-label="Generate a new {mode}"
      on:click={() => regenerate()}
    >
      <IconRefresh size={17} stroke={1.8} />
    </button>
  </div>

  <div class="mt-4">
    <StrengthMeter {score} label={STRENGTH_LABELS[score]} detail="{Math.round(bits)} bits · {crackTime} to crack on a trillion-guess-a-second rig" />
  </div>

  {#if mode === 'password'}
    <div class="mt-6 grid gap-5">
      <div>
        <div class="flex items-center justify-between gap-3">
          <label for="pw-length" class="text-[13px] font-medium text-ink">Length</label>
          <span class="font-mono text-[13px] text-ink">{length} characters</span>
        </div>
        <input
          id="pw-length"
          class="mt-2 w-full accent-[var(--color-ink)]"
          type="range"
          min={PASSWORD_MIN_LENGTH}
          max={PASSWORD_MAX_LENGTH}
          bind:value={length}
        />
        <div class="mt-2 flex flex-wrap gap-2" role="group" aria-label="Common lengths">
          {#each LENGTH_CHIPS as chip}
            <button
              type="button"
              class="h-8 rounded-full border px-3 text-[12px] font-medium transition-colors {length === chip
                ? 'border-[var(--color-ink)] bg-[var(--color-ink)] text-[var(--color-paper)]'
                : 'border-[var(--color-line)] bg-[var(--color-paper)] text-mute hover:text-ink'}"
              aria-pressed={length === chip}
              on:click={() => (length = chip)}>{chip}</button
            >
          {/each}
        </div>
        {#if length < 12}
          <p class="mt-2 text-[12px] text-mute">Under 12 characters is only worth it when a site caps the length.</p>
        {/if}
      </div>
      <div class="grid gap-3 sm:grid-cols-2">
        <Checkbox bind:checked={upper} label="Uppercase (A–Z)" />
        <Checkbox bind:checked={lower} label="Lowercase (a–z)" />
        <Checkbox bind:checked={digits} label="Numbers (0–9)" />
        <Checkbox bind:checked={symbols} label="Symbols (!@#$%^&*-_=+?.)" />
        <Checkbox bind:checked={avoidAmbiguous} label="Avoid look-alikes (I, l, 1, O, 0, o)" />
      </div>
    </div>
  {:else}
    <div class="mt-6 grid gap-5">
      <div>
        <div class="flex items-center justify-between gap-3">
          <label for="pp-words" class="text-[13px] font-medium text-ink">Words</label>
          <span class="font-mono text-[13px] text-ink">{words} words</span>
        </div>
        <input
          id="pp-words"
          class="mt-2 w-full accent-[var(--color-ink)]"
          type="range"
          min={PASSPHRASE_MIN_WORDS}
          max={PASSPHRASE_MAX_WORDS}
          bind:value={words}
        />
      </div>
      <div>
        <p class="text-[13px] font-medium text-ink">Separator</p>
        <div class="mt-2"><Segmented size="sm" options={SEPARATORS} bind:value={separator} /></div>
      </div>
      <div class="grid gap-3 sm:grid-cols-2">
        <Checkbox bind:checked={capitalize} label="Capitalize each word" />
        <Checkbox bind:checked={number} label="Add a number" />
      </div>
    </div>
  {/if}

  <p class="mt-6 text-[13px] leading-relaxed text-mute">
    Made in your browser with a cryptographically secure random generator. Nothing is sent to LoginScout or saved.
  </p>
  <div class="mt-4 flex flex-wrap gap-3">
    <Button size="sm" href="/signup" on:click={saveToVault}>Save it in a free vault</Button>
    <Button size="sm" variant="secondary" href="/password-strength-checker">Check a password you already use</Button>
  </div>
</div>
