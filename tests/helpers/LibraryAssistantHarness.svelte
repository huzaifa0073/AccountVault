<script>
  import { setVaultContext } from '../../src/lib/vault-context.js';
  import LibraryScreen from '../../src/lib/redesign/screens/LibraryScreen.svelte';
  import AccountAssistant from '../../src/lib/redesign/account-assistant/AccountAssistant.svelte';

  export let vault;
  export let chatOpen = false;

  setVaultContext(vault);
</script>

<LibraryScreen />
<AccountAssistant bind:open={chatOpen} />
