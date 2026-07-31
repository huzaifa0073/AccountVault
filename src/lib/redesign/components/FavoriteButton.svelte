<script>
  import { createEventDispatcher } from 'svelte';
  import { IconStar } from '../icons.js';

  export let active = false;
  export let size = 'sm';

  const box = { sm: 'h-8 w-8', md: 'h-10 w-10', lg: 'h-11 w-11' };
  const iconPx = { sm: 16, md: 18, lg: 20 };

  let popping = false;
  const dispatch = createEventDispatcher();

  function handleClick(event) {
    event?.preventDefault?.();
    event?.stopPropagation?.();
    popping = true;
    window.setTimeout(() => (popping = false), 420);
    dispatch('click');
  }

  function stop(event) {
    event?.stopPropagation?.();
  }
</script>

<button
  type="button"
  aria-label={active ? 'Remove from favorites' : 'Add to favorites'}
  aria-pressed={active}
  class="rd-fav inline-flex items-center justify-center rounded-[var(--radius-md)] border border-transparent transition-colors duration-150 hover:bg-[var(--color-paper-3)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-focus)] {box[
    size
  ]} {$$props.class || ''}"
  class:rd-fav-active={active}
  class:rd-fav-pop={popping}
  on:click={handleClick}
  on:mousedown={stop}
  on:pointerdown={stop}
  on:mouseup={stop}
>
  <span class="rd-fav-star inline-flex" class:rd-fav-star-on={active}>
    <IconStar
      size={iconPx[size] || 16}
      stroke={active ? 1.4 : 1.7}
      fill={active ? 'currentColor' : 'none'}
    />
  </span>
</button>

<style>
  .rd-fav-star {
    color: var(--color-mute);
    transition: color 160ms ease, transform 160ms ease;
  }

  .rd-fav-star-on {
    color: #f5c518;
    filter: drop-shadow(0 0 6px rgba(245, 197, 24, 0.45));
  }

  .rd-fav-active:hover .rd-fav-star-on {
    color: #ffd84d;
  }

  .rd-fav-pop .rd-fav-star {
    animation: rd-fav-burst 420ms cubic-bezier(0.16, 1, 0.3, 1) both;
  }

  @keyframes rd-fav-burst {
    0% {
      transform: scale(0.72) rotate(-12deg);
    }
    45% {
      transform: scale(1.28) rotate(8deg);
    }
    70% {
      transform: scale(0.94) rotate(-3deg);
    }
    100% {
      transform: scale(1) rotate(0deg);
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .rd-fav-pop .rd-fav-star {
      animation: none;
    }
  }
</style>
