export const MAX_ACCOUNT_TAGS = 6;
export const MAX_TAG_LENGTH = 16;

export function normalizeTag(raw = '') {
  return String(raw || '')
    .trim()
    .replace(/^#+/, '')
    .toLowerCase()
    .replace(/[^a-z0-9 _-]+/g, '')
    .replace(/\s+/g, ' ')
    .slice(0, MAX_TAG_LENGTH)
    .trim();
}

export function validateAccountTag(raw, tags = [], max = MAX_ACCOUNT_TAGS) {
  const candidate = String(raw || '').trim();
  if (!candidate) return { tag: '', error: '' };
  if (tags.length >= max) return { tag: '', error: `You can add up to ${max} tags. Remove one first.` };
  if (candidate.length > MAX_TAG_LENGTH) {
    return { tag: '', error: `Keep tags to ${MAX_TAG_LENGTH} characters or fewer.` };
  }
  if (!/^#*[a-z0-9 _-]+$/i.test(candidate)) {
    return { tag: '', error: 'Use letters, numbers, spaces, hyphens, or underscores.' };
  }
  const tag = normalizeTag(candidate);
  if (!tag) return { tag: '', error: 'Enter a tag before adding it.' };
  if (tags.some((existing) => normalizeTag(existing) === tag)) {
    return { tag: '', error: 'That tag is already added.' };
  }
  return { tag, error: '' };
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
  const normalized = [...new Set(list.map(normalizeTag).filter(Boolean))].slice(0, MAX_ACCOUNT_TAGS);
  const serialized = normalized.join(', ');
  // A trailing delimiter distinguishes one multi-word tag from legacy space-separated tags.
  return normalized.length === 1 && normalized[0].includes(' ') ? `${serialized},` : serialized;
}

export function formatTagLabel(tag = '') {
  const normalized = normalizeTag(tag);
  return normalized ? `#${normalized}` : '';
}
