<script>
  import { onDestroy, onMount } from 'svelte';

  const asset = 'v=20260925';

  let stage;
  let img;
  let active = false;
  let loaded = false;
  let frame = 0;

  // The key sparkles wait for the raccoon, or a slow connection shows them over nothing.
  onMount(() => {
    if (img?.complete && img.naturalWidth) loaded = true;
  });

  const prefersMotion = () =>
    typeof matchMedia === 'function' && !matchMedia('(prefers-reduced-motion: reduce)').matches;

  function setTilt(x, y) {
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(() => {
      stage?.style.setProperty('--tilt-x', x.toFixed(3));
      stage?.style.setProperty('--tilt-y', y.toFixed(3));
    });
  }

  // The raccoon leans toward the cursor; -0.5..0.5 across the stage in each axis.
  function onMove(event) {
    if (event.pointerType !== 'mouse' || !prefersMotion()) return;
    const box = stage.getBoundingClientRect();
    setTilt((event.clientX - box.left) / box.width - 0.5, (event.clientY - box.top) / box.height - 0.5);
  }

  function onEnter(event) {
    if (event.pointerType === 'mouse') active = true;
  }

  function onLeave(event) {
    if (event.pointerType !== 'mouse') return;
    active = false;
    setTilt(0, 0);
  }

  // Touch has no hover, so a tap plays the same greeting for a moment.
  let tapTimer;
  function onTap(event) {
    if (event.pointerType === 'mouse') return;
    active = true;
    clearTimeout(tapTimer);
    tapTimer = setTimeout(() => (active = false), 1600);
  }

  onDestroy(() => {
    if (frame) cancelAnimationFrame(frame);
    clearTimeout(tapTimer);
  });
</script>

<div
  class="mascot-stage"
  class:is-active={active}
  class:is-loaded={loaded}
  role="presentation"
  bind:this={stage}
  on:pointerenter={onEnter}
  on:pointermove={onMove}
  on:pointerleave={onLeave}
  on:pointerdown={onTap}
>
  <div class="mascot-float">
    <div class="mascot-figure">
      <picture>
        <source
          type="image/webp"
          srcset="/raccoon-scout-560.webp?{asset} 560w, /raccoon-scout.webp?{asset} 900w"
          sizes="(max-width: 768px) 90vw, 560px"
        />
        <img
          class="hero-raccoon"
          src="/raccoon-scout-560.png?{asset}"
          srcset="/raccoon-scout-560.png?{asset} 560w, /raccoon-scout.png?{asset} 900w"
          sizes="(max-width: 768px) 90vw, 560px"
          alt="LoginScout raccoon mascot holding a key, standing beside the gaming login vault headline"
          width="560"
          height="560"
          fetchpriority="high"
          loading="eager"
          decoding="async"
          draggable="false"
          bind:this={img}
          on:load={() => (loaded = true)}
        />
      </picture>
      <!-- Positioned in % of the image, on the ring of the key. -->
      <svg class="key-glint key-glint-main" viewBox="0 0 24 24" aria-hidden="true">
        <path d="M12 0c.7 6.4 5.6 11.3 12 12-6.4.7-11.3 5.6-12 12-.7-6.4-5.6-11.3-12-12C6.4 11.3 11.3 6.4 12 0Z" />
      </svg>
      <svg class="key-glint key-glint-small" viewBox="0 0 24 24" aria-hidden="true">
        <path d="M12 0c.7 6.4 5.6 11.3 12 12-6.4.7-11.3 5.6-12 12-.7-6.4-5.6-11.3-12-12C6.4 11.3 11.3 6.4 12 0Z" />
      </svg>
    </div>
  </div>
</div>

