<script>
  export let caption = '';
  export let alt = '';
  export let src = '';
  export let width = 960;
  export let height = 608;
  export let loading = 'lazy';
  /** Eager-load a hero image. Below-fold shots stay lazy. */
  export let priority = false;
  export let annotation = '';
  export let glow = false;

  $: imageLoading = priority ? 'eager' : loading;
</script>

<figure class="min-w-0 {glow ? 'resource-glow' : ''} {$$props.class || ''}">
  {#if annotation}
    <p class="resource-annotation">{annotation}</p>
  {/if}
  <div class="resource-frame relative z-[1]">
    {#if src}
      <img
        {src}
        alt={alt}
        {width}
        {height}
        loading={imageLoading}
        decoding="async"
        fetchpriority={priority ? 'high' : 'auto'}
        class="block h-auto w-full bg-[var(--color-paper-2)]"
      />
    {:else}
      <div class="bg-[var(--color-paper)] p-4 sm:p-5">
        <slot />
      </div>
    {/if}
  </div>
  {#if caption}
    <figcaption class="relative z-[1] mt-3 max-w-prose text-[13px] leading-relaxed text-mute">
      {caption}
    </figcaption>
  {/if}
</figure>
