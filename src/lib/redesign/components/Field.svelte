<script context="module">
  let fieldCount = 0;
</script>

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

  // Without an id the <label for> points nowhere and screen readers announce
  // an unnamed text box, so every field gets one.
  const autoId = `rd-field-${++fieldCount}`;
  $: inputId = id || autoId;
</script>

<div class="w-full {$$props.class || ''}">
  {#if label}
    <Label forId={inputId} {hint}>{label}</Label>
  {/if}
  <Input
    id={inputId}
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
