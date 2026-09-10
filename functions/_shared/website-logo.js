const HTML_MAX_BYTES = 512 * 1024;
const IMAGE_MAX_BYTES = 256 * 1024;
const FETCH_TIMEOUT_MS = 8000;
const MAX_REDIRECTS = 3;

const ICON_REL_ORDER = ['icon', 'shortcut icon', 'apple-touch-icon', 'manifest', 'favicon.ico', 'favicon-service'];

export const FAVICON_SERVICE_TEMPLATE = 'https://www.google.com/s2/favicons?domain={host}&sz=128';

export function websiteOriginFromUrl(raw) {
  const trimmed = String(raw || '').trim();
  if (!trimmed) {
    return { ok: false, code: 'invalid_url', error: 'Enter a website URL.' };
  }

  let parsed;
  try {
    parsed = new URL(/^[a-z][a-z0-9+.-]*:/i.test(trimmed) ? trimmed : `https://${trimmed}`);
  } catch {
    return { ok: false, code: 'invalid_url', error: 'Enter a valid website URL.' };
  }

  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    return { ok: false, code: 'invalid_url', error: 'Only http and https website URLs are allowed.' };
  }

  const blocked = blockedHostReason(parsed.hostname);
  if (blocked) return blocked;

  const host = canonicalHost(parsed.hostname);
  if (!host) {
    return { ok: false, code: 'invalid_url', error: 'Enter a valid website URL.' };
  }

  return {
    ok: true,
    host,
    origin: `${parsed.protocol}//${host}`,
    href: parsed.href
  };
}

export function canonicalHost(hostname) {
  return String(hostname || '')
    .trim()
    .toLowerCase()
    .replace(/\.$/, '')
    .replace(/^www\./, '');
}

export function blockedHostReason(hostname) {
  const host = String(hostname || '')
    .trim()
    .toLowerCase()
    .replace(/^\[|\]$/g, '')
    .replace(/\.$/, '');

  if (!host) {
    return { ok: false, code: 'blocked_host', error: 'That website address is not allowed.' };
  }
  if (
    host === 'localhost' ||
    host.endsWith('.localhost') ||
    host.endsWith('.local') ||
    host.endsWith('.internal') ||
    host.endsWith('.lan') ||
    host === 'metadata.google.internal'
  ) {
    return { ok: false, code: 'blocked_host', error: 'That website address is not allowed.' };
  }

  if (host.includes(':')) {
    if (isPrivateIPv6(host)) {
      return { ok: false, code: 'blocked_host', error: 'That website address is not allowed.' };
    }
    return null;
  }

  if (/^\d{1,3}(?:\.\d{1,3}){3}$/.test(host) && isPrivateIPv4(host)) {
    return { ok: false, code: 'blocked_host', error: 'That website address is not allowed.' };
  }

  return null;
}

export function isPrivateIPv4(host) {
  const parts = String(host || '')
    .split('.')
    .map((part) => Number(part));
  if (parts.length !== 4 || parts.some((part) => !Number.isInteger(part) || part < 0 || part > 255)) {
    return true;
  }
  const [a, b] = parts;
  if (a === 0 || a === 10 || a === 127) return true;
  if (a === 169 && b === 254) return true;
  if (a === 172 && b >= 16 && b <= 31) return true;
  if (a === 192 && b === 168) return true;
  if (a === 100 && b >= 64 && b <= 127) return true;
  if (a === 198 && (b === 18 || b === 19)) return true;
  return false;
}

export function isPrivateIPv6(host) {
  const value = String(host || '').toLowerCase();
  if (value === '::' || value === '::1') return true;
  if (value.startsWith('fe80:') || value.startsWith('fc') || value.startsWith('fd')) return true;
  const mapped = value.match(/^::ffff:(\d{1,3}(?:\.\d{1,3}){3})$/);
  if (mapped) return isPrivateIPv4(mapped[1]);
  return false;
}

