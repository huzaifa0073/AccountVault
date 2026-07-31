<script>
  import { TempMailPage } from '../../../components/index.js';
  import { getVaultContext } from '$lib/vault-context.js';

  const vault = getVaultContext();
  const { state, tempMailPreferredAddress } = vault;
  $: snap = $state ?? {};
</script>

<svelte:head>
  <title>Temp mail · Account Vault</title>
</svelte:head>

{#key $tempMailPreferredAddress}
  <TempMailPage credentials={snap.mailCredentials} preferredAddress={$tempMailPreferredAddress} />
{/key}
