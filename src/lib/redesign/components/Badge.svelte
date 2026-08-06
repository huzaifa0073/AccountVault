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
  class="inline-flex h-5 min-w-[4.75rem] w-max max-w-full shrink-0 items-center justify-center gap-1 rounded-full px-2.5 text-[11px] font-medium leading-none tracking-wide {tones[tone]} {$$props.class || ''}"
>
  <slot />
</span>
