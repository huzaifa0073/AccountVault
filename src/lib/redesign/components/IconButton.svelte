<script>
  export let label = 'Action';
  export let active = false;
  export let size = 'md';
  export let disabled = false;

  const sizes = {
    sm: 'h-8 w-8',
    md: 'h-10 w-10',
    lg: 'h-11 w-11'
  };

  $: className = [
    'inline-flex items-center justify-center rounded-[var(--radius-md)] border border-transparent text-ink transition-colors duration-150',
    'hover:bg-[var(--color-paper-3)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-focus)]',
    'disabled:pointer-events-none disabled:opacity-40',
    active ? 'bg-[var(--color-paper-3)]' : '',
    sizes[size],
    $$props.class || ''
  ]
    .filter(Boolean)
    .join(' ');
</script>

<button type="button" aria-label={label} {disabled} class={className} on:click>
  <slot />
</button>
