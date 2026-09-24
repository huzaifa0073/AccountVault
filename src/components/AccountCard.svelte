<script>
  import { createEventDispatcher } from 'svelte';
  import { IconBrandOpenai } from '@tabler/icons-svelte';
  import SimpleBrandIcon from '../SimpleBrandIcon.svelte';
  import { formatTagLabel, parseAccountTags } from '../app/tags.js';
  import { isFullBleedLogo } from '../app/catalog.js';

  export let account;
  export let layout = 'grid';
  export let selected = false;
  export let icon = { type: 'text', text: 'A' };
  export let status = 'Active';
  export let updatedLabel = '';
  export let onIconError = null;

  const dispatch = createEventDispatcher();

  $: title = (account.gameName || 'Account').trim();
  $: tags = parseAccountTags(account.service);
  $: tagTitle = tags.map((tag) => formatTagLabel(tag)).join(' ');
  $: identity = account.username || account.displayName || account.loginEmail || 'No login saved';
  $: isFullBleed = icon.type === 'image' && isFullBleedLogo(icon.src, account.gameName);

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
        <span class="library-card-icon" class:full-bleed-icon={isFullBleed} aria-hidden="true">
          {#if icon.type === 'image'}
            <img class="brand-icon-image" class:full-bleed-image={isFullBleed} src={icon.src} alt="" on:error={handleIconError} />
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
          {#if tags.length}
            {#if layout === 'list'}
              <span class="library-card-subtitle library-card-tags" title={tagTitle}>
                {#each tags as tag (tag)}
                  <span class="library-card-tag-chip">{formatTagLabel(tag)}</span>
                {/each}
              </span>
            {:else}
              <span class="library-card-tags" title={tagTitle}>
                {#each tags as tag (tag)}
                  <span class="library-card-tag">{formatTagLabel(tag)}</span>
                {/each}
              </span>
            {/if}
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

<style>
  :global {
    .automatic-battlefield-icon {
      display: block;
      width: 72%;
      height: 72%;
      background: var(--text);
      -webkit-mask: url('/brands/battlefield.svg') center / contain no-repeat;
      mask: url('/brands/battlefield.svg') center / contain no-repeat;
    }

    .library-card-motion .library-account-card {
      height: 100%;
    }

    .library-account-card {
      position: relative;
      min-width: 0;
      overflow: hidden;
      border: 1px solid color-mix(in srgb, var(--border) 92%, transparent);
      border-radius: 18px;
      background:
        linear-gradient(160deg, color-mix(in srgb, var(--accent) 5%, transparent), transparent 58%),
        var(--panel);
      box-shadow: 0 10px 28px color-mix(in srgb, var(--page) 78%, transparent);
      contain: layout paint;
      transition:
        border-color 200ms ease,
        box-shadow 200ms ease,
        background 200ms ease;
    }

    .library-card-shell {
      display: grid;
      grid-template-columns: minmax(0, 1fr) auto;
      align-items: start;
      width: 100%;
      min-width: 0;
    }

    .library-account-card:hover {
      border-color: color-mix(in srgb, var(--accent) 34%, var(--border));
      box-shadow:
        0 14px 30px color-mix(in srgb, var(--accent) 8%, transparent),
        0 10px 28px color-mix(in srgb, var(--page) 78%, transparent);
    }

    .library-account-card.selected {
      border-color: color-mix(in srgb, var(--accent) 58%, var(--border));
      box-shadow:
        0 0 0 1px color-mix(in srgb, var(--accent) 42%, transparent),
        0 14px 30px color-mix(in srgb, var(--accent) 12%, transparent),
        0 10px 28px color-mix(in srgb, var(--page) 78%, transparent);
    }

    .library-card-subtitle {
      display: block;
      min-width: 0;
      overflow: hidden;
      color: var(--muted);
      font-size: 0.7rem;
      font-weight: 650;
      letter-spacing: 0.01em;
      text-overflow: ellipsis;
      white-space: nowrap;
    }

    .library-card-status {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      width: fit-content;
      min-width: 0;
      line-height: 1;
    }

    .library-card-status .status-dot {
      display: none;
      width: 7px;
      height: 7px;
      flex-shrink: 0;
      border-radius: 999px;
      background: currentColor;
      box-shadow: 0 0 0 3px color-mix(in srgb, currentColor 18%, transparent);
    }

    .library-card-updated {
      min-width: 0;
      margin-left: auto;
      overflow: hidden;
      text-align: right;
      text-overflow: ellipsis;
      white-space: nowrap;
    }

    .library-card-main {
      grid-column: 1 / -1;
      grid-row: 1;
      display: grid;
      width: 100%;
      min-width: 0;
      gap: 10px;
      border: 0;
      padding: 14px 14px 14px 14px;
      background: transparent;
      color: var(--text);
      text-align: left;
      cursor: pointer;
    }

    .library-card-top {
      display: grid;
      min-width: 0;
      grid-template-columns: auto minmax(0, 1fr);
      align-items: center;
      gap: 10px;
      padding-right: 40px;
    }

    .library-card-icon {
      display: grid;
      grid-template: 1fr / 1fr;
      width: 46px;
      height: 46px;
      flex-shrink: 0;
      place-items: center;
      overflow: hidden;
      padding: 5px;
      border: 1px solid color-mix(in srgb, var(--accent) 34%, #cbd5e1);
      border-radius: 13px;
      background: #f8fafc;
      color: var(--accent);
      font-size: 1.05rem;
      font-weight: 950;
      box-shadow:
        0 4px 12px rgba(15, 23, 42, 0.16),
        inset 0 0 0 1px rgba(255, 255, 255, 0.9);
    }

    .library-card-icon > * {
      grid-area: 1 / 1;
    }

    .library-card-icon img,
    .library-card-icon .automatic-brand-icon,
    .brand-icon-image {
      width: 100%;
      height: 100%;
      object-fit: contain;
    }

    .library-card-icon-fallback {
      display: none;
      place-items: center;
      width: 100%;
      height: 100%;
    }

    .library-card-icon-fallback[hidden] {
      display: none !important;
    }

    .library-card-icon:not(.brand-icon-broken) .library-card-icon-fallback:not([hidden]) {
      display: none !important;
    }

    .brand-icon-broken .library-card-icon-fallback {
      display: grid !important;
    }

    .library-card-icon .automatic-battlefield-icon {
      width: 100%;
      height: 100%;
    }

    .library-card-title {
      display: grid;
      min-width: 0;
      gap: 2px;
    }

    .library-card-title strong,
    .library-card-title span,
    .library-card-identity {
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }

    .library-card-title strong {
      font-size: 0.94rem;
      font-weight: 800;
      letter-spacing: -0.01em;
    }

    .library-card-title span,
    .library-card-identity,
    .library-card-footer > span:last-child {
      color: var(--muted);
      font-size: 0.72rem;
    }

    .library-card-tags {
      display: flex;
      flex-wrap: wrap;
      gap: 4px;
      min-width: 0;
      margin-top: 2px;
    }

    .library-card-tag,
    .library-card-tag-chip {
      display: inline-flex;
      align-items: center;
      max-width: 100%;
      padding: 2px 7px;
      border: 1px solid color-mix(in srgb, var(--accent) 34%, var(--border));
      border-radius: 999px;
      background: color-mix(in srgb, var(--accent-soft) 78%, transparent);
      color: color-mix(in srgb, var(--accent) 82%, var(--text));
      font-size: 0.66rem;
      font-weight: 720;
      letter-spacing: 0.01em;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }

    .list-layout .library-card-tags {
      margin-top: 0;
      flex-wrap: nowrap;
      overflow: hidden;
    }

    .list-layout .library-card-tag-chip {
      padding: 0;
      border: 0;
      border-radius: 0;
      background: transparent;
      color: color-mix(in srgb, var(--muted) 92%, var(--text) 8%);
      font-size: 0.7rem;
      font-weight: 650;
    }

    .library-card-identity {
      display: block;
      padding-right: 2px;
    }

    .library-card-footer {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      min-width: 0;
    }

    .library-card-footer > span:first-child {
      flex-shrink: 0;
    }

    .library-card-footer > span:last-child {
      margin-left: auto;
      overflow: hidden;
      text-align: right;
      text-overflow: ellipsis;
      white-space: nowrap;
    }

    .favorite-toggle {
      position: relative;
      z-index: 2;
      grid-column: 2;
      grid-row: 1;
      display: flex;
      width: 34px;
      height: 34px;
      flex-shrink: 0;
      align-items: center;
      justify-content: center;
      align-self: start;
      margin: 10px 10px 0 0;
      overflow: visible;
      border: 1px solid color-mix(in srgb, var(--text) 10%, var(--border));
      border-radius: 999px;
      padding: 0;
      background: color-mix(in srgb, var(--panel-soft) 82%, transparent);
      cursor: pointer;
      pointer-events: auto;
      opacity: 0.72;
      transition:
        opacity 180ms ease,
        border-color 180ms ease,
        background 180ms ease,
        box-shadow 180ms ease;
    }

    .library-account-card:hover .favorite-toggle,
    .library-account-card:focus-within .favorite-toggle,
    .favorite-toggle:hover,
    .favorite-toggle:focus-visible,
    .favorite-toggle.favorite {
      opacity: 1;
    }

    .favorite-toggle:hover {
      border-color: color-mix(in srgb, var(--gold) 34%, var(--border));
      background: color-mix(in srgb, var(--gold) 10%, var(--panel-strong));
    }

    .favorite-toggle:hover .favorite-motion-layer {
      transform: scale(1.08);
    }

    .favorite-toggle.favorite {
      border-color: color-mix(in srgb, var(--gold) 48%, transparent);
      background: color-mix(in srgb, var(--gold) 16%, var(--panel-strong));
      box-shadow: 0 0 0 1px color-mix(in srgb, var(--gold) 12%, transparent);
    }

    .favorite-motion-layer {
      position: absolute;
      inset: 0;
      display: grid;
      place-items: center;
      transform: scale(1);
      transform-origin: center;
      transition: transform 180ms cubic-bezier(0.22, 1, 0.36, 1);
      will-change: transform;
    }

    .favorite-glow {
      position: absolute;
      inset: 0;
      width: 10px;
      height: 10px;
      margin: auto;
      border-radius: 999px;
      background: radial-gradient(circle, color-mix(in srgb, var(--gold) 90%, transparent), transparent 70%);
      opacity: 0;
      pointer-events: none;
    }

    .favorite-star {
      position: absolute;
      top: 50%;
      left: 50%;
      width: 17px;
      height: 17px;
      transform: translate(-50%, -50%);
      transform-origin: center;
      transition:
        opacity 200ms ease,
        transform 200ms cubic-bezier(0.34, 1.56, 0.64, 1);
    }

    .favorite-star-outline {
      color: color-mix(in srgb, var(--muted) 86%, var(--text));
      opacity: 1;
      transform: translate(-50%, -50%) scale(1);
    }

    .favorite-star-fill {
      color: var(--gold);
      opacity: 0;
      transform: translate(-50%, -50%) scale(0.5);
    }

    .favorite-toggle.favorite .favorite-star-outline {
      opacity: 0;
      transform: translate(-50%, -50%) scale(0.5);
    }

    .favorite-toggle.favorite .favorite-star-fill {
      opacity: 1;
      transform: translate(-50%, -50%) scale(1);
    }

    .favorite-toggle:focus-visible {
      outline: 2px solid var(--gold);
      outline-offset: 3px;
    }

    .list-layout .library-account-card {
      border-radius: 14px;
      background: color-mix(in srgb, var(--panel-strong) 92%, transparent);
      transition:
        border-color 160ms ease,
        box-shadow 160ms ease,
        background-color 160ms ease;
    }

    .list-layout .library-account-card:hover {
      border-color: color-mix(in srgb, #60a5fa 52%, var(--border));
      background: color-mix(in srgb, var(--panel-strong) 88%, #1e3a5f 12%);
      box-shadow:
        0 0 0 1px color-mix(in srgb, #60a5fa 28%, transparent),
        0 0 22px color-mix(in srgb, #3b82f6 16%, transparent),
        0 10px 24px color-mix(in srgb, var(--page) 55%, transparent);
    }

    .list-layout .library-account-card.selected {
      border-color: color-mix(in srgb, #60a5fa 72%, var(--border));
      background: color-mix(in srgb, var(--panel-strong) 84%, #1e3a5f 16%);
      box-shadow:
        0 0 0 1px color-mix(in srgb, #60a5fa 46%, transparent),
        0 0 28px color-mix(in srgb, #3b82f6 22%, transparent),
        0 12px 28px color-mix(in srgb, var(--page) 50%, transparent);
    }

    .list-layout .library-card-shell {
      grid-template-columns: minmax(0, 1fr) auto;
      align-items: center;
    }

    .list-layout .library-card-main {
      grid-template-columns: minmax(180px, 1.1fr) minmax(180px, 1.2fr) minmax(150px, auto);
      align-items: center;
      column-gap: 18px;
      row-gap: 0;
      padding: 10px 14px 10px 12px;
    }

    .list-layout .library-card-top {
      gap: 12px;
      align-items: center;
      padding-right: 40px;
    }

    .list-layout .library-card-title {
      gap: 3px;
    }

    .list-layout .library-card-title strong {
      font-size: 0.9rem;
      font-weight: 800;
    }

    .list-layout .library-card-subtitle,
    .list-layout .library-card-identity,
    .list-layout .library-card-updated {
      font-size: 0.72rem;
      font-weight: 600;
      color: color-mix(in srgb, var(--muted) 92%, var(--text) 8%);
    }

    .list-layout .library-card-identity {
      min-width: 0;
      padding-right: 0;
      font-size: 0.78rem;
      font-weight: 650;
      color: color-mix(in srgb, var(--text) 78%, var(--muted));
    }

    .list-layout .favorite-toggle {
      align-self: center;
      width: 34px;
      height: 34px;
      margin: 0 10px 0 0;
    }

    .list-layout .library-card-icon {
      width: 38px;
      height: 38px;
      border-radius: 11px;
      padding: 4px;
    }

    .list-layout .library-card-footer {
      display: grid;
      justify-content: end;
      justify-items: end;
      align-content: center;
      gap: 4px;
      padding-right: 2px;
      white-space: nowrap;
    }

    .list-layout .library-card-status {
      padding: 0;
      border-radius: 0;
      background: transparent;
      box-shadow: none;
      font-size: 0.74rem;
      font-weight: 750;
    }

    .list-layout .library-card-status.active-status {
      background: transparent;
      color: #4ade80;
      box-shadow: none;
    }

    .list-layout .library-card-status.expired {
      background: transparent;
      color: #f87171;
    }

    .list-layout .library-card-status.obsolete {
      background: transparent;
      color: #fbbf24;
    }

    .list-layout .library-card-status .status-dot {
      display: inline-block;
      width: 8px;
      height: 8px;
    }

    .list-layout .library-card-status.active-status .status-dot {
      background: #4ade80;
      box-shadow:
        0 0 0 3px color-mix(in srgb, #4ade80 22%, transparent),
        0 0 10px color-mix(in srgb, #22c55e 45%, transparent);
    }

    :root[data-theme="light"] .list-layout .library-account-card:hover,
    :root:not([data-theme="dark"]) .list-layout .library-account-card:hover {
      background: color-mix(in srgb, var(--panel-strong) 92%, #dbeafe 8%);
      box-shadow:
        0 0 0 1px color-mix(in srgb, #3b82f6 24%, transparent),
        0 0 18px color-mix(in srgb, #60a5fa 14%, transparent),
        0 10px 24px color-mix(in srgb, var(--page) 40%, transparent);
    }

    :root[data-theme="light"] .list-layout .library-account-card.selected,
    :root:not([data-theme="dark"]) .list-layout .library-account-card.selected {
      background: color-mix(in srgb, var(--panel-strong) 88%, #dbeafe 12%);
      box-shadow:
        0 0 0 1px color-mix(in srgb, #3b82f6 40%, transparent),
        0 0 24px color-mix(in srgb, #60a5fa 18%, transparent),
        0 12px 28px color-mix(in srgb, var(--page) 36%, transparent);
    }

    :root[data-theme="light"] .list-layout .library-card-status.active-status,
    :root:not([data-theme="dark"]) .list-layout .library-card-status.active-status {
      color: #16a34a;
    }

    :root[data-theme="light"] .list-layout .library-card-status.active-status .status-dot,
    :root:not([data-theme="dark"]) .list-layout .library-card-status.active-status .status-dot {
      background: #22c55e;
      box-shadow:
        0 0 0 3px color-mix(in srgb, #22c55e 20%, transparent),
        0 0 8px color-mix(in srgb, #22c55e 35%, transparent);
    }
  

    .account-hero-icon img,
    .account-hero-icon .automatic-brand-icon,
    .account-hero-icon .brand-icon-image {
      width: 100%;
      height: 100%;
      object-fit: contain;
    }

    .account-hero-icon .automatic-battlefield-icon {
      width: 100%;
      height: 100%;
    }

    .library-card-icon:has(.brand-icon-image),
    .account-hero-icon:has(.brand-icon-image) {
      border-color: color-mix(in srgb, var(--accent) 30%, #cbd5e1);
      background: #f8fafc;
      color: #1f2937;
      box-shadow:
        0 5px 15px rgba(15, 23, 42, 0.18),
        inset 0 0 0 1px rgba(255, 255, 255, 0.78);
    }

    .library-card-icon .brand-icon-image,
    .account-hero-icon .brand-icon-image {
      box-sizing: border-box;
      border-radius: 7px;
      background: #ffffff;
      padding: 3px;
    }

    .library-card-icon.full-bleed-icon,
    .account-hero-icon.full-bleed-icon {
      background: #2b72e6 !important;
      padding: 0 !important;
      overflow: hidden !important;
    }

    .library-card-icon .brand-icon-image.full-bleed-image,
    .account-hero-icon .brand-icon-image.full-bleed-image {
      padding: 0 !important;
      width: 100% !important;
      height: 100% !important;
      object-fit: cover !important;
      border-radius: inherit !important;
      background: transparent !important;
    }

    @media (max-width: 760px) {
      .workspace.library-shell {
        grid-template-columns: 1fr;
      }

      .shell.side-panel-open {
        flex-direction: column;
      }

      .shell.vault-layout.side-panel-open {
        display: flex;
        flex-direction: row;
        width: min(100% - 16px, 100%);
        padding: 8px 0 12px;
      }

      .shell.vault-layout.side-panel-open .shell-content {
        display: block;
        padding: 0;
      }

      .shell.vault-layout .vault-sidebar {
        margin-right: 0;
      }

      .shell.side-panel-open .shell-content {
        display: block;
        padding: 0;
      }

      .add-panel-form {
        grid-template-columns: 1fr;
        padding-inline: 14px;
      }

      .add-panel-field-half {
        grid-column: 1 / -1;
      }

      .library-add-panel .account-id-field {
        width: 100%;
      }

      .add-panel-credentials-row {
        grid-template-columns: 1fr;
      }

      .auth-shell .auth-card {
        transform: none;
      }

      .auth-security-icon {
        width: 44px;
        height: 44px;
        border-radius: 13px;
        opacity: 0.4;
      }

      .auth-security-icon-lock {
        top: 10%;
        left: -8px;
      }

      .auth-security-icon-fingerprint,
      .auth-security-icon-key {
        display: none;
      }

      .auth-security-icon-shield {
        top: auto;
        right: -10px;
        bottom: 14%;
      }

      .auth-orbit,
      .auth-orbit-core {
        left: 12%;
        top: 78%;
        opacity: 0.35;
      }

      .orbit-a {
        width: min(220px, 58vw);
        height: min(220px, 58vw);
      }

      .orbit-b {
        width: min(140px, 38vw);
        height: min(140px, 38vw);
      }

      .auth-orbit-core {
        width: 64px;
        height: 64px;
        border-radius: 18px;
      }

      .auth-ambient-glow {
        filter: blur(56px);
        opacity: 0.12;
        animation: none;
      }

      .library-add-panel .password-field,
      .library-add-panel .status-field {
        max-width: none;
      }

      .library-add-panel .password-field .password-row {
        grid-template-columns: minmax(0, 1fr) auto;
      }

      .shell {
        width: min(100% - 20px, 1440px);
        padding: 10px 0;
      }

      .panel-header {
        flex-direction: column;
      }

      .hero {
        grid-template-columns: 1fr;
        gap: 0;
        padding: 0;
      }

      .hero-main {
        min-height: 0;
        grid-template-columns: auto minmax(0, 1fr);
        gap: 18px;
        padding: 13px 14px;
      }

      .hero-command-center {
        min-height: 0;
        border-top: 1px solid var(--border);
        border-left: 0;
        padding: 9px 14px 11px;
      }

      .hero-count {
        min-height: 30px;
      }

      .hero-action-grid {
        display: grid;
        grid-template-columns: repeat(4, minmax(0, 1fr));
      }

      .workspace,
      .field-grid,
      .settings-layout,
      .settings-form-grid {
        grid-template-columns: 1fr;
      }

      .theme-choice {
        grid-template-columns: repeat(2, minmax(0, 11.5rem));
      }

      .workspace.library-shell {
        grid-template-columns: 1fr;
      }

      .shell.vault-layout {
        width: min(100% - 16px, 100%);
        padding: 8px 0 12px;
      }

      .shell.vault-layout .vault-sidebar {
        margin-right: 0;
      }

      .shell.vault-layout .shell-content {
        width: 100%;
      }

      .sidebar-backdrop {
        display: block;
        position: fixed;
        z-index: 80;
        inset: 0;
        border: 0;
        background: rgba(8, 12, 20, 0.5);
        cursor: pointer;
      }

      .vault-sidebar,
      .vault-sidebar.collapsed {
        position: fixed;
        z-index: 90;
        top: 10px;
        left: 10px;
        bottom: 10px;
        width: min(300px, calc(100vw - 28px));
        height: auto;
        max-height: calc(100dvh - 20px);
        flex: none;
        flex-basis: auto;
        margin: 0;
        border: 1px solid color-mix(in srgb, var(--border) 88%, #d8cbb8 12%);
        border-radius: 24px;
        padding: 14px 12px;
        overflow-x: hidden;
        overflow-y: auto;
        background: #f3ebe0;
        box-shadow: 0 24px 64px rgba(0, 0, 0, 0.28);
        transform: translate3d(calc(-100% - 28px), 0, 0);
        transition: transform 260ms cubic-bezier(0.16, 1, 0.3, 1);
        pointer-events: none;
      }

      :root[data-theme="dark"] .vault-sidebar,
      :root[data-theme="dark"] .vault-sidebar.collapsed {
        border-color: color-mix(in srgb, var(--border) 90%, #3a342c 10%);
        background: #171512;
        box-shadow: 0 24px 64px rgba(0, 0, 0, 0.55);
      }

      .vault-sidebar.mobile-open {
        transform: translate3d(0, 0, 0);
        pointer-events: auto;
      }

      .vault-sidebar.collapsed .vault-sidebar-welcome,
      .vault-sidebar.collapsed .vault-brand-copy,
      .vault-sidebar.collapsed .vault-nav-label,
      .vault-sidebar.collapsed .vault-filter-group,
      .vault-sidebar.collapsed .vault-sidebar-count span,
      .vault-sidebar.collapsed .vault-profile-copy,
      .vault-sidebar.collapsed .vault-sidebar-upgrade-copy {
        display: revert;
      }

      .vault-sidebar.collapsed .vault-sidebar-brand {
        flex-direction: row;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
        padding: 2px 4px 8px;
      }

      .vault-sidebar.collapsed .vault-brand-lockup {
        justify-content: flex-start;
      }

      .vault-sidebar.collapsed .vault-brand-copy,
      .vault-sidebar.collapsed .vault-filter-group,
      .vault-sidebar.collapsed .vault-profile-copy,
      .vault-sidebar.collapsed .vault-sidebar-upgrade-copy {
        display: grid;
      }

      .vault-sidebar.collapsed .vault-nav-button {
        display: grid;
        grid-template-columns: auto minmax(0, 1fr) auto;
        justify-items: stretch;
        padding-inline: 10px;
      }

      .vault-sidebar.collapsed .vault-nav-button strong {
        position: static;
      }

      .vault-sidebar.collapsed .vault-sidebar-actions {
        grid-template-columns: repeat(4, minmax(0, 1fr));
      }

      .vault-sidebar.collapsed .vault-sidebar-actions.has-sign-out {
        grid-template-columns: repeat(5, minmax(0, 1fr));
      }

      .vault-sidebar.collapsed .vault-sidebar-meta {
        flex-direction: row;
      }

      .vault-panel-slot {
        top: 10px;
        right: 10px;
        bottom: 10px;
        width: min(420px, calc(100vw - 20px));
        max-height: calc(100dvh - 20px);
      }

      .vault-panel-slot.open {
        width: min(420px, calc(100vw - 20px));
      }

      .vault-panel-slot .library-side-panel {
        width: 100%;
        min-width: 0;
        flex: 1 1 auto;
        height: 100%;
        max-height: none;
        border-radius: 24px;
        opacity: 1;
        transform: none;
        transition: none;
        will-change: auto;
      }

      .mobile-sidebar-toggle,
      .sidebar-close {
        display: grid;
      }

      .sidebar-toggle {
        display: none;
      }

      .library-toolbar {
        display: grid;
        grid-template-columns: auto minmax(0, 1fr) auto;
        align-items: center;
      }
      .library-heading-row {
        align-items: stretch;
        flex-direction: column;
      }

      .library-add-button {
        width: 100%;
      }

      .library-heading-row > div:first-child,
      .library-view-controls {
        justify-content: space-between;
      }

      .sort-picker {
        min-width: 0;
        flex: 1;
      }

      .sort-trigger {
        width: 100%;
        min-width: 0;
      }

      .sort-menu {
        right: auto;
        left: 0;
        width: min(276px, calc(100vw - 52px));
        transform-origin: top left;
      }

      .library-account-grid,
      .library-add-panel {
        grid-template-columns: 1fr;
      }

      .list-layout .library-card-main {
        grid-template-columns: 1fr;
        gap: 8px;
      }

      .list-layout .library-card-footer {
        display: flex;
        justify-content: flex-start;
        justify-items: start;
        align-items: center;
        gap: 10px;
        padding-right: 0;
      }

      .add-panel-header,
      .library-add-panel .mini-linked,
      .library-add-panel .add-panel-footer {
        grid-column: auto;
      }

      .add-panel-footer {
        grid-template-columns: 1fr;
        gap: 8px;
      }

      .add-panel-footer .security-note {
        display: none;
      }

      .add-panel-footer .primary {
        width: 100%;
      }

      .settings-page-header,
      .settings-section-heading,
      .current-pin-panel,
      .session-row {
        align-items: stretch;
        flex-direction: column;
      }

      .settings-page-header {
        padding: 24px 20px;
      }

      .settings-security-badge,
      .encrypted-label {
        align-self: flex-start;
      }

      .settings-profile-summary {
        border-right: 0;
        border-bottom: 1px solid var(--border);
        padding: 24px 20px;
      }

      .settings-content {
        padding: 0 20px;
      }

      .settings-section {
        padding: 24px 0;
      }

      .settings-picture-actions,
      .settings-action-row,
      .settings-data-actions,
      .session-actions {
        align-items: stretch;
        flex-direction: column;
      }

      .settings-action-row > *,
      .settings-picture-actions > *,
      .session-actions > * {
        width: 100%;
      }

      .current-pin-panel > div {
        grid-template-columns: 1fr;
      }

      .current-pin-panel small {
        grid-column: auto;
      }

      .linked-row,
      .link-row,
      .linked-form,
      .linked-editor-row,
      .link-editor-row {
        grid-template-columns: 1fr;
      }

      .library-add-panel .linked-account-form,
      .library-add-panel .quick-link-form {
        grid-template-columns: 1fr;
        max-width: none;
      }

      .library-add-panel .compact-submit-button {
        width: fit-content;
        max-width: 100%;
      }

      .account-section-header,
      .account-section-editor-heading {
        align-items: stretch;
        grid-template-columns: 1fr;
      }

      .account-section-editor-heading {
        display: grid;
      }

      .section-manage-button {
        width: 100%;
      }

      .saved-account-grid {
        grid-template-columns: 1fr;
      }

      .linked-remove-button,
      .link-editor-actions,
      .compact-actions {
        width: 100%;
      }

      .link-editor-actions > *,
      .compact-actions > * {
        flex: 1;
      }

      .details {
        min-height: auto;
      }
    }

    @media (prefers-reduced-motion: reduce) {
      .favorite-toggle,
      .favorite-star,
      .vault-action,
      .vault-action-icon,
      .theme-toggle,
      .google-login,
      .platform-trigger,
      .platform-chevron,
      .platform-option,
      .sort-trigger,
      .sort-chevron,
      .sort-menu button,
      .library-account-card,
      .vault-panel-slot,
      .vault-panel-slot .library-side-panel {
        transition-duration: 0.01ms;
      }

      .vault-panel-slot,
      .vault-panel-slot .library-side-panel {
        will-change: auto;
      }

      .platform-menu,
      .sort-menu {
        animation: none;
      }

      .auth-security-icon,
      .auth-ambient-glow {
        animation: none;
      }

    }
  
  }
</style>
