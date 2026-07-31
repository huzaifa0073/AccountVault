<script>
  export let status = 'Active';

  const tones = {
    Active: 'bg-[color-mix(in_oklab,var(--color-ok)_12%,transparent)] text-ok',
    Expired: 'bg-[color-mix(in_oklab,var(--color-warn)_14%,transparent)] text-warn',
    Obsolete: 'bg-[var(--color-paper-3)] text-mute'
  };

  const dots = {
    Active: 'var(--color-ok)',
    Expired: 'var(--color-warn)',
    Obsolete: 'var(--color-mute-2)'
  };
</script>

<span
  class="inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-[11px] font-medium {tones[status] ||
    tones.Obsolete} {$$props.class || ''}"
>
  <span class="h-1.5 w-1.5 rounded-full" style="background:{dots[status] || dots.Obsolete}"></span>
  {status}
</span>
