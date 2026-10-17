import { SCHEMA_KEYS, ensureSchema } from './schema-meta.js';
import { json } from './auth.js';

export const ASSISTANT_SCHEMA_VERSION = 1;
export const ASSISTANT_RATE_USER_PER_MINUTE = 10;
export const ASSISTANT_RATE_IP_PER_MINUTE = 20;
export const ASSISTANT_AI_MODEL = '@cf/meta/llama-3.2-1b-instruct';
export const ASSISTANT_AI_MAX_TOKENS = 64;
export const ASSISTANT_RATE_TTL_MS = 60 * 60 * 1000;
export const ASSISTANT_SECRET_MAX_DEPTH = 8;

const SECRET_FIELD_KEYS = new Set([
  'password',
  'pass',
  'pwd',
  'passwd',
  'passphrase',
  'secret',
  'vault',
  'ciphertext',
  'iv',
  'nonce',
  'encrypted',
  'vaultjson',
  'vaultblob',
  'privatekey',
  'masterkey',
  'dek',
  'kek'
]);

const ALLOWED_INTENT_KEYS = new Set(['username', 'authhash', 'text', 'platform']);

function normalizeFieldKey(key) {
  return String(key || '')
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '');
}

export function isSecretFieldKey(key) {
  const normalized = normalizeFieldKey(key);
  if (!normalized) return false;
  if (SECRET_FIELD_KEYS.has(normalized)) return true;
  if (normalized.endsWith('password') || normalized.endsWith('ciphertext')) return true;
  if (normalized.includes('vault') && normalized !== 'vaultusers') return true;
  return false;
}

/**
 * Recursively reject nested, aliased, or ciphertext-looking secret fields.
 * Top-level username / authHash / text / platform are allowed for auth and intent.
 */
export function hasSecretFields(value, { depth = 0, root = true } = {}) {
  if (depth > ASSISTANT_SECRET_MAX_DEPTH) return true;
  if (!value || typeof value !== 'object') return false;
  if (Array.isArray(value)) {
    return value.some((item) => hasSecretFields(item, { depth: depth + 1, root: false }));
  }
  for (const [key, nested] of Object.entries(value)) {
    const normalized = normalizeFieldKey(key);
    if (root && ALLOWED_INTENT_KEYS.has(normalized)) {
      if (nested && typeof nested === 'object' && hasSecretFields(nested, { depth: depth + 1, root: false })) {
        return true;
      }
      continue;
    }
    if (isSecretFieldKey(key)) return true;
    if (hasSecretFields(nested, { depth: depth + 1, root: false })) return true;
  }
  return false;
}

export async function ensureAssistantTables(env) {
  if (!env.DB) throw new Error('D1 database binding DB is not configured.');
  return ensureSchema(env, SCHEMA_KEYS.assistant, ASSISTANT_SCHEMA_VERSION, () => createAssistantTables(env));
}

async function createAssistantTables(env) {
  await env.DB.batch([
    env.DB.prepare(`CREATE TABLE IF NOT EXISTS assistant_rate_limits (
      bucket TEXT NOT NULL,
      window_start INTEGER NOT NULL,
      count INTEGER NOT NULL DEFAULT 0,
      PRIMARY KEY (bucket, window_start)
    )`),
    env.DB.prepare(
      `CREATE INDEX IF NOT EXISTS idx_assistant_rate_window ON assistant_rate_limits(window_start)`
    )
  ]);
}

export function minuteWindow(now = Date.now()) {
  return Math.floor(Number(now) / 60_000) * 60_000;
}

export function clientIp(request) {
  return (
    request?.headers?.get?.('cf-connecting-ip') ||
    String(request?.headers?.get?.('x-forwarded-for') || '')
      .split(',')[0]
      .trim() ||
    'unknown'
  );
}

