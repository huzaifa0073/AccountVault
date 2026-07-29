<script>
  import { IconEye, IconEyeOff, IconRefresh } from '@tabler/icons-svelte';
  import { generateStrongPassword } from '../../app/credentials.js';

  export let id = '';
  export let value = '';
  export let placeholder = '';
  export let required = false;
  export let readonly = false;
  export let autocomplete = 'current-password';
  export let disabled = false;
  export let toggleDisabled = false;
  export let enableGenerate = false;
  export let onGenerate = null;

  let visible = false;

  function handleGenerate(event) {
    event.preventDefault();
    event.stopPropagation();
    if (disabled || readonly) return;
    const password = generateStrongPassword();
    visible = true;
    onGenerate?.(password);
  }
</script>

<div class="account-edit-input-wrap" class:has-generate={enableGenerate}>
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
  {#if enableGenerate}
    <button
      class="password-generate-button"
      type="button"
      disabled={disabled || readonly}
      aria-label="Generate strong password"
      title="Generate strong password"
      on:click={handleGenerate}
    >
      <IconRefresh size={16} stroke={1.9} aria-hidden="true" />
    </button>
  {/if}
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
