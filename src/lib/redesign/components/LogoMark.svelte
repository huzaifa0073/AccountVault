<script>
  export let size = 28;
  /** Prefer the vector mark; stripe PNG for places that need a raster. */
  /** @type {'icon' | 'stripe'} */
  export let variant = 'icon';

  $: src = variant === 'stripe' ? '/account-vault-stripe-logo.png' : '/vault-icon.svg';
</script>

<img
  {src}
  alt=""
  width={size}
  height={size}
  class="inline-block shrink-0 rounded-[calc(var(--radius-md)*0.85)] object-contain {$$props.class || ''}"
  style="width:{size}px;height:{size}px"
  aria-hidden="true"
  draggable="false"
/>
