<script>
  export let poster;
  export let motion = '';
  export let alt = '';
  export let width = 960;
  export let height = 608;
  export let loading = 'lazy';
  export let imageClass = '';
</script>

<picture class="product-media">
  {#if motion}
    <source media="(prefers-reduced-motion: no-preference)" srcset={motion} type="image/webp" />
  {/if}
  <img
    src={poster}
    {alt}
    {width}
    {height}
    {loading}
    decoding="async"
    class={imageClass}
  />
</picture>

<style>
  .product-media {
    display: contents;
  }
</style>
