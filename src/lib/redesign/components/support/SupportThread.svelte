<script>
  import { formatBytes } from '$lib/support-shared.js';
  import { formatSupportDate } from '$lib/support-client.js';
  import { IconDownload, IconFileText, IconPlayerPlay, IconX } from '../../icons.js';

  /** @type {{ messages?: any[] }} */
  export let ticket = {};
  /** @type {'user' | 'admin'} */
  export let viewer = 'user';

  /** @type {Record<string, boolean>} */
  let playing = {};
  /** @type {null | { url: string, name: string }} */
  let lightbox = null;

  $: messages = ticket?.messages || [];

  function mine(message) {
    return viewer === 'admin' ? message.role === 'admin' : message.role === 'user';
  }

  function closeLightbox() {
    lightbox = null;
  }
</script>

<svelte:window on:keydown={(event) => event.key === 'Escape' && lightbox && closeLightbox()} />

<ol class="grid gap-3" aria-label="Ticket conversation">
  {#each messages as message (message.id)}
    {#if message.role === 'system'}
      <li class="text-center text-[12px] text-mute">
        {message.body} · {formatSupportDate(message.createdAt, { time: true })}
      </li>
    {:else}
      <li class="flex {mine(message) ? 'justify-end' : 'justify-start'}">
        <article
          class="min-w-0 max-w-[min(100%,560px)] rounded-[var(--radius-lg)] border px-3.5 py-3 {mine(message)
            ? 'border-[color-mix(in_oklab,var(--color-accent)_30%,var(--color-line))] bg-[color-mix(in_oklab,var(--color-accent)_9%,var(--color-paper))]'
            : 'border-[var(--color-line)] bg-[var(--color-paper)]'}"
        >
          <header class="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5">
            <span class="min-w-0 truncate text-[12px] font-semibold text-ink">{message.author}</span>
            <time class="shrink-0 text-[11px] text-mute" datetime={message.createdAt}>
              {formatSupportDate(message.createdAt, { time: true })}
            </time>
          </header>
          {#if message.body}
            <p class="mt-1.5 whitespace-pre-wrap break-words text-[14px] leading-relaxed text-ink-2">{message.body}</p>
          {/if}

          {#if message.attachments?.length}
            <div class="mt-2.5 grid gap-2">
              {#each message.attachments as file (file.id)}
                {#if file.kind === 'image'}
                  <button
                    type="button"
                    class="block w-fit max-w-full overflow-hidden rounded-[var(--radius-md)] border border-[var(--color-line)] bg-[var(--color-paper-2)]"
                    aria-label="Open image {file.name}"
                    on:click={() => (lightbox = { url: file.url, name: file.name })}
                  >
                    <img src={file.url} alt={file.name} loading="lazy" class="max-h-[180px] max-w-full object-contain" />
                  </button>
                {:else if file.kind === 'video'}
                  {#if playing[file.id]}
                    <!-- svelte-ignore a11y-media-has-caption -->
                    <video
                      src={file.url}
                      controls
                      playsinline
                      preload="metadata"
                      class="max-h-[360px] w-full rounded-[var(--radius-md)] bg-black"
                    ></video>
                  {:else}
                    <button
                      type="button"
                      class="flex min-w-0 items-center gap-2.5 rounded-[var(--radius-md)] border border-[var(--color-line)] bg-[var(--color-paper-2)] px-3 py-2.5 text-left transition-colors hover:bg-[var(--color-paper-3)]"
                      on:click={() => (playing = { ...playing, [file.id]: true })}
                    >
                      <span class="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-[var(--color-ink)] text-paper">
                        <IconPlayerPlay size={15} stroke={2} />
                      </span>
                      <span class="min-w-0">
                        <span class="block truncate text-[13px] font-medium text-ink">Play video</span>
                        <span class="block truncate text-[12px] text-mute">{file.name} · {formatBytes(file.size)}</span>
                      </span>
                    </button>
                  {/if}
                {:else}
                  <a
                    href={file.url}
                    download={file.name}
                    rel="noopener noreferrer"
                    class="flex min-w-0 items-center gap-2.5 rounded-[var(--radius-md)] border border-[var(--color-line)] bg-[var(--color-paper-2)] px-3 py-2.5 transition-colors hover:bg-[var(--color-paper-3)]"
                  >
                    <IconFileText size={18} stroke={1.7} class="shrink-0 text-mute" />
                    <span class="min-w-0 flex-1">
                      <span class="block truncate text-[13px] font-medium text-ink">{file.name}</span>
                      <span class="block text-[12px] text-mute">{formatBytes(file.size)}</span>
                    </span>
                    <IconDownload size={16} stroke={1.7} class="shrink-0 text-mute" />
                  </a>
                {/if}
              {/each}
            </div>
          {/if}
        </article>
      </li>
    {/if}
  {/each}
</ol>

{#if lightbox}
  <div
    class="fixed inset-0 z-[80] grid place-items-center bg-black/80 p-4"
    role="dialog"
    aria-modal="true"
    aria-label={lightbox.name}
    tabindex="-1"
    on:click|self={closeLightbox}
    on:keydown={(event) => event.key === 'Escape' && closeLightbox()}
  >
    <button
      type="button"
      class="absolute right-3 top-3 grid h-10 w-10 place-items-center rounded-full bg-white/15 text-white hover:bg-white/25"
      aria-label="Close image"
      on:click={closeLightbox}
    >
      <IconX size={18} stroke={2} />
    </button>
    <img src={lightbox.url} alt={lightbox.name} class="max-h-[88dvh] max-w-full rounded-lg object-contain" />
  </div>
{/if}
