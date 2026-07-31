<script>
  import { browser } from '$app/environment';
  import { beforeNavigate } from '$app/navigation';
  import { updated } from '$app/stores';
  import VaultAppProvider from '$lib/VaultAppProvider.svelte';
  import { installDeployReload } from '$lib/deploy-reload.js';

  if (browser) installDeployReload();

  // When SvelteKit sees a new version.json after deploy, force a full navigation
  // so we never client-route into deleted hashed chunks.
  beforeNavigate(({ willUnload, to }) => {
    if ($updated && !willUnload && to?.url) {
      location.href = to.url.href;
    }
  });

  $: if (browser && $updated) {
    location.reload();
  }
</script>

<VaultAppProvider>
  <slot />
</VaultAppProvider>
