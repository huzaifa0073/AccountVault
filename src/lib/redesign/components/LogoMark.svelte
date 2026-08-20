<script>
  export let size = 28;
  /** Kept so existing `variant="stripe"` call sites still compile. */
  /** @type {'icon' | 'stripe'} */
  export let variant = 'icon';

  const src = '/login-scout-mark.png';
</script>

<img
  {src}
  alt=""
  width={size}
  height={size}
  class="inline-block shrink-0 overflow-hidden rounded-[calc(var(--radius-md)*0.85)] object-cover {$$props.class || ''}"
  style="width:{size}px;height:{size}px"
  aria-hidden="true"
  draggable="false"
/>
