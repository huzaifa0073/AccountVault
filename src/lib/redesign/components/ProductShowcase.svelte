<script>
  import { onDestroy } from 'svelte';
  import { fade } from 'svelte/transition';
  import DesktopFrame from './DesktopFrame.svelte';
  import { showcaseFeatures } from '../landing-content.js';

  export let activeId = 'library';

  /** @type {ReturnType<typeof setTimeout> | undefined} */
  let advanceTimer;
  /** @type {HTMLVideoElement | undefined} */
  let videoEl;
  let reducedMotion = false;

  $: active = showcaseFeatures.find((f) => f.id === activeId) || showcaseFeatures[0];
  $: urlPath = active.path || '/app';

  function clearAdvance() {
    if (advanceTimer) {
      clearTimeout(advanceTimer);
      advanceTimer = undefined;
    }
  }

  function goNext() {
    const idx = showcaseFeatures.findIndex((f) => f.id === activeId);
    activeId = showcaseFeatures[(idx + 1) % showcaseFeatures.length].id;
  }

  function scheduleFallbackAdvance() {
    clearAdvance();
    // Videos drive the cadence via `ended`; this is a backup if autoplay fails.
    advanceTimer = setTimeout(goNext, 16000);
  }

  function select(id) {
    activeId = id;
  }

  function onVideoReady(node) {
    videoEl = node;
    if (typeof window !== 'undefined') {
      reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    }
    if (reducedMotion) {
      node.pause();
      scheduleFallbackAdvance();
      return;
    }
    node.currentTime = 0;
    const play = node.play();
    if (play?.catch) play.catch(() => scheduleFallbackAdvance());
    else scheduleFallbackAdvance();
  }

  function onEnded() {
    clearAdvance();
    goNext();
  }

  onDestroy(clearAdvance);
</script>

<div class="grid gap-6">
  <div class="flex flex-wrap gap-2">
    {#each showcaseFeatures as feature (feature.id)}
      <button
        type="button"
        class="rounded-full px-3.5 py-1.5 text-[13px] transition-colors duration-150 {activeId ===
        feature.id
          ? 'bg-[var(--color-ink)] text-paper'
          : 'bg-[var(--color-paper)] text-ink-2 ring-1 ring-[var(--color-line)] hover:bg-[var(--color-paper-3)]'}"
        on:click={() => select(feature.id)}
      >
        {feature.label}
      </button>
    {/each}
  </div>

  <div class="grid gap-6 lg:grid-cols-[minmax(0,1fr)_280px] lg:items-end">
    <DesktopFrame title="Account Vault" url="vault.privatesolution.org{urlPath}">
      {#key activeId}
        <div class="relative h-full min-h-[280px] md:min-h-[420px]" in:fade={{ duration: 220 }}>
          {#if active.video}
            <video
              use:onVideoReady
              class="absolute inset-0 h-full w-full bg-[var(--color-paper-2)] object-contain object-top"
              src={active.video}
              muted
              playsinline
              preload="metadata"
              aria-label="{active.label} product demo"
              on:ended={onEnded}
            ></video>
          {:else}
            <div class="flex h-full min-h-[280px] items-center justify-center p-8 text-[13px] text-mute md:min-h-[420px]">
              Demo coming soon
            </div>
          {/if}
        </div>
      {/key}
    </DesktopFrame>

    <div class="lp-enter">
      <p class="text-[12px] font-medium uppercase tracking-[0.12em] text-mute">{active.label}</p>
      <h3 class="mt-2 text-[22px] font-semibold tracking-[-0.04em] text-ink">{active.title}</h3>
      <p class="mt-2 text-[14px] leading-relaxed text-mute">{active.body}</p>
    </div>
  </div>
</div>
