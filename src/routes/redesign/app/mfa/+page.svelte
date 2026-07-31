<script>
  import { browser } from '$app/environment';
  import { goto } from '$app/navigation';
  if (browser) void goto('/app/mfa', { replaceState: true });
</script>
