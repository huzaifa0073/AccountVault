<script>
  import IconButton from './IconButton.svelte';
  import CopyButton from './CopyButton.svelte';
  import { generatePassword } from '../utils.js';
  import { IconEye, IconEyeOff, IconRefresh } from '../icons.js';

  export let value = '';
  export let id = '';
  export let placeholder = 'Password';
  export let showGenerate = true;
  export let showCopy = true;
  export let autocomplete = 'off';
  export let inputmode = undefined;
  export let maxlength = undefined;

  let revealed = false;
</script>

<div class="relative {$$props.class || ''}">
  <input
    {id}
    type={revealed ? 'text' : 'password'}
    bind:value
    {placeholder}
    {autocomplete}
    {inputmode}
    {maxlength}
    class="h-11 w-full rounded-[var(--radius-md)] border border-[var(--color-line)] bg-[var(--color-paper-2)] pl-3.5 pr-24 font-mono text-sm tracking-tight text-ink placeholder:font-sans placeholder:text-mute-2 transition-colors duration-150 focus:border-[var(--color-ink)] focus:outline-none"
    on:input
    on:change
    on:keydown
  />
  <div class="absolute inset-y-0 right-1.5 flex items-center gap-0.5">
    {#if showGenerate}
      <IconButton
        label="Generate strong password"
        size="sm"
        on:click={() => {
          value = generatePassword();
          revealed = true;
        }}
      >
        <IconRefresh size={15} stroke={1.7} />
      </IconButton>
    {/if}
    <IconButton
      label={revealed ? 'Hide password' : 'Show password'}
      size="sm"
      on:click={() => (revealed = !revealed)}
    >
      {#if revealed}
        <IconEyeOff size={15} stroke={1.7} />
      {:else}
        <IconEye size={15} stroke={1.7} />
      {/if}
    </IconButton>
    {#if showCopy}
      <CopyButton {value} label="Copy password" />
    {/if}
  </div>
</div>