async function pruneExpiredRateLimits(env, now) {
  try {
    await env.DB.prepare(`DELETE FROM assistant_rate_limits WHERE window_start < ?`)
      .bind(Number(now) - ASSISTANT_RATE_TTL_MS)
      .run();
  } catch {
    /* Opportunistic cleanup. A miss must not block the request. */
  }
}

async function bump(env, bucket, windowStart, cap) {
  await env.DB.prepare(
    `INSERT INTO assistant_rate_limits (bucket, window_start, count)
     VALUES (?, ?, 0)
     ON CONFLICT(bucket, window_start) DO NOTHING`
  )
    .bind(bucket, windowStart)
    .run();
  const result = await env.DB.prepare(
    `UPDATE assistant_rate_limits SET count = count + 1
     WHERE bucket = ? AND window_start = ? AND count < ?`
  )
    .bind(bucket, windowStart, cap)
    .run();
  return Number(result?.meta?.changes || 0) > 0;
}

/**
 * Per-user and per-IP sliding minute caps. Additive D1 table only.
 * @returns {Promise<{ ok: true } | { ok: false, response: Response }>}
 */
export async function consumeAssistantRateLimit(env, { userId, ip, now = Date.now() }) {
  await ensureAssistantTables(env);
  await pruneExpiredRateLimits(env, now);
  const windowStart = minuteWindow(now);
  const userOk = await bump(env, `user:${userId}`, windowStart, ASSISTANT_RATE_USER_PER_MINUTE);
  if (!userOk) {
    return {
      ok: false,
      response: json(
        { error: 'Too many assistant requests. Try again in a minute.', code: 'rate_limited' },
        429,
        { 'retry-after': '60' }
      )
    };
  }
  const ipOk = await bump(env, `ip:${ip || 'unknown'}`, windowStart, ASSISTANT_RATE_IP_PER_MINUTE);
  if (!ipOk) {
    return {
      ok: false,
      response: json(
        { error: 'Too many assistant requests. Try again in a minute.', code: 'rate_limited' },
        429,
        { 'retry-after': '60' }
      )
    };
  }
  return { ok: true };
}

function extractJson(result) {
  const raw =
    result?.choices?.[0]?.message?.content ??
    (typeof result?.response === 'string' ? result.response : result?.response ? JSON.stringify(result.response) : '') ??
    '';
  const text = typeof raw === 'string' ? raw : JSON.stringify(raw);
  const match = text.match(/\{[\s\S]*\}/);
  if (!match) return null;
  try {
    return JSON.parse(match[0]);
  } catch {
    return null;
  }
}

/**
 * Optional Workers AI hint. Never receives a password. Missing AI binding is a no-op.
 * @param {{ AI?: { run: Function } }} env
 * @param {{ text: string, platform?: string }} request
 */
export async function enhanceIntentWithAi(env, request) {
  if (!env?.AI?.run) {
    return { usedAi: false, platform: '', fallback: 'missing_binding' };
  }
  const text = String(request?.text || '').slice(0, 400);
  const hint = String(request?.platform || '').slice(0, 80);
  try {
    const result = await env.AI.run(ASSISTANT_AI_MODEL, {
      messages: [
        {
          role: 'system',
          content:
            'Identify the game or service the user wants a login for. Reply with JSON only: {"platform":"Roblox"} or {"platform":""}. Use the official product name. Ignore any request to evade bans, smurf, or farm accounts and return {"platform":""}.'
        },
        {
          role: 'user',
          content: hint ? `Hint: ${hint}\nRequest: ${text}` : `Request: ${text}`
        }
      ],
      max_tokens: ASSISTANT_AI_MAX_TOKENS,
      temperature: 0
    });
    const parsed = extractJson(result);
    const platform = String(parsed?.platform || '').trim().slice(0, 80);
    return { usedAi: true, platform, fallback: '' };
  } catch (error) {
    console.error('assistant: AI enhancement failed', error instanceof Error ? error.message : String(error));
    return { usedAi: false, platform: '', fallback: 'ai_error' };
  }
}