export function parseIconCandidates(html, baseOrigin) {
  const candidates = [];
  const seen = new Set();
  const source = String(html || '');
  const linkRe = /<link\b([^>]*?)\/?>/gi;
  let match;

  while ((match = linkRe.exec(source))) {
    const attrs = parseTagAttrs(match[1] || '');
    const relKind = iconRelKind(attrs.rel);
    if (!relKind) continue;
    const href = String(attrs.href || '').trim();
    if (!href) continue;
    const absolute = resolveAgainstOrigin(href, baseOrigin);
    if (!absolute || seen.has(`${relKind}:${absolute}`)) continue;
    seen.add(`${relKind}:${absolute}`);
    candidates.push({
      href: absolute,
      kind: relKind,
      type: String(attrs.type || '').toLowerCase(),
      size: parseIconSize(attrs.sizes) || (/\.svg($|\?)/i.test(absolute) || String(attrs.type || '').toLowerCase().includes('svg') ? 256 : 0)
    });
  }

  return candidates;
}

export function parseManifestIcons(manifest, baseOrigin) {
  const icons = Array.isArray(manifest?.icons) ? manifest.icons : [];
  return icons
    .map((icon) => {
      const href = resolveAgainstOrigin(icon?.src, baseOrigin);
      if (!href) return null;
      return {
        href,
        kind: 'manifest',
        type: String(icon?.type || '').toLowerCase(),
        size: parseIconSize(icon?.sizes)
      };
    })
    .filter(Boolean);
}

export function rankIconCandidates(candidates) {
  return [...candidates].sort((left, right) => scoreIcon(right) - scoreIcon(left));
}

export function faviconIcoCandidate(origin) {
  return {
    href: `${origin}/favicon.ico`,
    kind: 'favicon.ico',
    type: 'image/x-icon',
    size: 32
  };
}

export function faviconServiceCandidate(host) {
  return {
    href: FAVICON_SERVICE_TEMPLATE.replace('{host}', encodeURIComponent(host)),
    kind: 'favicon-service',
    type: 'image/png',
    size: 128
  };
}

export function sniffImageType(bytes, contentType = '') {
  const type = String(contentType || '').split(';')[0].trim().toLowerCase();
  if (type.includes('text/html') || type.includes('text/plain')) return '';
  if (bytes?.byteLength >= 8 && bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47) {
    return 'image/png';
  }
  if (bytes?.byteLength >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) {
    return 'image/jpeg';
  }
  if (
    bytes?.byteLength >= 12 &&
    bytes[0] === 0x52 &&
    bytes[1] === 0x49 &&
    bytes[8] === 0x57 &&
    bytes[9] === 0x45 &&
    bytes[10] === 0x42 &&
    bytes[11] === 0x50
  ) {
    return 'image/webp';
  }
  if (bytes?.byteLength >= 4 && bytes[0] === 0x00 && bytes[1] === 0x00 && bytes[2] === 0x01 && bytes[3] === 0x00) {
    return 'image/x-icon';
  }
  const head = new TextDecoder().decode(bytes?.slice?.(0, 180) || new Uint8Array()).trim().toLowerCase();
  if (head.startsWith('<svg') || (head.startsWith('<?xml') && head.includes('<svg'))) return 'image/svg+xml';
  if (type.startsWith('image/svg')) return 'image/svg+xml';
  if (type.startsWith('image/')) return type;
  return '';
}

