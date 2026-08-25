<div class="typing-row" role="status" aria-label="Marcel is typing">
  <img class="typing-avatar" src="/marcel-guide.webp" alt="" width="24" height="24" />
  <div class="typing-bubble"><i></i><i></i><i></i></div>
</div>

<style>
  .typing-row { display: flex; align-items: flex-end; gap: 8px; }
  .typing-avatar {
    height: 24px;
    width: 24px;
    border: 1px solid var(--chat-line);
    border-radius: 50%;
    object-fit: cover;
  }
  .typing-bubble {
    display: flex;
    width: fit-content;
    align-items: center;
    gap: 4px;
    border: 1px solid var(--chat-line);
    border-radius: 13px 13px 13px 5px;
    background: var(--chat-assistant-bubble);
    padding: 11px 12px;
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
