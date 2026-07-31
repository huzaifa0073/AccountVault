<script>
  export let value = '';
  export let placeholder = '';
  export let name = '';
  export let id = '';
  export let rows = 4;
  export let disabled = false;

  $: className = [
    'w-full rounded-[var(--radius-md)] border border-[var(--color-line)] bg-[var(--color-paper-2)] px-3.5 py-3 text-sm text-ink placeholder:text-mute-2',
    'transition-colors duration-150 focus:outline-none focus:border-[var(--color-ink)] resize-y min-h-[96px]',
    disabled ? 'opacity-50 cursor-not-allowed' : '',
    $$props.class || ''
  ]
    .filter(Boolean)
    .join(' ');
</script>

<textarea {id} {name} {placeholder} {rows} {disabled} class={className} bind:value on:input on:change></textarea>