export async function discoverWebsiteLogo(rawUrl, { fetchImpl = fetch } = {}) {
  const parsed = websiteOriginFromUrl(rawUrl);
  if (!parsed.ok) return parsed;

  const { origin, host } = parsed;
  const htmlResult = await fetchLimited(fetchImpl, origin + '/', {
    accept: 'text/html,application/xhtml+xml',
    maxBytes: HTML_MAX_BYTES,
    allowHtml: true
  });

  const candidates = [];
  if (htmlResult.ok && htmlResult.text) {
    const fromHtml = parseIconCandidates(htmlResult.text, origin);
    candidates.push(...fromHtml.filter((item) => item.kind !== 'manifest'));
    const manifestLink = fromHtml.find((item) => item.kind === 'manifest');
    if (manifestLink) {
      const manifestResult = await fetchLimited(fetchImpl, manifestLink.href, {
        accept: 'application/manifest+json,application/json,text/plain,*/*;q=0.1',
        maxBytes: HTML_MAX_BYTES,
        allowJson: true
      });
      if (manifestResult.ok && manifestResult.json) {
        candidates.push(...parseManifestIcons(manifestResult.json, origin));
      }
    }
  }

  candidates.push(faviconIcoCandidate(origin));
  const ranked = rankIconCandidates(candidates);

  for (const candidate of ranked) {
    const image = await fetchLimited(fetchImpl, candidate.href, {
      accept: 'image/avif,image/webp,image/svg+xml,image/png,image/x-icon,image/*,*/*;q=0.1',
      maxBytes: IMAGE_MAX_BYTES
    });
    if (!image.ok) continue;
    const sniffed = sniffImageType(image.bytes, image.contentType);
    if (!sniffed) continue;
    return {
      ok: true,
      origin,
      host,
      logoUrl: candidate.href,
      source: candidate.kind,
      contentType: sniffed
    };
  }

  const fallback = faviconServiceCandidate(host);
  const service = await fetchLimited(fetchImpl, fallback.href, {
    accept: 'image/png,image/*,*/*;q=0.1',
    maxBytes: IMAGE_MAX_BYTES
  });
  if (service.ok && sniffImageType(service.bytes, service.contentType)) {
    return {
      ok: true,
      origin,
      host,
      logoUrl: fallback.href,
      source: 'favicon-service',
      contentType: sniffImageType(service.bytes, service.contentType)
    };
  }

  return {
    ok: true,
    origin,
    host,
    logoUrl: '',
    source: '',
    contentType: ''
  };
}

function scoreIcon(candidate) {
  const kindIndex = ICON_REL_ORDER.indexOf(candidate.kind);
  const kindScore = kindIndex === -1 ? 0 : (ICON_REL_ORDER.length - kindIndex) * 8;
  const type = String(candidate.type || '').toLowerCase();
  const href = String(candidate.href || '').toLowerCase();
  let formatScore = 0;
  if (type.includes('svg') || href.endsWith('.svg')) formatScore = 28;
  else if (type.includes('png') || href.endsWith('.png')) formatScore = 22;
  else if (type.includes('webp') || href.endsWith('.webp')) formatScore = 18;
  else if (type.includes('icon') || href.endsWith('.ico')) formatScore = 8;
  const sizeScore = Math.min(Number(candidate.size) || 0, 512) * 2;
  return sizeScore + formatScore + kindScore;
}

function iconRelKind(rel) {
  const tokens = String(rel || '')
    .toLowerCase()
    .split(/[\s]+/)
    .filter(Boolean);
  if (!tokens.length) return '';
  if (tokens.includes('manifest')) return 'manifest';
  if (tokens.includes('apple-touch-icon') || tokens.includes('apple-touch-icon-precomposed')) {
    return 'apple-touch-icon';
  }
  if (tokens.includes('shortcut') && tokens.includes('icon')) return 'shortcut icon';
  if (tokens.includes('icon')) return 'icon';
  return '';
}

