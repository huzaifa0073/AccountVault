<script>
  import { createEventDispatcher } from 'svelte';
  import AccountCard from '../components/AccountCard.svelte';
  import Badge from '../components/Badge.svelte';
  import { COPY } from './copy.js';
  import { isJustAdded } from './focus.js';
  import { isAccountVerified } from './verified.js';

  /** @type {any[]} */
  export let accounts = [];
  /** @type {string[]} */
  export let highlightIds = [];
  export let selectedId = '';

  const dispatch = createEventDispatcher();

  function open(account) {
    dispatch('open', account);
  }
</script>

{#if accounts.length}
  <section class="recent" aria-label={COPY.recentlyAdded}>
    <div class="recent-head">
      <h2>{COPY.recentlyAdded}</h2>
    </div>
    <div class="recent-row">
      {#each accounts as account (account.id)}
        <div
          class="recent-item"
          class:just-added={isJustAdded(account.id, highlightIds)}
          data-account-id={account.id}
        >
          {#if isAccountVerified(account)}
            <span class="verified-badge">
              <Badge tone="ok">{COPY.verifiedBadge}</Badge>
            </span>
          {/if}
          <AccountCard
            {account}
            layout="grid"
            selected={selectedId === account.id}
            on:click={() => open(account)}
            on:favorite
            on:keydown={(e) => (e.key === 'Enter' || e.key === ' ') && open(account)}
          />
        </div>
      {/each}
    </div>
  </section>
{/if}

<style>
  .recent { margin-bottom: 22px; }
  .recent-head h2 {
    margin: 0 0 10px;
    font-size: 14px;
    font-weight: 600;
    letter-spacing: -0.02em;
  }
  .recent-row {
    display: grid;
    grid-auto-flow: column;
    grid-auto-columns: minmax(220px, 280px);
    gap: 10px;
    overflow-x: auto;
    padding-bottom: 4px;
  }
  .recent-item { position: relative; min-width: 0; }
  .verified-badge {
    position: absolute;
    top: 10px;
    right: 44px;
    z-index: 1;
    pointer-events: none;
  }
  .just-added {
    animation: aa-highlight 2.4s ease-out;
    border-radius: 18px;
  }
  @keyframes aa-highlight {
    0% { box-shadow: 0 0 0 0 color-mix(in oklab, var(--color-ok) 55%, transparent); }
    100% { box-shadow: 0 0 0 10px transparent; }
  }
  @media (prefers-reduced-motion: reduce) {
    .just-added {
      animation: none;
      outline: 2px solid var(--color-ok);
      outline-offset: 2px;
    }
  }
  @media (max-width: 639px) {
    .recent-row { grid-auto-columns: minmax(200px, 86vw); }
  }
</style>
