<script>
  import ChatAvatar from './ChatAvatar.svelte';
  import { CHAT_AGENT } from './agent.js';
</script>

<div class="typing-row" role="status" aria-label={CHAT_AGENT.typingLabel}>
  <ChatAvatar size={24} />
  <div class="typing-bubble">
    <span class="typing-copy">Lilly is typing</span>
    <span class="typing-dots" aria-hidden="true"><i></i><i></i><i></i></span>
  </div>
</div>

<style>
  .typing-row { display: flex; align-items: flex-end; gap: 8px; }
  .typing-bubble {
    display: flex;
    width: fit-content;
    align-items: center;
    gap: 7px;
    border: 1px solid var(--chat-line);
    border-radius: 13px 13px 13px 5px;
    background: var(--chat-assistant-bubble);
    padding: 9px 12px;
  }
  .typing-copy {
    color: var(--color-mute);
    font-size: 12px;
    font-weight: 600;
    letter-spacing: 0.01em;
  }
  .typing-dots {
    display: inline-flex;
    align-items: center;
    gap: 4px;
  }
  .typing-bubble i {
    height: 5px;
    width: 5px;
    border-radius: 999px;
    background: var(--color-mute);
    animation: chat-typing 900ms ease-in-out infinite;
  }
  .typing-bubble i:nth-child(2) { animation-delay: 120ms; }
  .typing-bubble i:nth-child(3) { animation-delay: 240ms; }
  @keyframes chat-typing {
    0%, 100% { transform: translateY(0); opacity: 0.42; }
    50% { transform: translateY(-2px); opacity: 1; }
  }
  @media (prefers-reduced-motion: reduce) { .typing-bubble i { animation: none; } }
</style>
