/**
 * Map the current path to the chat agent's help zone without resetting the conversation.
 * Homepage keeps a separate in-page observer for pricing / closing sections.
 */
export function zoneFromPath(pathname) {
  const path = String(pathname || '/').replace(/\/+$/, '') || '/';

  if (path === '/') return 'home';
  if (path.startsWith('/pricing')) return 'pricing';
  if (
    path.startsWith('/features') ||
    path.startsWith('/how-it-works') ||
    path.startsWith('/gaming-password-manager') ||
    path.startsWith('/account-storage') ||
    path.startsWith('/temporary-email') ||
    path.startsWith('/authenticator')
  ) {
    return 'features';
  }
  if (path.startsWith('/login') || path.startsWith('/signup') || path.startsWith('/redesign/login') || path.startsWith('/redesign/signup')) {
    return 'auth';
  }
  if (path.startsWith('/onboarding') || path.startsWith('/redesign/onboarding')) return 'onboarding';
  if (path.startsWith('/app/settings') || path.startsWith('/redesign/app/settings')) return 'settings';
  if (path === '/app' || path.startsWith('/app/') || path === '/redesign/app' || path.startsWith('/redesign/app/')) {
    return 'dashboard';
  }
  if (
    path.startsWith('/contact') ||
    path.startsWith('/help') ||
    path.startsWith('/about') ||
    path.startsWith('/faq') ||
    path.startsWith('/guides') ||
    path.startsWith('/blog') ||
    path.startsWith('/support')
  ) {
    return 'support';
  }
  return 'default';
}

export const SCROLL_TARGET_ROUTES = {
  pricing: '/pricing',
  'how-it-works': '/how-it-works',
  product: '/features'
};
