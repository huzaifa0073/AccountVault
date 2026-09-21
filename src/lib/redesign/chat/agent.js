const fallbackSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" role="img" aria-hidden="true"><rect width="64" height="64" rx="32" fill="#173324"/><text x="32" y="42" text-anchor="middle" font-family="ui-sans-serif,system-ui,sans-serif" font-size="28" font-weight="700" fill="#e7f6ea">L</text></svg>`;

/** Shared live-chat agent identity used by the widget UI and greeting copy. */
export const CHAT_AGENT = Object.freeze({
  name: 'Lilly',
  title: 'LoginScout Agent',
  initials: 'L',
  avatar: '/lilly-avatar.jpg',
  fallbackSrc: `data:image/svg+xml;charset=utf-8,${encodeURIComponent(fallbackSvg)}`,
  openLabel: 'Open Lilly, the automated LoginScout guide',
  launcherLabel: 'Ask Lilly',
  typingLabel: 'Lilly is typing',
  greeting: "Hey! Welcome to LoginScout. I'm Lilly, and I'm here to help you find what you need."
});
