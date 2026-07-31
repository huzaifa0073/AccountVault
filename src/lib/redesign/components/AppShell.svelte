<script>
  import Sidebar from './Sidebar.svelte';

  export let nav = [];
  export let categories = [];
  export let platforms = [];
  export let activeCategory = '';
  export let activePlatform = '';
  export let userName = 'Hatchyyyyy';
  export let planName = 'Free';
  export let accountCount = 4;
  export let accountLimit = 5;
  export let sidebarOpen = false;
</script>

<div class="flex h-[100dvh] w-full overflow-hidden bg-[var(--color-paper-2)] {$$props.class || ''}">
  <Sidebar
    {nav}
    {categories}
    {platforms}
    bind:activeCategory
    bind:activePlatform
    bind:mobileOpen={sidebarOpen}
    {userName}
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
  <div class="flex min-w-0 flex-1 flex-col">
    <slot />
  </div>
</div>
