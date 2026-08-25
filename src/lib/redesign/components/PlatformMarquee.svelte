<script>
  export let platforms = [];
</script>

<div class="platform-marquee" aria-label="Platforms supported by LoginScout">
  <div class="platform-track">
    <div class="platform-group">
      {#each platforms as platform (platform.name)}
        <div class="platform-tile">
          <img
            src={platform.logo}
            alt={platform.name}
            width="48"
            height="48"
            loading="lazy"
            decoding="async"
          />
        </div>
      {/each}
    </div>

    <div class="platform-group" aria-hidden="true">
      {#each platforms as platform (platform.name)}
        <div class="platform-tile">
          <img
            src={platform.logo}
            alt=""
            width="48"
            height="48"
            loading="lazy"
            decoding="async"
          />
        </div>
      {/each}
    </div>
  </div>
</div>

<style>
  .platform-marquee {
    width: 100%;
    overflow: hidden;
    mask-image: linear-gradient(to right, transparent, #000 7%, #000 93%, transparent);
  }

  .platform-track {
    display: flex;
    width: max-content;
    animation: platform-scroll 42s linear infinite;
  }

  .platform-marquee:hover .platform-track,
  .platform-marquee:focus-within .platform-track {
    animation-play-state: paused;
  }

  .platform-group {
    display: flex;
    flex: none;
    gap: 18px;
    padding-right: 18px;
  }

  .platform-tile {
    display: grid;
    width: 68px;
    height: 68px;
    place-items: center;
    border: 1px solid var(--color-line);
    border-radius: 14px;
    background: var(--color-logo-tile);
    box-shadow: var(--lp-shadow-sm, 0 8px 24px color-mix(in oklab, var(--color-ink) 7%, transparent));
  }

  .platform-tile img {
    width: 42px;
    height: 42px;
    object-fit: contain;
    filter: saturate(0.82);
    transition: filter 180ms ease, transform 180ms ease;
  }

  .platform-tile:hover img {
    filter: saturate(1);
    transform: scale(1.05);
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
      width: 58px;
      height: 58px;
      border-radius: 12px;
    }

    .platform-tile img {
      width: 36px;
      height: 36px;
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
