<script>
  import { CHAT_AGENT } from './agent.js';

  export let size = 34;
  /** Header/teaser uses the accent ring; message bubbles stay simpler. */
  export let tone = 'message';
  export let visible = true;

  let failed = false;
  $: src = failed ? CHAT_AGENT.fallbackSrc : CHAT_AGENT.avatar;
</script>

<img
  class="chat-agent-avatar {tone} {visible ? '' : 'is-hidden'}"
  {src}
  alt=""
  width={size}
  height={size}
  style="width:var(--chat-avatar-size, {size}px);height:var(--chat-avatar-size, {size}px)"
  on:error={() => {
    if (!failed) failed = true;
  }}
/>

<style>
  .chat-agent-avatar {
    flex: 0 0 auto;
    border: 1px solid var(--chat-line);
    border-radius: 50%;
    object-fit: cover;
    background: var(--chat-avatar, var(--color-paper-3));
  }

  .chat-agent-avatar.ring {
    border-color: var(--chat-accent-line);
    box-shadow: 0 0 0 2px var(--chat-accent-soft);
  }

  .chat-agent-avatar.launcher {
    pointer-events: none;
    border: 1.5px solid var(--chat-launcher-avatar-border, color-mix(in oklab, var(--color-paper) 72%, #16331f));
    box-shadow: 0 0 0 1px var(--chat-launcher-avatar-ring, color-mix(in oklab, var(--color-paper) 30%, transparent));
  }

  .is-hidden {
    visibility: hidden;
  }
</style>
