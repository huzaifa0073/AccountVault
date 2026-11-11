<script>
  import KeywordLanding from '$redesign/screens/KeywordLanding.svelte';
  import ConnectorSetup from '$redesign/components/resource/ConnectorSetup.svelte';
  import { guidePages } from '$redesign/guide-pages.js';
</script>

<KeywordLanding page={guidePages['connect-ai-apps']}>
  <svelte:fragment slot="after-steps"><ConnectorSetup /></svelte:fragment>
</KeywordLanding>
