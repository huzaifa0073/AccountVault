<script>
  export let icon;
  export let color = '';
</script>

{#if icon}
  <svg
    class="brand-mark"
    viewBox="0 0 24 24"
    fill="currentColor"
    style:color={color || `#${icon.hex}`}
    aria-hidden="true"
    focusable="false"
  >
    <path d={icon.path}></path>
  </svg>
{/if}

<style>
  .brand-mark {
    display: block;
    width: 72%;
    height: 72%;
  }
</style>
