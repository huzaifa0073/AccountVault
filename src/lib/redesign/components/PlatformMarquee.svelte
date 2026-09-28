<script>
  import { onDestroy } from 'svelte';

  export let platforms = [];

  let track;
  let rateFrame = 0;

  // Glide the scroll to a stop under the mouse instead of freezing mid-motion.
  function easePlayback(target) {
    const animation = track?.getAnimations()[0];
    if (!animation) return;
    cancelAnimationFrame(rateFrame);
    const from = animation.playbackRate;
    const start = performance.now();
    const step = (now) => {
      const t = Math.min(1, (now - start) / 600);
      animation.playbackRate = from + (target - from) * (1 - (1 - t) ** 3);
      if (t < 1) rateFrame = requestAnimationFrame(step);
    };
    rateFrame = requestAnimationFrame(step);
  }

  // Touch has no pointerleave after a tap, so only a mouse slows the strip.
  function onPointer(event, target) {
    if (event.pointerType === 'mouse') easePlayback(target);
  }

  onDestroy(() => {
    if (rateFrame) cancelAnimationFrame(rateFrame);
  });
</script>

<div
  class="platform-marquee"
  role="group"
  aria-label="Platforms supported by LoginScout"
  style="--marquee-duration: {platforms.length * 4}s"
  on:pointerenter={(event) => onPointer(event, 0)}
  on:pointerleave={(event) => onPointer(event, 1)}
>
  <div class="platform-track" bind:this={track}>
    {#each [false, true] as duplicate}
      <div class="platform-group" aria-hidden={duplicate ? 'true' : undefined}>
        {#each platforms as platform (platform.name)}
          <div class="platform-tile">
            <img
              src={platform.logo}
              alt={duplicate ? '' : platform.name}
              width={platform.width}
              height={platform.height}
              style="--ar: {platform.width / platform.height}"
              loading="lazy"
              decoding="async"
            />
          </div>
        {/each}
      </div>
    {/each}
  </div>
</div>

<style>
  .platform-marquee {
    width: 100%;
    /* Room above and below so hover lift and shadows aren't clipped. */
    margin-block: -28px;
    padding-block: 28px;
    overflow: hidden;
    mask-image: linear-gradient(to right, transparent, #000 7%, #000 93%, transparent);
  }

  .platform-track {
    display: flex;
    width: max-content;
    animation: platform-scroll var(--marquee-duration, 64s) linear infinite;
  }

  .platform-group {
    display: flex;
    flex: none;
    gap: 20px;
    padding-right: 20px;
  }

  .platform-tile {
    /* Every logo gets roughly the same ink area, so a wide wordmark and a
       square icon read as the same size. --ar is the logo's width / height. */
    --logo-area: 1900;
    --logo-max-w: 100px;
    --logo-max-h: 42px;

    display: grid;
    width: 132px;
    height: 72px;
    place-items: center;
    border: 1px solid var(--color-line);
    border-radius: 16px;
    background: var(--color-logo-tile);
    box-shadow: var(--lp-shadow-sm, 0 8px 24px color-mix(in oklab, var(--color-ink) 7%, transparent));
    transition:
      transform 220ms ease,
      border-color 220ms ease,
      box-shadow 220ms ease;
  }

  .platform-tile img {
    width: auto;
    height: 32px;
    height: min(var(--logo-max-h), calc(sqrt(var(--logo-area) / var(--ar)) * 1px));
    max-width: var(--logo-max-w);
    object-fit: contain;
    filter: saturate(0.82);
    transition: filter 220ms ease, transform 220ms ease;
  }

  .platform-tile:hover {
    transform: translateY(-3px);
    border-color: color-mix(in oklab, var(--color-accent) 55%, var(--color-line));
    box-shadow:
      0 0 0 3px color-mix(in oklab, var(--color-accent) 18%, transparent),
      0 10px 22px color-mix(in oklab, var(--color-ink) 14%, transparent);
  }

  .platform-tile:hover img {
    filter: saturate(1);
    transform: scale(1.06);
  }

  :global(:root[data-theme='light'] .rd-root:not(.dark)) .platform-tile {
    border-color: #d0dad3;
    background: #fafcfb;
  }

  @keyframes platform-scroll {
    to {
      transform: translateX(-50%);
    }
  }

  @media (max-width: 639px) {
    .platform-marquee {
      mask-image: linear-gradient(to right, transparent, #000 4%, #000 96%, transparent);
    }

    .platform-group {
      gap: 12px;
      padding-right: 12px;
    }

    .platform-tile {
      --logo-area: 1150;
      --logo-max-w: 76px;
      --logo-max-h: 32px;

      width: 100px;
      height: 58px;
      border-radius: 14px;
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .platform-marquee {
      overflow-x: auto;
      mask-image: none;
      scrollbar-width: none;
    }

    .platform-track {
      animation: none;
    }

    .platform-group[aria-hidden='true'] {
      display: none;
    }
  }
</style>
