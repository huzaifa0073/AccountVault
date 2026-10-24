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
    /* Every tab gets the same header as Accounts: large title, round actions on the right. */
    :global(.rd-app-shell > .rd-shell-main > header:not(.rd-m-header)) {
      flex-wrap: nowrap;
      align-items: flex-end;
      gap: 12px;
      min-height: 0;
      padding: 16px 16px 14px;
      border-bottom-color: color-mix(in oklab, var(--color-line) 70%, transparent);
    }
    :global(.rd-app-shell > .rd-shell-main > header h1) {
      font-size: 28px;
      font-weight: 700;
      line-height: 1.1;
      letter-spacing: -0.035em;
    }
    /* Desktop subtitles are a full sentence; on a phone the big title says enough. */
    :global(.rd-app-shell > .rd-shell-main > header:not(.rd-m-header) h1 + p) {
      display: none;
    }
    /* No pull-to-refresh inside the vault: pulling a list down past the top would
       reload the page (and can lock the vault), which an app never does.
       The page itself never scrolls either, only the lists inside it. 100dvh can be
       a fraction of a pixel taller than the screen, and a swipe that scrolls the page
       by that much makes Chrome slide its bottom bar away, which stretches the page
       under Android's gesture bar and hides the tab bar's labels. */
    :global(html:has(.rd-app-shell)),
    :global(body:has(.rd-app-shell)) {
      overflow: hidden;
      overscroll-behavior-y: none;
    }
    /* Room under the last item so Lilly's button never covers it.
       (Not in bottom sheets: Lilly steps aside while one is open.) */
    :global(.rd-app-shell > .rd-shell-main .overflow-y-auto:not(.rd-slide-sheet-body)::after),
    :global(.rd-app-shell > .rd-shell-main .burner-scroll::after),
    :global(.rd-app-shell > .rd-shell-main .number-scroll::after),
    :global(.rd-app-shell > .rd-shell-main .tm-message-list-scroll::after) {
      content: '';
      display: block;
      flex-shrink: 0;
      height: 56px;
    }
  }

  /* Account details and forms cover the screen, so the tab bar steps aside. */
  :global(.rd-app-shell:has(.rd-mobile-overlay) .rd-tabbar) {
    display: none;
  }
</style>
