<script>
  import { fade } from 'svelte/transition';
  import DesktopFrame from './DesktopFrame.svelte';
  import ProductMedia from './ProductMedia.svelte';
  import { showcaseFeatures } from '../landing-content.js';

  export let activeId = 'library';

  const homepageFeatures = showcaseFeatures.filter((feature) => feature.id !== 'burner');

  $: active = homepageFeatures.find((feature) => feature.id === activeId) || homepageFeatures[0];
  $: urlPath = active.path || '/app';

  function select(id) {
    activeId = id;
  }
</script>

<div class="product-showcase">
  <div class="showcase-tabs" role="tablist" aria-label="Explore LoginScout product screens">
    {#each homepageFeatures as feature (feature.id)}
      <button
        id="showcase-tab-{feature.id}"
        type="button"
        role="tab"
        aria-selected={activeId === feature.id}
        aria-controls="showcase-panel-{feature.id}"
        class:showcase-tab-active={activeId === feature.id}
        class="showcase-tab"
        on:click={() => select(feature.id)}
      >
        {feature.label}
      </button>
    {/each}
  </div>

  {#key active.id}
    <div
      id="showcase-panel-{active.id}"
      role="tabpanel"
      aria-labelledby="showcase-tab-{active.id}"
      class="mt-5"
      in:fade={{ duration: 180 }}
    >
      <DesktopFrame title="LoginScout" url="loginscout.com{urlPath}" contentClass="aspect-video" class="showcase-frame">
        <ProductMedia
          poster={active.image}
          motion={active.animation}
          alt="{active.label} screen in LoginScout"
          imageClass="absolute inset-0 h-full w-full bg-[var(--color-paper-2)] object-contain object-top md:object-cover"
          loading="lazy"
        />
      </DesktopFrame>

      <div class="showcase-caption">
        <h3>{active.title}</h3>
        <p>{active.body}</p>
      </div>
    </div>
  {/key}
</div>

<style>
  .showcase-tabs {
    display: flex;
    gap: 22px;
    overflow-x: auto;
    border-bottom: 1px solid var(--color-line);
    scrollbar-width: none;
  }

  .showcase-tab {
    position: relative;
    flex: none;
    min-height: 42px;
    padding: 0 1px;
    color: var(--color-mute);
    font-size: 13px;
    font-weight: 600;
    transition: color 150ms ease;
  }

  .showcase-tab::after {
    position: absolute;
    right: 0;
    bottom: -1px;
    left: 0;
    height: 2px;
    background: var(--color-accent);
    content: '';
    opacity: 0;
    transform: scaleX(0.6);
    transition: opacity 150ms ease, transform 150ms ease;
  }

  .showcase-tab:hover,
  .showcase-tab-active {
    color: var(--color-ink);
  }

  .showcase-tab-active::after {
    opacity: 1;
    transform: scaleX(1);
  }

  .showcase-tab:focus-visible {
    outline: 2px solid var(--color-focus);
    outline-offset: -2px;
  }

  :global(.showcase-frame) {
    box-shadow: var(--lp-frame-shadow, 0 22px 56px color-mix(in oklab, var(--color-ink) 16%, transparent));
  }

  .showcase-caption {
    display: grid;
    grid-template-columns: minmax(0, 0.78fr) minmax(0, 1.22fr);
    gap: 24px;
    align-items: start;
    padding: 22px 2px 0;
  }

  .showcase-caption h3 {
    color: var(--color-ink);
    font-size: 18px;
    font-weight: 650;
    letter-spacing: -0.035em;
    line-height: 1.12;
  }

  .showcase-caption p {
    max-width: 48ch;
    color: var(--color-mute);
    font-size: 14px;
    line-height: 1.6;
  }

  @media (max-width: 639px) {
    .showcase-tabs {
      gap: 18px;
    }

    .showcase-caption {
      grid-template-columns: 1fr;
      gap: 8px;
      padding-top: 18px;
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .showcase-tab,
    .showcase-tab::after {
      transition: none;
    }
  }
</style>
