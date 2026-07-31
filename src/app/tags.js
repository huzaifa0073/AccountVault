export const MAX_ACCOUNT_TAGS = 3;
export const MAX_TAG_LENGTH = 16;

export function normalizeTag(raw = '') {
  return String(raw || '')
    .trim()
    .replace(/^#+/, '')
    .toLowerCase()
    .replace(/[^a-z0-9_-]+/g, '')
    .slice(0, MAX_TAG_LENGTH);
}

export function parseAccountTags(value = '') {
  const raw = String(value || '').trim();
  if (!raw) return [];

  const parts = /[,;]/.test(raw) ? raw.split(/[,;]+/) : raw.split(/\s+/);
  const tags = [];

  for (const part of parts) {
    const tag = normalizeTag(part);
    if (!tag || tags.includes(tag)) continue;
    tags.push(tag);
    if (tags.length >= MAX_ACCOUNT_TAGS) break;
  }

  return tags;
}

export function serializeAccountTags(tags = []) {
  const list = Array.isArray(tags) ? tags : parseAccountTags(tags);
  return parseAccountTags(list.join(', ')).join(', ');
}

export function formatTagLabel(tag = '') {
  const normalized = normalizeTag(tag);
  return normalized ? `#${normalized}` : '';
}
