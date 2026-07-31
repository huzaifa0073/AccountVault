<script>
  import { browser } from '$app/environment';
  import { goto } from '$app/navigation';

  if (browser) void goto('/signup', { replaceState: true });
</script>
