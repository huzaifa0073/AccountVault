<script>
  import { onMount } from 'svelte';
  import Button from '../Button.svelte';
  import CopyButton from '../CopyButton.svelte';
  import Toggle from '../Toggle.svelte';
  import { IconCheck, IconRefresh, IconSparkles } from '../../icons.js';
  import { PLATFORMS, VIBES, explainName, generateUsernames } from '$lib/free-tools/usernames.js';
  import { AI_MODEL_LABEL, PROMPT_MAX, requestAiNames } from '$lib/free-tools/ai-usernames.js';
  import { saveHandoff } from '$lib/redesign/first-account-handoff.js';

  /** Vault platform names for the generator's platform ids. */
  const VAULT_PLATFORM = {
    roblox: 'Roblox',
    fortnite: 'Fortnite',
    xbox: 'Xbox',
    playstation: 'PlayStation',
    discord: 'Discord',
    minecraft: 'Minecraft',
    twitch: 'Twitch'
  };

  /** Carry a chosen name into the first vault card after signup. */
  function saveName(name) {
    saveHandoff({ username: name, platform: VAULT_PLATFORM[platform] || '', source: 'username-generator' });
  }

  /** Platform ids to offer, in order. */
  export let platformIds = ['any', 'roblox', 'fortnite', 'xbox', 'playstation', 'discord', 'minecraft', 'twitch'];
  export let defaultPlatform = platformIds[0];
  export let defaultVibe = 'sweaty';
  /** Tappable prompt ideas for the AI box. */
  export let examples = ['icy sniper', 'cozy frog who loves tea', 'chaotic goblin energy', 'space pirate'];

  let platform = defaultPlatform;
  let vibe = defaultVibe;
  let keyword = '';
  let numbers = false;
  let short = false;
  /** @type {string[]} */
  let names = [];
  let ready = false;
  let checkName = '';
  let aiPrompt = '';
  let aiBusy = false;
  let aiNote = '';
  /** Where the visible names came from. */
  let source = /** @type {'quick' | 'ai'} */ ('quick');

  $: current = PLATFORMS[platform] || PLATFORMS.any;
  // Any setting change shows fresh instant ideas; the AI only runs on request.
  $: if (ready) regenerate(platform, vibe, keyword, numbers, short);
  $: checkResult = checkName.trim() ? explainName(checkName.trim(), platform) : '';

  function regenerate(..._deps) {
    names = generateUsernames({ platform, vibe, keyword, numbers, short, count: 12 });
    source = 'quick';
  }

  async function generateWithAi() {
    const prompt = aiPrompt.trim();
    if (!prompt && !keyword.trim()) {
      aiNote = 'Describe the vibe first, like “icy sniper” or “cozy frog”.';
      return;
    }
    aiBusy = true;
    aiNote = '';
    try {
      const aiNames = await requestAiNames({ prompt, platform, vibe, keyword, numbers, short });
      if (aiNames.length) {
        names = aiNames;
        source = 'ai';
      } else {
        aiNote = 'The AI did not come up with names that fit. Try another description.';
      }
    } catch (error) {
      const status = /** @type {{ status?: number }} */ (error).status;
      aiNote =
        status === 429
          ? 'You are going fast. Try the AI again in a minute.'
          : status === 400
            ? /** @type {Error} */ (error).message
            : 'The AI is busy right now. Try again in a moment.';
    } finally {
      aiBusy = false;
    }
  }

  /** @param {string} example */
  function useExample(example) {
    aiPrompt = example;
    generateWithAi();
  }

  onMount(() => {
    ready = true;
  });
</script>

