<script>
  import { createEventDispatcher } from 'svelte';
  import { handleButtonClick } from './button-events.js';

  /** @type {'primary' | 'secondary' | 'ghost' | 'danger'} */
  export let variant = 'primary';
  /** @type {'sm' | 'md' | 'lg'} */
  export let size = 'md';
  export let type = 'button';
  export let disabled = false;
  export let block = false;
  export let href = '';
  /** Svelte 5 callback-prop click handler (in addition to forwarded on:click). */
  export let onclick = undefined;

  const dispatch = createEventDispatcher();

  const base =
    'relative z-0 inline-flex items-center justify-center gap-2 font-medium tracking-[-0.01em] transition-[filter,opacity,background-color,transform] duration-150 active:scale-[0.985] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-focus)] disabled:opacity-40 disabled:pointer-events-none select-none';

  const sizes = {
    sm: 'h-9 px-3.5 text-sm rounded-full',
    md: 'h-11 px-5 text-sm rounded-full',
    lg: 'h-12 px-6 text-[15px] rounded-full'
  };

  const variants = {
    primary: 'rd-btn-primary active:opacity-90',
    secondary:
      'rd-btn-secondary bg-[var(--color-paper)] text-ink border border-[var(--color-line)] hover:bg-[var(--color-paper-3)]',
    ghost: 'bg-transparent text-ink hover:bg-[var(--color-paper-3)]',
    danger: 'bg-[var(--color-danger)] text-white hover:opacity-90'
  };

  $: className = [
    base,
    sizes[size],
    variants[variant],
    block ? 'w-full' : '',
    $$props.class || ''
  ]
    .filter(Boolean)
    .join(' ');

  function handleClick(event) {
    handleButtonClick(event, onclick, dispatch);
  }
</script>

{#if href}
  <a {href} class={className} aria-disabled={disabled} on:click={handleClick}>
    <slot />
  </a>
{:else}
  <button {type} {disabled} class={className} on:click={handleClick}>
    <slot />
  </button>
{/if}