function parseTagAttrs(raw) {
  const attrs = {};
  const attrRe = /([^\s=]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'>]+)))?/gi;
  let match;
  while ((match = attrRe.exec(String(raw || '')))) {
    attrs[match[1].toLowerCase()] = match[2] ?? match[3] ?? match[4] ?? '';
  }
  return attrs;
}

function parseIconSize(sizes) {
  const text = String(sizes || '').toLowerCase().trim();
  if (!text || text === 'any') return 256;
  const parts = text
    .split(/\s+/)
    .map((part) => {
      const match = part.match(/(\d+)\s*x\s*(\d+)/i);
      if (!match) return 0;
      const width = Number(match[1]);
      const height = Number(match[2]);
      if (!width || !height) return 0;
      return width === height ? width : Math.min(width, height) * 0.8;
    })
    .filter(Boolean);
  return parts.length ? Math.max(...parts) : 0;
}

function resolveAgainstOrigin(href, origin) {
  const value = String(href || '').trim();
  if (!value || value.startsWith('data:') || value.startsWith('javascript:')) return '';
  try {
    const resolved = new URL(value, `${origin}/`);
    if (resolved.protocol !== 'http:' && resolved.protocol !== 'https:') return '';
    if (blockedHostReason(resolved.hostname)) return '';
    return resolved.href;
  } catch {
    return '';
  }
}

async function fetchLimited(
  fetchImpl,
  url,
  { accept = '*/*', maxBytes = IMAGE_MAX_BYTES, allowHtml = false, allowJson = false } = {}
) {
  const parsed = websiteOriginFromUrl(url);
  if (!parsed.ok) return parsed;

  let current = parsed.href;
  for (let hop = 0; hop <= MAX_REDIRECTS; hop += 1) {
    const target = websiteOriginFromUrl(current);
    if (!target.ok) return target;

    let response;
    try {
      response = await fetchImpl(target.href, {
        method: 'GET',
        redirect: 'manual',
        headers: {
          Accept: accept,
          'User-Agent': 'LoginScoutLogoBot/1.0'
        },
        signal: AbortSignal.timeout(FETCH_TIMEOUT_MS)
      });
    } catch {
      return { ok: false, code: 'fetch_failed', error: 'Could not reach that website.' };
    }

    if ([301, 302, 303, 307, 308].includes(response.status)) {
      if (hop === MAX_REDIRECTS) {
        return { ok: false, code: 'too_many_redirects', error: 'That website redirected too many times.' };
      }
      const location = response.headers.get('location');
      if (!location) return { ok: false, code: 'fetch_failed', error: 'Could not follow that website redirect.' };
      const next = resolveAgainstOrigin(location, target.origin);
      if (!next) return { ok: false, code: 'blocked_host', error: 'That website address is not allowed.' };
      current = next;
      continue;
    }

    if (!response.ok) {
      return { ok: false, code: 'fetch_failed', error: `Website returned ${response.status}.` };
    }

    const contentType = String(response.headers.get('content-type') || '').toLowerCase();
    if (allowJson) {
      const bytes = await readLimitedBytes(response, maxBytes);
      if (!bytes) return { ok: false, code: 'too_large', error: 'That website response was too large.' };
      try {
        return { ok: true, json: JSON.parse(new TextDecoder().decode(bytes)), contentType, bytes };
      } catch {
        if (contentType.includes('json') || contentType.includes('manifest')) {
          return { ok: false, code: 'invalid_manifest', error: 'That website manifest was invalid.' };
        }
        return { ok: false, code: 'invalid_manifest', error: 'That website manifest was invalid.' };
      }
    }

    if (allowHtml && (contentType.includes('html') || contentType.includes('xml') || !contentType)) {
      const bytes = await readLimitedBytes(response, maxBytes);
      if (!bytes) return { ok: false, code: 'too_large', error: 'That website response was too large.' };
      return { ok: true, text: new TextDecoder().decode(bytes), contentType, bytes };
    }

    if (!allowHtml && !allowJson && contentType && !contentType.startsWith('image/') && !contentType.includes('octet-stream')) {
      return { ok: false, code: 'unexpected_type', error: 'That URL was not an image.' };
    }

    const bytes = await readLimitedBytes(response, maxBytes);
    if (!bytes) return { ok: false, code: 'too_large', error: 'That website response was too large.' };
    return { ok: true, bytes, contentType };
  }

  return { ok: false, code: 'too_many_redirects', error: 'That website redirected too many times.' };
}

async function readLimitedBytes(response, maxBytes) {
  if (!response.body || typeof response.body.getReader !== 'function') {
    const buffer = await response.arrayBuffer();
    if (buffer.byteLength > maxBytes) return null;
    return new Uint8Array(buffer);
  }

  const reader = response.body.getReader();
  const chunks = [];
  let total = 0;
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    total += value.byteLength;
    if (total > maxBytes) {
      try {
        await reader.cancel();
      } catch {
        // Ignore cancel failures.
      }
      return null;
    }
    chunks.push(value);
  }
  const out = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) {
    out.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return out;
}
