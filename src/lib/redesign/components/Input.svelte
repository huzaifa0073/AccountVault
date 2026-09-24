<script>
  export let value = '';
  export let type = 'text';
  export let placeholder = '';
  export let name = '';
  export let id = '';
  export let disabled = false;
  export let autocomplete = 'off';
  export let error = false;
  export let mono = false;
  export let readonly = false;
  export let maxlength = undefined;

  $: className = [
    'h-11 w-full rounded-[var(--radius-md)] border bg-[var(--color-paper-2)] px-3.5 text-sm text-ink placeholder:text-mute-2',
    'transition-colors duration-150 focus:outline-none focus:border-[var(--color-ink)]',
    error ? 'border-[var(--color-danger)]' : 'border-[var(--color-line)]',
    mono ? 'font-mono tracking-tight' : '',
    disabled ? 'opacity-50 cursor-not-allowed' : '',
    $$props.class || ''
  ]
    .filter(Boolean)
    .join(' ');
</script>

<input
  {id}
  {name}
  {type}
  {placeholder}
  {disabled}
  {readonly}
  {maxlength}
  {autocomplete}
  class={className}
  bind:value
  on:input
  on:change
  on:focus
  on:blur
  on:keydown
/>
