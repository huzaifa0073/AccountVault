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

<style>
  :global {
    .password-toggle-button,
    .password-generate-button {
      position: absolute;
      top: 50%;
      display: grid;
      width: 30px;
      height: 30px;
      place-items: center;
      border: 0;
      border-radius: 8px;
      padding: 0;
      background: transparent;
      color: var(--muted);
      cursor: pointer;
      transform: translateY(-50%);
      transition:
        background-color 150ms ease,
        color 150ms ease,
        transform 150ms ease;
    }

    .password-toggle-button {
      right: 6px;
    }

    .password-generate-button {
      right: 34px;
    }

    .password-toggle-button:hover:not(:disabled),
    .password-generate-button:hover:not(:disabled) {
      background: color-mix(in srgb, var(--accent) 10%, var(--panel-soft));
      color: color-mix(in srgb, var(--accent) 82%, var(--text));
    }

    .password-toggle-button:active:not(:disabled),
    .password-generate-button:active:not(:disabled) {
      transform: translateY(-50%) scale(0.96);
    }

    .password-toggle-button:focus-visible,
    .password-generate-button:focus-visible {
      outline: 2px solid color-mix(in srgb, var(--accent) 55%, transparent);
      outline-offset: 1px;
    }

    .password-toggle-button:disabled,
    .password-generate-button:disabled {
      opacity: 0.45;
      cursor: not-allowed;
    }

    .password-toggle-button:disabled {
      opacity: 0.38;
      cursor: not-allowed;
    }
  

    .account-edit-input-wrap {
      position: relative;
      display: block;
    }

    .account-edit-input-wrap input {
      padding-right: 40px;
    }

    .account-edit-input-wrap.has-generate input {
      padding-right: 68px;
    }

    .library-add-panel .password-field .account-edit-input-wrap input {
      min-height: 44px;
      height: 44px;
      border-radius: 12px;
      font-size: 0.9rem;
    }

    .library-add-panel .password-field .password-toggle-button,
    .library-add-panel .password-field .password-generate-button {
      width: 32px;
      height: 32px;
    }
  
  }
</style>
