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
    <!-- Animated shots are 150-330KB each; phones get the still poster. -->
    <source media="(prefers-reduced-motion: no-preference) and (min-width: 768px)" srcset={motion} type="image/webp" />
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
