<script>
  import { onDestroy } from 'svelte';

  export let html = '';
  export let text = '';

  let frame;
  let lastHtml = '';
  let srcdoc = '';
  let resizeTimer = null;
  let showRemoteImages = false;
  let remoteCount = 0;

  let sourceHtml = '';

  $: plainParagraphs = formatPlainParagraphs(text);
  $: remoteCount = countRemoteImages(html);
  $: if (html !== sourceHtml) {
    sourceHtml = html;
    showRemoteImages = false;
  }
  $: syncSrcdoc(showRemoteImages ? revealRemoteImages(html) : html);

  onDestroy(() => {
    if (resizeTimer) window.clearTimeout(resizeTimer);
  });

  function countRemoteImages(value) {
    return (String(value || '').match(/data-hidden-image=/g) || []).length;
  }

  function revealRemoteImages(value) {
    return String(value || '').replace(
      /<img\b([^>]*?)\/?>/gi,
      (tag, attrs) => {
        const remote = attrs.match(/data-remote-src\s*=\s*"([^"]*)"/i)?.[1];
        if (!remote) return tag;
        const src = remote.replace(/&amp;/g, '&').replace(/&quot;/g, '"');
        if (!/^https?:\/\//i.test(src)) return tag;
        return `<img src="${src.replace(/"/g, '')}" alt="" />`;
      }
    );
  }

  function syncSrcdoc(value) {
    const next = String(value || '');
    if (next === lastHtml) return;
    lastHtml = next;
    srcdoc = next ? wrapEmailHtml(next) : '';
  }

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
    return normalized
      .split(/\n{2,}/)
      .map((block) => block.trim())
      .filter(Boolean);
  }

  function resizeFrame() {
    if (!frame) return;
    if (resizeTimer) window.clearTimeout(resizeTimer);
    resizeTimer = window.setTimeout(() => {
      try {
        const doc = frame.contentDocument;
        if (!doc?.body) {
          frame.style.height = '320px';
          return;
        }
        const next = Math.min(
          Math.max(doc.body.scrollHeight || doc.documentElement?.scrollHeight || 200, 200) + 12,
          1200
        );
        const current = Number.parseInt(frame.style.height || '0', 10) || 0;
        if (Math.abs(current - next) < 8) return;
        frame.style.height = `${next}px`;
      } catch {
        frame.style.height = '320px';
      }
    }, 40);
  }
</script>

{#if remoteCount && !showRemoteImages}
  <div class="temp-mail-remote">
    <p>Remote images hidden for privacy.</p>
    <button type="button" on:click={() => (showRemoteImages = true)}>Load images</button>
  </div>
{/if}

{#if srcdoc}
  <iframe
    class="temp-mail-html-frame"
    title="Email content"
    sandbox="allow-same-origin allow-popups allow-popups-to-escape-sandbox"
    referrerpolicy="no-referrer"
    bind:this={frame}
    {srcdoc}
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

<style>
  .temp-mail-remote {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    margin: 0;
    padding: 10px 14px;
    border-bottom: 1px solid #e5e7eb;
    background: #f8fafc;
    color: #374151;
    font-size: 13px;
  }

  .temp-mail-remote p {
    margin: 0;
  }

  .temp-mail-remote button {
    border: 1px solid #d1d5db;
    border-radius: 999px;
    background: #fff;
    padding: 6px 12px;
    font-size: 12px;
    font-weight: 600;
    cursor: pointer;
  }

  .temp-mail-html-frame {
    display: block;
    width: 100%;
    min-height: 220px;
    max-height: 1200px;
    border: 0;
    background: #ffffff;
  }

  .temp-mail-plain-body {
    display: grid;
    gap: 10px;
    padding: 16px 18px 20px;
    color: #111827;
    font-size: 0.88rem;
    line-height: 1.55;
  }

  .temp-mail-plain-body p {
    margin: 0;
    white-space: pre-wrap;
    word-break: break-word;
  }

  .temp-mail-page-empty {
    margin: 0;
    padding: 16px 18px;
    color: #6b7280;
    font-size: 0.88rem;
  }
</style>
