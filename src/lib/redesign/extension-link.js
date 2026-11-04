/**
 * Where the browser extension lives. Empty until the Chrome Web Store listing
 * is published; the welcome card then says "coming soon" instead of linking.
 * Fill in the store URL (https://chromewebstore.google.com/detail/...) once Google approves it.
 */
export const EXTENSION_STORE_URL = '';

export function extensionAvailable() {
  return /^https:\/\//.test(EXTENSION_STORE_URL);
}