<div class="min-w-0 rounded-[22px] border border-[var(--color-line)] bg-[var(--color-paper-2)] p-5 md:p-7">
  <form class="rounded-[16px] border border-[var(--color-line)] bg-[var(--color-paper)] p-4" on:submit|preventDefault={generateWithAi}>
    <label for="un-ai" class="flex items-center gap-1.5 text-[13px] font-medium text-ink">
      <IconSparkles size={15} stroke={1.8} /> Describe your vibe for AI ideas
    </label>
    <div class="mt-2 flex flex-col gap-2 sm:flex-row">
      <input
        id="un-ai"
        class="h-11 w-full min-w-0 rounded-[12px] sm:flex-1 border border-[var(--color-line)] bg-[var(--color-paper-2)] px-3 text-[14px] text-ink placeholder:text-mute-2 focus:border-[var(--color-ink)] focus:outline-none"
        type="text"
        maxlength={PROMPT_MAX}
        autocomplete="off"
        placeholder="icy sniper, cold and quiet"
        bind:value={aiPrompt}
      />
      <Button type="submit" disabled={aiBusy}>
        <IconSparkles size={16} stroke={1.8} />
        {aiBusy ? 'Thinking…' : 'Generate with AI'}
      </Button>
    </div>
    <div class="mt-3 flex flex-wrap gap-2" role="group" aria-label="Example descriptions">
      {#each examples as example}
        <button
          type="button"
          class="h-7 rounded-full border border-[var(--color-line)] px-2.5 text-[12px] text-mute transition-colors hover:text-ink disabled:opacity-50"
          disabled={aiBusy}
          on:click={() => useExample(example)}>{example}</button
        >
      {/each}
    </div>
    {#if aiNote}
      <p class="mt-3 text-[13px] text-ink" role="status">{aiNote}</p>
    {/if}
    <p class="mt-3 text-[12px] leading-relaxed text-mute">
      AI ideas come from {AI_MODEL_LABEL}. What you type here is sent to make the names and is not stored. Every name is
      checked against the platform’s rules before you see it.
    </p>
  </form>

  <div class="mt-5 grid gap-4 sm:grid-cols-2">
    {#if platformIds.length > 1}
      <div>
        <label for="un-platform" class="text-[13px] font-medium text-ink">Platform</label>
        <select
          id="un-platform"
          class="mt-2 h-11 w-full rounded-[12px] border border-[var(--color-line)] bg-[var(--color-paper)] px-3 text-[14px] text-ink focus:border-[var(--color-ink)] focus:outline-none"
          bind:value={platform}
        >
          {#each platformIds as id}
            <option value={id}>{PLATFORMS[id].label}</option>
          {/each}
        </select>
      </div>
    {/if}
    <div class={platformIds.length > 1 ? '' : 'sm:col-span-2'}>
      <label for="un-keyword" class="text-[13px] font-medium text-ink">Your name or a word <span class="text-mute">(optional)</span></label>
      <input
        id="un-keyword"
        class="mt-2 h-11 w-full rounded-[12px] border border-[var(--color-line)] bg-[var(--color-paper)] px-3 text-[14px] text-ink placeholder:text-mute-2 focus:border-[var(--color-ink)] focus:outline-none"
        type="text"
        maxlength="12"
        autocomplete="off"
        placeholder="Alex"
        bind:value={keyword}
      />
    </div>
  </div>

  <div class="mt-5">
    <p class="text-[13px] font-medium text-ink">Style</p>
    <div class="mt-2 flex flex-wrap gap-2" role="group" aria-label="Name style">
      {#each Object.entries(VIBES) as [id, item]}
        <button
          type="button"
          class="h-8 rounded-full border px-3 text-[12px] font-medium transition-colors {vibe === id
            ? 'border-[var(--color-ink)] bg-[var(--color-ink)] text-[var(--color-paper)]'
            : 'border-[var(--color-line)] bg-[var(--color-paper)] text-mute hover:text-ink'}"
          aria-pressed={vibe === id}
          on:click={() => (vibe = id)}>{item.label}</button
        >
      {/each}
    </div>
  </div>

  <div class="mt-5 grid gap-3 sm:grid-cols-2">
    <Toggle bind:checked={numbers} label="Add numbers" detail="Helps when the plain name is taken" />
    <Toggle bind:checked={short} label="Short names" detail="4–6 letters, made-up words" />
  </div>

  <div class="mt-6 flex items-center justify-between gap-3">
    <p class="flex items-center gap-1.5 text-[13px] font-medium text-ink">
      {#if source === 'ai'}<IconSparkles size={15} stroke={1.8} /> AI ideas for {current.label}{:else}Quick ideas for {current.label}{/if}
    </p>
    <Button size="sm" variant="secondary" disabled={aiBusy} on:click={() => (source === 'ai' ? generateWithAi() : regenerate())}>
      <IconRefresh size={15} stroke={1.8} /> More names
    </Button>
  </div>
  <ul class="mt-3 grid gap-2 sm:grid-cols-2" aria-live="polite">
    {#if names.length}
      {#each names as name (name)}
        <li class="flex min-w-0 items-center justify-between gap-2 rounded-[12px] border border-[var(--color-line)] bg-[var(--color-paper)] py-1.5 pl-3 pr-1.5">
          <span class="min-w-0 truncate font-mono text-[15px] font-semibold text-ink">{name}</span>
          <span class="flex shrink-0 items-center gap-1">
            <span class="text-[11px] text-mute">{name.length}</span>
            <CopyButton value={name} label="Copy {name}" />
            <a
              href="/signup"
              class="rounded-full px-2.5 py-1 text-[12px] font-semibold text-ink hover:bg-[var(--color-paper-3)] focus-visible:outline-2 focus-visible:outline-[var(--color-focus)]"
              aria-label="Save {name} to a free vault"
              on:click={() => saveName(name)}>Save</a
            >
          </span>
        </li>
      {/each}
    {:else}
      {#each Array(ready ? 1 : 6) as _}
        <li class="h-11 rounded-[12px] border border-dashed border-[var(--color-line)] px-3 py-3 text-[13px] text-mute">
          {ready ? 'No names fit these settings. Try a shorter word.' : 'Loading ideas…'}
        </li>
      {/each}
    {/if}
  </ul>
  {#if names.length}
    <div class="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-[14px] border border-[var(--color-line)] bg-[var(--color-paper-2)] px-4 py-3">
      <p class="text-[13px] text-ink">Found one you like? Claim it, then tap <b>Save</b> to keep the login in a free vault.</p>
      <Button size="sm" href="/signup">Create free vault</Button>
    </div>
  {/if}

  <div class="mt-6 rounded-[16px] border border-[var(--color-line)] bg-[var(--color-paper)] p-4">
    <p class="text-[13px] font-medium text-ink">{current.label} name rules</p>
    <ul class="mt-2 grid gap-1">
      {#each current.rules as rule}
        <li class="flex gap-2 text-[13px] text-ink-2"><IconCheck size={14} stroke={2} class="mt-1 shrink-0 text-ok" />{rule}</li>
      {/each}
    </ul>
    <label for="un-check" class="mt-4 block text-[13px] font-medium text-ink">Check your own idea</label>
    <input
      id="un-check"
      class="mt-2 h-10 w-full rounded-[10px] border border-[var(--color-line)] bg-[var(--color-paper-2)] px-3 font-mono text-[14px] text-ink placeholder:text-mute-2 focus:border-[var(--color-ink)] focus:outline-none"
      type="text"
      autocomplete="off"
      spellcheck="false"
      placeholder="Type a name"
      bind:value={checkName}
    />
    {#if checkName.trim()}
      <p class="mt-2 text-[13px] {checkResult ? 'text-danger' : 'text-ink'}" role="status">
        {checkResult || `Fits the ${current.label} rules. Only ${current.label} can tell you if it is taken.`}
      </p>
    {/if}
  </div>

  <p class="mt-5 text-[12px] leading-relaxed text-mute">
    Quick ideas are made in your browser from word lists and each platform’s rules. We cannot see whether a name is taken.
  </p>
</div>
