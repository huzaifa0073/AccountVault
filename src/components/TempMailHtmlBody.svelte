<script>
  import { onDestroy } from 'svelte';

  export let html = '';
  export let text = '';

  let frame;
  let resizeObserver;

  $: srcdoc = html ? wrapEmailHtml(html) : '';
  $: plainParagraphs = formatPlainParagraphs(text);
  $: if (frame && srcdoc) queueMicrotask(() => resizeFrame());

  onDestroy(() => {
    resizeObserver?.disconnect?.();
    resizeObserver = null;
  });

  function wrapEmailHtml(value) {
    const safe = String(value || '');
    return `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <base target="_blank" />
  <style>
    :root { color-scheme: light; }
    html, body {
      margin: 0;
      padding: 0;
      background: #ffffff;
      color: #111827;
    }
    body {
      padding: 16px 18px 20px;
      font: 14px/1.55 -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
      word-break: break-word;
      overflow-wrap: anywhere;
    }
    img, svg, video {
      max-width: 100%;
      height: auto;
    }
    table {
      max-width: 100% !important;
    }
    a {
      color: #2563eb;
    }
    pre, code {
      white-space: pre-wrap;
      word-break: break-word;
      font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
      font-size: 0.92em;
    }
  </style>
</head>
<body>${safe}</body>
</html>`;
  }

  function formatPlainParagraphs(value) {
    const normalized = String(value || '')
      .replace(/\r\n/g, '\n')
      .trim();
    if (!normalized) return [];
    return normalized.split(/\n{2,}/).map((block) => block.trim()).filter(Boolean);
  }

  function resizeFrame() {
    if (!frame) return;
    try {
      const doc = frame.contentDocument;
      const height = Math.max(doc?.body?.scrollHeight || 0, doc?.documentElement?.scrollHeight || 0, 200);
      frame.style.height = `${Math.min(Math.max(height + 8, 200), 1400)}px`;

      resizeObserver?.disconnect?.();
      if (doc?.body && typeof ResizeObserver === 'function') {
        resizeObserver = new ResizeObserver(() => {
          const next = Math.max(doc.body.scrollHeight || 0, doc.documentElement?.scrollHeight || 0, 200);
          frame.style.height = `${Math.min(Math.max(next + 8, 200), 1400)}px`;
        });
        resizeObserver.observe(doc.body);
      }
    } catch {
      frame.style.height = '320px';
    }
  }
</script>

{#if html}
  <iframe
    class="temp-mail-html-frame"
    title="Email content"
    sandbox="allow-same-origin allow-popups allow-popups-to-escape-sandbox"
    referrerpolicy="no-referrer"
    bind:this={frame}
    srcdoc={srcdoc}
    on:load={resizeFrame}
  ></iframe>
{:else if plainParagraphs.length}
  <div class="temp-mail-plain-body">
    {#each plainParagraphs as paragraph}
      <p>{paragraph}</p>
    {/each}
  </div>
{:else}
  <p class="temp-mail-page-empty">No message text.</p>
{/if}
