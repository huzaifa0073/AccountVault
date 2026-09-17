const FIVESIM_BASE = 'https://5sim.net/v1';

export function fivesimApiKey(env) {
  return String(env.FIVESIM_API_KEY || '').trim();
}

export function assertFivesimConfigured(env) {
  const key = fivesimApiKey(env);
  if (!key) {
    const error = new Error(
      'Burner numbers are not configured. Set FIVESIM_API_KEY in Cloudflare Pages secrets (or .dev.vars locally).'
    );
    error.status = 503;
    throw error;
  }
  return key;
}

function sanitizePathSegment(value, label) {
  const clean = String(value ?? '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9_-]/g, '');
  if (!clean) {
    const error = new Error(`${label} is required.`);
    error.status = 400;
    throw error;
  }
  return clean;
}

export function sanitizeCountry(value) {
  return sanitizePathSegment(value, 'Country');
}

export function sanitizeOperator(value) {
  return sanitizePathSegment(value || 'any', 'Operator');
}

export function sanitizeProduct(value) {
  return sanitizePathSegment(value, 'Service');
}

export function sanitizeOrderId(value) {
  const id = String(value ?? '').trim();
  if (!/^\d{1,20}$/.test(id)) {
    const error = new Error('A valid order id is required.');
    error.status = 400;
    throw error;
  }
  return id;
}

function extractErrorMessage(payload, fallback) {
  if (payload == null) return fallback;
  if (typeof payload === 'string') {
    const text = payload.trim();
    return text || fallback;
  }
  if (typeof payload === 'object') {
    if (typeof payload.message === 'string' && payload.message.trim()) return payload.message.trim();
    if (typeof payload.error === 'string' && payload.error.trim()) return payload.error.trim();
    if (typeof payload.detail === 'string' && payload.detail.trim()) return payload.detail.trim();
  }
  return fallback;
}

export async function fivesimFetch(
  env,
  path,
  { auth = true, searchParams, fresh = false } = {}
) {
  const url = new URL(`${FIVESIM_BASE}${path.startsWith('/') ? path : `/${path}`}`);
  if (searchParams && typeof searchParams === 'object') {
    for (const [key, value] of Object.entries(searchParams)) {
      if (value == null || value === '') continue;
      url.searchParams.set(key, String(value));
    }
  }

  const headers = { Accept: 'application/json' };
  if (auth) {
    headers.Authorization = `Bearer ${assertFivesimConfigured(env)}`;
  }
  if (fresh) {
    // Order status is time-sensitive. Ask every intermediary for the current
    // provider response instead of accepting a cached RECEIVED snapshot that
    // may still be missing the SMS payload.
    headers['Cache-Control'] = 'no-cache, no-store';
    headers.Pragma = 'no-cache';
  }

  let response;
  try {
    response = await fetch(url.toString(), {
      method: 'GET',
      headers,
      // This app's Workers compatibility date predates Request.cache support.
      // Use the supported Cloudflare override plus the no-cache headers above.
      ...(fresh ? { cf: { cacheTtl: 0, cacheEverything: false } } : {})
    });
  } catch (err) {
    const error = new Error(err?.message || 'Could not reach 5sim.');
    error.status = 502;
    throw error;
  }

  const raw = await response.text();
  let data = null;
  if (raw) {
    try {
      data = JSON.parse(raw);
    } catch {
      data = raw;
    }
  }

  if (!response.ok) {
    const error = new Error(
      extractErrorMessage(data, `5sim request failed (${response.status}).`)
    );
    error.status = response.status >= 400 && response.status < 600 ? response.status : 502;
    error.payload = data;
    throw error;
  }

  if (typeof data === 'string') {
    const message = data.trim();
    if (message && !message.startsWith('{') && !message.startsWith('[')) {
      const error = new Error(message);
      error.status = 400;
      throw error;
    }
  }

  return data;
}

function smsCandidates(order) {
  const candidates = [];
  const append = (value) => {
    if (Array.isArray(value)) candidates.push(...value);
    else if (value != null && value !== '') candidates.push(value);
  };

  append(order.sms ?? order.SMS);
  append(order.messages ?? order.Messages);
  append(order.message ?? order.Message);

  // Some provider responses expose the received payload directly on the
  // activation instead of in sms[]. Do not discard that payload.
  if (!candidates.length && (order.text || order.code || order.smsCode || order.sms_code)) {
    append({
      created_at: order.sms_created_at || order.updated_at || '',
      sender: order.sender || order.phone_from || '',
      text: order.text || order.message || '',
      code: order.code || order.smsCode || order.sms_code || ''
    });
  }

  return candidates;
}

function publicSmsView(item) {
  const value = typeof item === 'string' || typeof item === 'number' ? { text: String(item) } : item;
  if (!value || typeof value !== 'object') return null;
  const text = String(value.text || value.message || value.body || value.sms || value.code || '').trim();
  const code = String(value.code || value.smsCode || value.sms_code || '').trim() || extractCodeFromText(text);
  if (!text && !code) return null;
  return {
    createdAt: value.created_at || value.createdAt || value.date || value.received_at || '',
    sender: value.sender || value.phone_from || value.from || '',
    text: text || code,
    code
  };
}

function publicActivationStatus(providerStatus, sms) {
  const status = String(providerStatus || '').trim().toUpperCase();
  const terminal = new Set(['CANCELED', 'CANCELLED', 'TIMEOUT', 'BANNED', 'FINISHED']);
  if (terminal.has(status)) return status;
  // 5sim's documented RECEIVED response includes an sms array. A provider
  // status alone is not sufficient evidence that a verification message
  // arrived, so every non-terminal empty activation stays cancellable and
  // pollable. Conversely, an actual SMS is definitive receipt evidence.
  return sms.length > 0 ? 'RECEIVED' : 'WAITING';
}

export function publicOrderView(payload) {
  if (!payload || typeof payload !== 'object') return null;
  const order = payload.order && typeof payload.order === 'object' ? payload.order : payload;
  const seen = new Set();
  const sms = smsCandidates(order)
    .map(publicSmsView)
    .filter(Boolean)
    .filter((item) => {
      const key = `${item.createdAt}\u0000${item.sender}\u0000${item.text}\u0000${item.code}`;
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });

  const latestSms = sms[0] || null;
  const providerStatus = String(order.status || order.Status || '').trim().toUpperCase();
  const status = publicActivationStatus(providerStatus, sms);
  return {
    id: order.id != null || order.ID != null ? String(order.id ?? order.ID) : '',
    phone: order.phone || order.Phone || '',
    operator: order.operator || order.Operator || '',
    product: order.product || order.Product || '',
    price: order.price ?? order.Price ?? null,
    status,
    providerStatus,
    expires: order.expires || order.Expires || '',
    country: order.country || order.Country || '',
    createdAt: order.created_at || order.createdAt || order.CreatedAt || '',
    sms,
    latestCode: latestSms?.code || extractCodeFromText(latestSms?.text || '') || '',
    latestSms,
    messagePending: false
  };
}

export function extractCodeFromText(text) {
  const value = String(text || '').trim();
  const match =
    value.match(/\b(\d{4,8})\b/) ||
    value.match(/\b(\d{3}-\d{3})\b/) ||
    value.match(/(?:verification\s+code|code|otp|pin)(?:\s+(?:is|number))?[\s:#-]+([a-z0-9]{4,8})\b/i) ||
    value.match(/\b((?=[a-z0-9]{4,8}\b)(?=[a-z0-9]*[a-z])(?=[a-z0-9]*\d)[a-z0-9]+)\b/i);
  return match?.[1] || '';
}

export function publicProfileView(profile) {
  if (!profile || typeof profile !== 'object') return null;
  return {
    email: profile.email || '',
    balance: Number(profile.balance ?? 0),
    rating: Number(profile.rating ?? 0),
    currency: 'RUB'
  };
}

function operatorsFromCountryInfo(info) {
  if (!info || typeof info !== 'object') return [];
  return Object.keys(info)
    .filter((key) => key.startsWith('virtual') || key === 'any')
    .sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));
}

export function normalizeCountries(payload) {
  if (!payload || typeof payload !== 'object') return [];
  const entries = Object.entries(payload);
  return entries
    .map(([slug, info]) => {
      const text =
        (info && (info.text_en || info.eng || info.name || info.country)) ||
        slug.replace(/_/g, ' ');
      const isoObject = info?.iso && typeof info.iso === 'object' ? info.iso : null;
      const iso = isoObject
        ? Object.keys(isoObject)[0] || ''
        : typeof info?.iso === 'string'
          ? info.iso
          : info?.iso2 || '';
      return {
        slug,
        name: String(text).trim(),
        iso,
        operators: operatorsFromCountryInfo(info)
      };
    })
    .filter((row) => row.slug)
    .sort((a, b) => a.name.localeCompare(b.name));
}

export function normalizeProducts(payload) {
  if (!payload || typeof payload !== 'object') return [];
  return Object.entries(payload)
    .map(([slug, info]) => ({
      slug,
      category: info?.Category || info?.category || '',
      qty: Number(info?.Qty ?? info?.qty ?? 0),
      price: Number(info?.Price ?? info?.price ?? 0)
    }))
    .filter((row) => row.slug && (!row.category || String(row.category).toLowerCase() === 'activation'))
    .sort((a, b) => {
      if ((b.qty > 0) !== (a.qty > 0)) return b.qty > 0 ? 1 : -1;
      return a.slug.localeCompare(b.slug);
    });
}

export const POPULAR_PRODUCTS = [
  'telegram',
  'whatsapp',
  'google',
  'facebook',
  'discord',
  'microsoft',
  'twitter',
  'instagram',
  'tiktok',
  'amazon',
  'apple',
  'steam',
  'yahoo',
  'openai',
  'other'
];

export const POPULAR_COUNTRIES = [
  'usa',
  'england',
  'canada',
  'netherlands',
  'germany',
  'france',
  'india',
  'indonesia',
  'philippines',
  'ukraine',
  'russia',
  'kazakhstan',
  'poland',
  'spain',
  'italy',
  'brazil',
  'mexico',
  'vietnam',
  'china',
  'hongkong'
];
