<script>
  export let size = 28;
  /** Kept so existing `variant="stripe"` call sites still compile. */
  /** @type {'icon' | 'stripe'} */
  export let variant = 'icon';

  const src = '/login-scout-mark.png';
  const webp = '/login-scout-mark.webp';
</script>

<picture
  class="inline-block shrink-0 {$$props.class || ''}"
  style="width:{size}px;height:{size}px"
>
  <source srcset={webp} type="image/webp" />
  <img
    {src}
    alt=""
    width={size}
    height={size}
    class="h-full w-full overflow-hidden rounded-[calc(var(--radius-md)*0.85)] object-cover"
    aria-hidden="true"
    draggable="false"
  />
</picture>
