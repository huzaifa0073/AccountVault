<script>
  import Sidebar from './Sidebar.svelte';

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
  export let sidebarOpen = false;
</script>

<div class="flex h-[100dvh] w-full gap-3 overflow-hidden bg-transparent p-3 max-lg:gap-0 max-lg:p-0 {$$props.class || ''}">
  <Sidebar
    class="rd-shell-nav"
    {nav}
    {categories}
    {platforms}
    bind:activeCategory
    bind:activePlatform
    bind:mobileOpen={sidebarOpen}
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
  <div inert={sidebarOpen} class="rd-shell-main flex min-w-0 flex-1 flex-col max-lg:rounded-none max-lg:border-0 max-lg:shadow-none">
    <slot />
  </div>
</div>
