<script>
  import { IconDeviceLaptop, IconShieldCheck } from '@tabler/icons-svelte';

  export let checked = true;
</script>

<label class:enabled={checked} class="trusted-device-toggle">
  <span class="device-icon" aria-hidden="true">
    <IconDeviceLaptop size={18} stroke={1.9} />
  </span>
  <span class="device-copy">
    <strong>Skip the PIN on this device</strong>
    <small>After this unlock, Google sign-in can open the vault securely in this browser.</small>
  </span>
  <span class="toggle-control" aria-hidden="true">
    <span class="toggle-thumb">
      {#if checked}<IconShieldCheck size={12} stroke={2.2} />{/if}
    </span>
  </span>
  <input type="checkbox" bind:checked />
</label>

<style>
  .trusted-device-toggle {
    position: relative;
    display: grid;
    grid-template-columns: auto minmax(0, 1fr) auto;
    align-items: center;
    gap: 10px;
    border: 1px solid var(--border);
    border-radius: 13px;
    padding: 10px 11px;
    background: color-mix(in srgb, var(--panel-strong) 92%, transparent);
    cursor: pointer;
    transition:
      border-color 170ms ease,
      background 170ms ease,
      box-shadow 180ms ease;
  }

  .trusted-device-toggle.enabled {
    border-color: color-mix(in srgb, var(--accent) 28%, var(--border));
    background: color-mix(in srgb, var(--accent-soft) 32%, var(--panel-strong));
  }

  .trusted-device-toggle:focus-within {
    border-color: color-mix(in srgb, var(--accent) 58%, var(--border));
    box-shadow: 0 0 0 3px color-mix(in srgb, var(--accent) 10%, transparent);
  }

  .device-icon {
    display: grid;
    width: 32px;
    height: 32px;
    place-items: center;
    border-radius: 10px;
    background: color-mix(in srgb, var(--accent-soft) 68%, transparent);
    color: var(--accent);
  }

  .device-copy {
    display: grid;
    min-width: 0;
    gap: 2px;
  }

  .device-copy strong {
    color: var(--text);
    font-size: 0.78rem;
  }

  .device-copy small {
    color: var(--muted);
    font-size: 0.67rem;
    font-weight: 650;
    line-height: 1.35;
  }

  .toggle-control {
    position: relative;
    width: 38px;
    height: 22px;
    border: 1px solid var(--border);
    border-radius: 999px;
    background: color-mix(in srgb, var(--muted) 16%, transparent);
    transition:
      border-color 170ms ease,
      background 170ms ease;
  }

  .enabled .toggle-control {
    border-color: color-mix(in srgb, var(--accent) 52%, var(--border));
    background: color-mix(in srgb, var(--accent) 68%, transparent);
  }

  .toggle-thumb {
    position: absolute;
    top: 2px;
    left: 2px;
    display: grid;
    width: 16px;
    height: 16px;
    place-items: center;
    border-radius: 50%;
    background: white;
    color: var(--accent);
    box-shadow: 0 2px 6px rgba(0, 0, 0, 0.2);
    transition: transform 200ms cubic-bezier(0.16, 1, 0.3, 1);
  }

  .enabled .toggle-thumb {
    transform: translateX(16px);
  }

  input {
    position: absolute;
    width: 1px;
    height: 1px;
    overflow: hidden;
    opacity: 0;
    pointer-events: none;
  }

  @media (prefers-reduced-motion: reduce) {
    .trusted-device-toggle,
    .toggle-control,
    .toggle-thumb {
      transition-duration: 0.01ms;
    }
  }
</style>
