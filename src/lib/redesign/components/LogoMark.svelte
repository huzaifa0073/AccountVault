<script>
  export let size = 28;
</script>

<span
  class="inline-flex items-center justify-center rounded-[7px] bg-[var(--color-ink)] text-paper {$$props.class || ''}"
  style="width:{size}px;height:{size}px"
  aria-hidden="true"
>
  <svg width={size * 0.55} height={size * 0.55} viewBox="0 0 24 24" fill="none">
    <path
      d="M12 3l7 3v5c0 4.5-2.8 8.4-7 10-4.2-1.6-7-5.5-7-10V6l7-3z"
      stroke="currentColor"
      stroke-width="1.8"
      stroke-linejoin="round"
    />
    <path d="M9.5 12.2l1.7 1.7 3.4-3.6" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" />
  </svg>
</span>
