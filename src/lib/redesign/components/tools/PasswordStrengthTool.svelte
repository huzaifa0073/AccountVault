<script>
  import Button from '../Button.svelte';
  import { IconAlertTriangle, IconCheck, IconEye, IconEyeOff, IconShieldLock } from '../../icons.js';
  import { estimateStrength } from '$lib/free-tools/password.js';
  import { pwnedCount } from '$lib/free-tools/pwned.js';
  import StrengthMeter from './StrengthMeter.svelte';

  const PATTERN_LABELS = {
    common: 'Common password',
    word: 'Dictionary word',
    wordlike: 'Word-like chunk',
    leet: 'Word with symbol swaps',
    sequence: 'Sequence',
    keyboard: 'Keyboard pattern',
    repeat: 'Repeated characters',
    year: 'Year',
    random: 'Random characters'
  };

  let password = '';
  let visible = false;
  /** @type {'idle' | 'checking' | 'done' | 'error'} */
  let leakState = 'idle';
  let leakCount = 0;
  let checkedFor = '';

  $: result = estimateStrength(password);
  $: headline = result.crackTimes.find((row) => row.id === 'fast-hash');
  $: patterns = groupPatterns(result.segments);
  // A leak result only describes the exact password it was run on.
  $: if (checkedFor && password !== checkedFor) {
    leakState = 'idle';
    checkedFor = '';
  }

  /** @param {{ type: string, token: string }[]} segments */
  function groupPatterns(segments) {
    const out = [];
    let randomRun = '';
    for (const segment of segments) {
      if (segment.type === 'random') {
        randomRun += segment.token;
        continue;
      }
      if (randomRun) out.push({ type: 'random', token: randomRun });
      randomRun = '';
      out.push(segment);
    }
    if (randomRun) out.push({ type: 'random', token: randomRun });
    return out;
  }

  async function checkLeaks() {
    if (!password) return;
    leakState = 'checking';
    const target = password;
    try {
      leakCount = await pwnedCount(target);
      checkedFor = target;
      leakState = 'done';
    } catch {
      leakState = 'error';
    }
  }
</script>

<div class="min-w-0 rounded-[22px] border border-[var(--color-line)] bg-[var(--color-paper-2)] p-5 md:p-7">
  <label for="strength-input" class="text-[13px] font-medium text-ink">Type a password to test</label>
  <div class="mt-2 flex items-center gap-2 rounded-[14px] border border-[var(--color-line)] bg-[var(--color-paper)] px-3 focus-within:border-[var(--color-ink)]">
    <input
      id="strength-input"
      class="h-12 min-w-0 flex-1 bg-transparent font-mono text-[16px] text-ink outline-none placeholder:text-mute-2"
      type={visible ? 'text' : 'password'}
      autocomplete="off"
      autocapitalize="off"
      spellcheck="false"
      placeholder="Try Summer2024!"
      bind:value={password}
    />
    <button
      type="button"
      class="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-mute hover:bg-[var(--color-paper-3)] hover:text-ink"
      aria-label={visible ? 'Hide password' : 'Show password'}
      aria-pressed={visible}
      on:click={() => (visible = !visible)}
    >
      {#if visible}<IconEyeOff size={17} stroke={1.8} />{:else}<IconEye size={17} stroke={1.8} />{/if}
    </button>
  </div>
  <p class="mt-2 flex items-center gap-1.5 text-[12px] text-mute">
    <IconShieldLock size={14} stroke={1.8} /> Scored in your browser. What you type is never sent or saved.
  </p>

  <div class="mt-5">
    {#if password}
      <StrengthMeter score={result.score} label={result.label} detail="{Math.round(result.bits)} bits of guesswork · {result.length} characters" />
    {:else}
      <StrengthMeter empty label="Waiting for a password" />
    {/if}
  </div>

  {#if password}
    <div class="mt-6 rounded-[16px] border border-[var(--color-line)] bg-[var(--color-paper)] p-4">
      <p class="text-[12px] font-medium uppercase tracking-[0.12em] text-mute">Time to crack, worst case</p>
      <p class="mt-1 text-[clamp(1.5rem,4vw,2rem)] font-semibold tracking-[-0.03em] text-ink">{headline?.display}</p>
      <dl class="mt-4 grid gap-3">
        {#each result.crackTimes as row}
          <div class="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-0.5 border-t border-[var(--color-line)] pt-3">
            <dt class="text-[13px] text-ink-2">
              {row.label}
              <span class="block text-[12px] text-mute">{row.detail}</span>
            </dt>
            <dd class="text-[14px] font-semibold text-ink">{row.display}</dd>
          </div>
        {/each}
      </dl>
    </div>

    {#if patterns.length}
      <div class="mt-5">
        <p class="text-[13px] font-medium text-ink">How a guesser sees it</p>
        <ul class="mt-2 flex flex-wrap gap-2">
          {#each patterns as part}
            <li class="rounded-[10px] border border-[var(--color-line)] bg-[var(--color-paper)] px-2.5 py-1.5 text-[12px]">
              <span class="font-mono text-ink">{visible ? part.token : '•'.repeat([...part.token].length)}</span>
              <span class="ml-1.5 text-mute">{PATTERN_LABELS[part.type] || part.type}</span>
            </li>
          {/each}
        </ul>
      </div>
    {/if}

    {#if result.feedback.length}
      <ul class="mt-5 grid gap-2">
        {#each result.feedback as tip}
          <li class="flex gap-2 text-[14px] leading-relaxed text-ink-2">
            {#if result.score >= 3}
              <IconCheck size={16} stroke={2} class="mt-1 shrink-0 text-ok" />
            {:else}
              <IconAlertTriangle size={16} stroke={1.8} class="mt-1 shrink-0 text-mute" />
            {/if}
            <span>{tip}</span>
          </li>
        {/each}
      </ul>
    {/if}

    <div class="mt-6 border-t border-[var(--color-line)] pt-5">
      <p class="text-[13px] font-medium text-ink">Has it leaked?</p>
      <p class="mt-1 text-[13px] leading-relaxed text-mute">
        Checks Have I Been Pwned’s list of breached passwords. Only the first 5 characters of a scrambled hash leave your browser;
        the match happens here.
      </p>
      <div class="mt-3 flex flex-wrap items-center gap-3">
        <Button size="sm" variant="secondary" on:click={checkLeaks} disabled={leakState === 'checking'}>
          {leakState === 'checking' ? 'Checking…' : 'Check for leaks'}
        </Button>
        {#if leakState === 'done'}
          {#if leakCount > 0}
            <p class="text-[14px] font-semibold text-danger" role="status">
              Found in {leakCount.toLocaleString('en-US')} breach{leakCount === 1 ? '' : 'es'}. Change it anywhere you use it.
            </p>
          {:else}
            <p class="text-[14px] font-semibold text-ink" role="status">Not in any known breach list.</p>
          {/if}
        {:else if leakState === 'error'}
          <p class="text-[14px] text-mute" role="status">The breach list did not answer. Try again in a moment.</p>
        {/if}
      </div>
    </div>
  {/if}

  <div class="mt-6 flex flex-wrap gap-3">
    <Button size="sm" href="/password-generator">Generate a strong password</Button>
    <Button size="sm" variant="secondary" href="/signup">Store it in a free vault</Button>
  </div>
</div>
