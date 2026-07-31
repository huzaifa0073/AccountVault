<script>
  /** @type {'neutral' | 'ok' | 'warn' | 'danger'} */
  export let tone = 'neutral';

  const tones = {
    neutral: 'bg-[var(--color-paper-3)] text-ink-2',
    ok: 'bg-[color-mix(in_oklab,var(--color-ok)_12%,transparent)] text-ok',
    warn: 'bg-[#fef3c7] text-[#92400e]',
    danger: 'bg-[color-mix(in_oklab,var(--color-danger)_12%,transparent)] text-danger'
  };
</script>

<span
  class="inline-flex items-center rounded-full px-2 py-0.5 text-[11px] font-medium tracking-wide {tones[tone]} {$$props.class || ''}"
>
  <slot />
</span>
