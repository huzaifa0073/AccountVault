<script>
  /** @type {'primary' | 'secondary' | 'ghost' | 'danger'} */
  export let variant = 'primary';
  /** @type {'sm' | 'md' | 'lg'} */
  export let size = 'md';
  export let type = 'button';
  export let disabled = false;
  export let block = false;
  export let href = '';

  const base =
    'inline-flex items-center justify-center gap-2 font-medium tracking-[-0.01em] transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-focus)] disabled:opacity-40 disabled:pointer-events-none select-none';

  const sizes = {
    sm: 'h-9 px-3 text-sm rounded-[var(--radius-sm)]',
    md: 'h-11 px-4 text-sm rounded-[var(--radius-md)]',
    lg: 'h-12 px-5 text-[15px] rounded-[var(--radius-md)]'
  };

  const variants = {
    primary:
      'bg-[var(--color-ink)] text-paper hover:bg-[var(--color-ink-2)] active:opacity-90',
    secondary:
      'bg-[var(--color-paper)] text-ink border border-[var(--color-line)] hover:bg-[var(--color-paper-3)]',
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
</script>

{#if href}
  <a {href} class={className} aria-disabled={disabled}>
    <slot />
  </a>
{:else}
  <button {type} {disabled} class={className} on:click>
    <slot />
  </button>
{/if}
