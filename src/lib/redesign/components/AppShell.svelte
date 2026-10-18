<script>
  import Sidebar from './Sidebar.svelte';
  import MobileTabBar from './MobileTabBar.svelte';
  import MobileMoreSheet from './MobileMoreSheet.svelte';

  export let nav = [];
  export let categories = [];
  export let platforms = [];
  export let activeCategory = '';
  export let activePlatform = '';
  export let userName = 'Hatchyyyyy';
  export let userAvatar = '';
  export let planName = 'Free';
  export let accountCount = 4;
  export let accountLimit = 5;
  /** Phones: the More sheet. Desktop keeps the sidebar visible. */
  export let sidebarOpen = false;
</script>

<div class="rd-app-shell relative flex h-[100dvh] w-full gap-3 overflow-hidden bg-transparent p-3 max-lg:flex-col max-lg:gap-0 max-lg:p-0 {$$props.class || ''}">
  <Sidebar
    class="rd-shell-nav"
    {nav}
    {categories}
    {platforms}
    bind:activeCategory
    bind:activePlatform
    {userName}
    {userAvatar}
    {planName}
    {accountCount}
    {accountLimit}
    on:filter
    on:export
    on:import
    on:lock
    on:upgrade
    on:signout
  />
  <div inert={sidebarOpen} class="rd-shell-main flex min-h-0 min-w-0 flex-1 flex-col max-lg:rounded-none max-lg:border-0 max-lg:shadow-none">
    <slot />
  </div>
  <MobileTabBar moreOpen={sidebarOpen} on:more={() => (sidebarOpen = !sidebarOpen)} />
</div>

<MobileMoreSheet
  bind:open={sidebarOpen}
  {userName}
  {userAvatar}
  {planName}
  {accountCount}
  {accountLimit}
  on:export
  on:import
  on:lock
  on:upgrade
  on:signout
/>

<style>
  /* Phones: the content panel fills the screen edge to edge. */
  @media (max-width: 1023px) {
    :global(.rd-app-shell > .rd-shell-main) {
      border: 0;
      border-radius: 0;
      box-shadow: none;
    }
    /* Every tab gets the same large, app-style title. */
    :global(.rd-app-shell > .rd-shell-main > header h1) {
      font-size: 26px;
      font-weight: 700;
      line-height: 1.15;
      letter-spacing: -0.035em;
    }
  }

  /* Account details and forms cover the screen, so the tab bar steps aside. */
  :global(.rd-app-shell:has(.rd-mobile-overlay) .rd-tabbar) {
    display: none;
  }
</style>
