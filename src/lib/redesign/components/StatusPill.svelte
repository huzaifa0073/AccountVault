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
  class="inline-flex h-5 w-[4.75rem] shrink-0 items-center justify-center gap-1 rounded-full px-2 text-[11px] font-medium leading-none {tones[status] ||
    tones.Obsolete} {$$props.class || ''}"
>
  <span class="h-1.5 w-1.5 shrink-0 rounded-full" style="background:{dots[status] || dots.Obsolete}"></span>
  <span class="truncate">{status}</span>
</span>
