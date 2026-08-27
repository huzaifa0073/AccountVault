<script>
  import { breadcrumbJsonLd } from '$lib/seo.js';

  /** @type {{ href: string, name: string }[]} */
  export let items = [];

  $: jsonLd = items.length ? breadcrumbJsonLd(items) : null;
  $: jsonLdHtml = jsonLd
    ? `<script type="application/ld+json">${JSON.stringify(jsonLd).replace(/</g, '\\u003c')}<\/script>`
    : '';
</script>

<svelte:head>
  {@html jsonLdHtml}
</svelte:head>

{#if items.length}
  <nav class="mx-auto max-w-6xl px-5 pt-6" aria-label="Breadcrumb">
    <ol class="flex flex-wrap items-center gap-1.5 text-[13px] text-mute">
      {#each items as item, i}
        <li class="inline-flex items-center gap-1.5">
          {#if i > 0}
            <span aria-hidden="true">/</span>
          {/if}
          {#if i === items.length - 1}
            <span class="text-ink-2" aria-current="page">{item.name}</span>
          {:else}
            <a class="transition-colors hover:text-ink" href={item.href}>{item.name}</a>
          {/if}
        </li>
      {/each}
    </ol>
  </nav>
{/if}
