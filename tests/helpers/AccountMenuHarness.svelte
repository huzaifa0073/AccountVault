<script>
  import { setVaultContext } from '../../src/lib/vault-context.js';
  import AccountMenu from '../../src/lib/redesign/components/AccountMenu.svelte';

  export let vault;
  export let planName = 'Premium';

  setVaultContext(vault);
</script>

<AccountMenu userName="Login Scout" {planName} accountCount={10} accountLimit={100} on:lock on:signout on:upgrade />
