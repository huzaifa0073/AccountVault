import { builtinAccountLogo } from './catalog.js';
import { websiteOriginFromUrl } from '../../functions/_shared/website-logo.js';

export { websiteOriginFromUrl, builtinAccountLogo };

/**
 * Website URL to keep when the platform changes. A URL left over from the
 * previous platform (saved or auto-filled) is cleared so it cannot go stale;
 * a URL the user typed in this form session is kept.
 */
export function websiteUrlOnPlatformChange(currentPlatform, nextPlatform, currentUrl, { manual = false } = {}) {
  if (currentPlatform === nextPlatform || manual) return currentUrl;
  return '';
}

export function websiteUrlFromAccount(account) {
  const direct = String(account?.websiteUrl || '').trim();
  if (direct) return direct;

  const links = Array.isArray(account?.links) ? account.links : [];
  const labeled = links.find((link) => /website/i.test(String(link?.label || link?.type || '')));
  if (labeled?.url) return String(labeled.url).trim();

  const http = links.find((link) => /^https?:\/\//i.test(String(link?.url || '')));
  return String(http?.url || '').trim();
}

export function hasUsableAccountLogo(account) {
  const icon = String(account?.iconUrl || account?.logo || '').trim();
  if (!icon) return false;
  if (icon.startsWith('data:')) return true;
  if (icon.startsWith('/')) return true;
  if (/^https?:\/\//i.test(icon)) return true;
  return false;
}

export function accountNeedsWebsiteLogo(account) {
  if (account?.logoManual) return false;
  const name = account?.gameName || account?.platform || account?.title || '';
  if (builtinAccountLogo(name)) return false;
  if (hasUsableAccountLogo(account)) return false;
  return Boolean(websiteOriginFromUrl(websiteUrlFromAccount(account)).ok);
}

export function accountNeedsBuiltinLogo(account) {
  if (account?.logoManual) return false;
  if (hasUsableAccountLogo(account)) return false;
  return Boolean(builtinAccountLogo(account?.gameName || account?.platform || account?.title || ''));
}

export function linksWithWebsiteUrl(links, websiteUrl, makeId = () => crypto.randomUUID()) {
  const url = String(websiteUrl || '').trim();
  const current = Array.isArray(links) ? [...links] : [];
  if (!url) return current;

  const match = current.find(
    (link) =>
      /website/i.test(String(link?.label || link?.type || '')) ||
      String(link?.url || '').trim() === url
  );
  if (match) {
    return current.map((link) => (link === match ? { ...link, url } : link));
  }
  return [{ id: makeId(), label: 'Website link', url }, ...current];
}

export async function requestWebsiteLogo(url, credentials = {}) {
  const parsed = websiteOriginFromUrl(url);
  if (!parsed.ok) return parsed;

  const response = await fetch('/api/logos/website', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    credentials: 'same-origin',
    body: JSON.stringify({ url: parsed.href, ...credentials })
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    return {
      ok: false,
      code: data.code || 'fetch_failed',
      error: data.error || 'Could not find a website logo.'
    };
  }
  return {
    ok: true,
    origin: data.origin,
    host: data.host,
    logoUrl: data.logoUrl || '',
    source: data.source || ''
  };
}
