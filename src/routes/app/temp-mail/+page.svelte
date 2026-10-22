<script>
  import PremiumFeatureGate from '$redesign/components/PremiumFeatureGate.svelte';
  import TempMailScreen from '$redesign/screens/TempMailScreen.svelte';
</script>

<svelte:head>
  <title>Temp mail · LoginScout</title>
</svelte:head>

<PremiumFeatureGate feature="temp-mail">
  <TempMailScreen />
</PremiumFeatureGate>