<style>
  .mascot-stage {
    --tilt-x: 0;
    --tilt-y: 0;
    --mascot-width: min(100%, 560px, 68dvh);

    position: relative;
    display: grid;
    min-height: 360px;
    place-items: end center;
    isolation: isolate;
    touch-action: manipulation;
    user-select: none;
    -webkit-tap-highlight-color: transparent;
  }

  /* Soft accent light behind the raccoon; drifts against the tilt for depth. */
  .mascot-stage::before {
    position: absolute;
    right: 10%;
    bottom: 6%;
    z-index: -1;
    width: 72%;
    height: 58%;
    border-radius: 999px;
    background: radial-gradient(ellipse, color-mix(in oklab, var(--color-accent) 16%, transparent), transparent 68%);
    content: '';
    opacity: 0.85;
    transform: translate3d(calc(var(--tilt-x) * -28px), calc(var(--tilt-y) * -14px), 0) scale(1);
    transition:
      opacity 500ms ease,
      transform 700ms cubic-bezier(0.2, 0.8, 0.2, 1);
  }

  .mascot-stage.is-active::before {
    opacity: 1;
    transform: translate3d(calc(var(--tilt-x) * -28px), calc(var(--tilt-y) * -14px), 0) scale(1.08);
  }

  .mascot-float {
    width: var(--mascot-width);
  }

  .mascot-figure {
    position: relative;
    transform-origin: 50% 100%;
    transform: perspective(1100px) rotateY(calc(var(--tilt-x) * 9deg)) rotateX(calc(var(--tilt-y) * -5deg)) scale(1);
    transition: transform 600ms cubic-bezier(0.2, 0.8, 0.2, 1);
  }

  .hero-raccoon {
    display: block;
    width: 100%;
    height: auto;
    -webkit-user-drag: none;
    filter: drop-shadow(0 18px 28px color-mix(in oklab, var(--color-ink) 20%, transparent));
  }

  :global(:root[data-theme='light'] .rd-root:not(.dark)) .hero-raccoon {
    filter: drop-shadow(0 18px 26px rgba(31, 51, 38, 0.16));
  }

  .key-glint {
    position: absolute;
    fill: #fffbe8;
    filter: drop-shadow(0 0 6px rgba(255, 214, 102, 0.95)) drop-shadow(0 0 14px rgba(255, 196, 64, 0.55));
    opacity: 0;
    pointer-events: none;
    transform: translate(-50%, -50%) scale(0);
  }

  .key-glint-main {
    left: 17.6%;
    top: 40.5%;
    width: 7%;
  }

  .key-glint-small {
    left: 11.4%;
    top: 29%;
    width: 3.6%;
  }

  @media (prefers-reduced-motion: no-preference) {
    .is-active .mascot-figure {
      transform: perspective(1100px) rotateY(calc(var(--tilt-x) * 9deg)) rotateX(calc(var(--tilt-y) * -5deg)) scale(1.025);
      transition-duration: 260ms;
    }

    .hero-raccoon {
      animation: mascot-settle 800ms cubic-bezier(0.16, 1, 0.3, 1) both;
    }

    .mascot-float {
      animation: mascot-float 6.5s ease-in-out 900ms infinite;
    }

    .is-loaded .key-glint-main {
      animation: key-glint 7s ease-out 2.2s infinite;
    }

    .is-loaded .key-glint-small {
      animation: key-glint 7s ease-out 2.45s infinite;
    }

    .is-loaded.is-active .key-glint-main {
      animation: key-glint 1.8s ease-out 120ms infinite;
    }

    .is-loaded.is-active .key-glint-small {
      animation: key-glint 1.8s ease-out 380ms infinite;
    }
  }

  @keyframes mascot-settle {
    from { opacity: 0; transform: translateY(14px) scale(0.985); }
    to { opacity: 1; transform: translateY(0) scale(1); }
  }

  /* The image bleeds below the hero's edge, so a small lift never shows the crop. */
  @keyframes mascot-float {
    0%, 100% { transform: translateY(0); }
    50% { transform: translateY(-7px); }
  }

  @keyframes key-glint {
    0% { opacity: 0; transform: translate(-50%, -50%) scale(0) rotate(0deg); }
    6% { opacity: 1; transform: translate(-50%, -50%) scale(1) rotate(45deg); }
    14% { opacity: 0; transform: translate(-50%, -50%) scale(0.2) rotate(90deg); }
    100% { opacity: 0; transform: translate(-50%, -50%) scale(0) rotate(90deg); }
  }

  @media (max-width: 767px) {
    .mascot-stage {
      --mascot-width: min(100%, 380px);

      min-height: 270px;
    }
  }
</style>
