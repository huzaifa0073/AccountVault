<script>
  import { colorFor, iconFor } from '../mailbox-appearance.js';

  /** @type {{ icon: string, color: string, image?: string }} */
  export let appearance = { icon: 'mail', color: 'green', image: '' };
  export let size = 44;
  /** Unread count shown on the corner; hidden at zero. */
  export let badge = '';

  $: tone = colorFor(appearance.color);
  $: Icon = iconFor(appearance.icon);
  $: radius = Math.round(size * 0.3);
</script>

<span
  class="mailbox-logo"
  style="width:{size}px;height:{size}px;border-radius:{radius}px;background:{appearance.image
    ? 'var(--color-paper-3)'
    : `linear-gradient(135deg, ${tone.from}, ${tone.to})`};color:{tone.ink}"
  aria-hidden="true"
>
  {#if appearance.image}
    <img src={appearance.image} alt="" style="border-radius:{radius}px" />
  {:else}
    <svelte:component this={Icon} size={Math.round(size * 0.48)} stroke={1.9} />
  {/if}
  {#if badge}
    <span class="mailbox-logo-badge">{badge}</span>
  {/if}
</span>

<style>
  .mailbox-logo {
    position: relative;
    display: inline-flex;
    flex-shrink: 0;
    align-items: center;
    justify-content: center;
    box-shadow: inset 0 0 0 1px rgb(255 255 255 / 0.08);
  }
  .mailbox-logo img {
    width: 100%;
    height: 100%;
    object-fit: cover;
  }
  .mailbox-logo-badge {
    position: absolute;
    top: -4px;
    right: -4px;
    min-width: 18px;
    height: 18px;
    padding: 0 5px;
    border-radius: 999px;
    border: 2px solid var(--color-paper);
    background: var(--color-ok);
    color: #041004;
    font-size: 10.5px;
    font-weight: 800;
    line-height: 14px;
    text-align: center;
  }
</style>
