<script>
  import Label from './Label.svelte';
  import Input from './Input.svelte';

  export let label = '';
  export let hint = '';
  export let error = '';
  export let id = '';
  export let value = '';
  export let type = 'text';
  export let placeholder = '';
  export let mono = false;
  export let disabled = false;
</script>

<div class="w-full {$$props.class || ''}">
  {#if label}
    <Label forId={id} {hint}>{label}</Label>
  {/if}
  <Input
    {id}
    bind:value
    {type}
    {placeholder}
    {mono}
    {disabled}
    error={Boolean(error)}
    on:input
    on:change
    on:keydown
  />
  {#if error}
    <p class="mt-1.5 text-[12px] text-danger">{error}</p>
  {/if}
</div>
