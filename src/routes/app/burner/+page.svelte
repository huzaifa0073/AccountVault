<script>
  import PremiumFeatureGate from '$redesign/components/PremiumFeatureGate.svelte';
  import BurnerNumberScreen from '$redesign/screens/BurnerNumberScreen.svelte';
</script>

<svelte:head>
  <title>Burner number · LoginScout</title>
</svelte:head>

<PremiumFeatureGate feature="burner">
  <BurnerNumberScreen />
</PremiumFeatureGate>
