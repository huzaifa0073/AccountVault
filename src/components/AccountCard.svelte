<script>
  import { createEventDispatcher } from 'svelte';
  import { IconBrandOpenai } from '@tabler/icons-svelte';
  import SimpleBrandIcon from '../SimpleBrandIcon.svelte';

  export let account;
  export let layout = 'grid';
  export let selected = false;
  export let icon = { type: 'text', text: 'A' };
  export let status = 'Active';
  export let updatedLabel = '';
  export let onIconError = null;

  const dispatch = createEventDispatcher();

  $: title = (account.gameName || account.service || 'Account').trim();
  $: label = (() => {
    const value = String(account.service || '').trim();
    if (!value) return '';
    if (value.toLowerCase() === title.toLowerCase()) return '';
    return value;
  })();
  $: listSubtitle = label;
  $: identity = account.loginEmail || account.username || 'No login saved';

  function handleIconError(event) {
    if (typeof onIconError === 'function') onIconError(event);
  }
</script>

<article
  class:selected
  class="library-account-card"
  class:list-card={layout === 'list'}
  data-layout={layout}
>
  <div class="library-card-shell">
    <button class="library-card-main" type="button" on:click={() => dispatch('select', { id: account.id })}>
      <span class="library-card-top">
        <span class="library-card-icon" aria-hidden="true">
          {#if icon.type === 'image'}
            <img class="brand-icon-image" src={icon.src} alt="" on:error={handleIconError} />
            <span class="library-card-icon-fallback" hidden>
              {(account.gameName || account.service || 'A').trim().slice(0, 1).toUpperCase()}
            </span>
          {:else if icon.type === 'brand'}
            <SimpleBrandIcon icon={icon.icon} color={icon.color} />
          {:else if icon.type === 'openai'}
            <IconBrandOpenai class="automatic-brand-icon" stroke={1.8} style={`color: ${icon.color}`} />
          {:else if icon.type === 'battlefield'}
            <span class="automatic-battlefield-icon"></span>
          {:else}
            {icon.text}
          {/if}
        </span>
        <span class="library-card-title">
          <strong title={title}>{title}</strong>
          {#if layout === 'list'}
            {#if listSubtitle}
              <span class="library-card-subtitle" title={listSubtitle}>{listSubtitle}</span>
            {/if}
          {:else if label}
            <span class="library-card-tag" title={label}>{label}</span>
          {/if}
        </span>
      </span>
      <span class="library-card-identity" title={identity}>{identity}</span>
      <span class="library-card-footer">
        <span
          class="library-card-status"
          class:active-status={status === 'Active'}
          class:expired={status === 'Expired'}
          class:obsolete={status === 'Obsolete'}
        >
          <span class="status-dot" aria-hidden="true"></span>
          {status}
        </span>
        <span class="library-card-updated" title={`Updated ${updatedLabel}`}>Updated {updatedLabel}</span>
      </span>
    </button>
    <button
      class:favorite={account.favorite}
      class="favorite-toggle"
      type="button"
      aria-pressed={account.favorite}
      aria-label={account.favorite ? 'Remove from favorites' : 'Add to favorites'}
      title={account.favorite ? 'Remove from favorites' : 'Add to favorites'}
      on:click={(event) => dispatch('toggleFavorite', { id: account.id, event })}
    >
      <span class="favorite-glow" aria-hidden="true"></span>
      <span class="favorite-motion-layer" aria-hidden="true">
        <svg class="favorite-star favorite-star-outline" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <path d="m12 2 3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2Z"></path>
        </svg>
        <svg class="favorite-star favorite-star-fill" viewBox="0 0 24 24" fill="currentColor">
          <path d="m12 2 3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2Z"></path>
        </svg>
      </span>
    </button>
  </div>
</article>
