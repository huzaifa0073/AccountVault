<script>
  import { IconEye, IconEyeOff } from '@tabler/icons-svelte';

  export let id = '';
  export let value = '';
  export let placeholder = '';
  export let required = false;
  export let readonly = false;
  export let autocomplete = 'current-password';
  export let disabled = false;
  export let toggleDisabled = false;

  let visible = false;
</script>

<div class="account-edit-control account-edit-input-wrap">
  <input
    {id}
    type={visible ? 'text' : 'password'}
    {required}
    {readonly}
    {disabled}
    {autocomplete}
    {placeholder}
    {value}
    on:input
    on:keydown
  />
  <button
    class="password-toggle-button"
    type="button"
    disabled={toggleDisabled || (!value && !visible)}
    aria-label={visible ? 'Hide password' : 'Show password'}
    title={visible ? 'Hide password' : 'Show password'}
    on:click={() => (visible = !visible)}
  >
    {#if visible}
      <IconEyeOff size={17} stroke={1.9} aria-hidden="true" />
    {:else}
      <IconEye size={17} stroke={1.9} aria-hidden="true" />
    {/if}
  </button>
</div>
