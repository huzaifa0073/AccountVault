/**
 * POST { prompt, platform, vibe?, keyword?, numbers?, short? } → { names, model }
 *
 * Prompts are not stored or logged. Names are checked against the platform's
 * rules and a word filter before they are returned.
 */
import {
  AI_MODEL,
  RESPONSE_FORMAT,
  buildMessages,
  cleanAiNames,
  extractNames,
  parseAiRequest
} from '../../../src/lib/free-tools/ai-usernames.js';

const ALLOWED_ORIGINS = [
  /^https:\/\/(www\.)?loginscout\.com$/,
  /^https:\/\/([a-z0-9-]+\.)?accountvault-bi9\.pages\.dev$/,
  /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/
];

const MAX_BODY = 2_000;

/** @param {string} origin */
export function corsHeaders(origin) {
  const headers = { vary: 'Origin' };
  if (!origin || !ALLOWED_ORIGINS.some((pattern) => pattern.test(origin))) return headers;
  return {
    ...headers,
    'access-control-allow-origin': origin,
    'access-control-allow-methods': 'POST, OPTIONS',
    'access-control-allow-headers': 'content-type',
    'access-control-max-age': '86400'
  };
}

/**
 * @param {unknown} body
 * @param {number} status
 * @param {Record<string, string>} headers
 */
function json(body, status, headers) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', ...headers }
  });
}

/** @param {any} limiter @param {string} key */
async function allowed(limiter, key) {
  if (!limiter) return true;
  const { success } = await limiter.limit({ key });
  return success;
}

export default {
  /**
   * @param {Request} request
   * @param {{ AI: { run: (model: string, input: any) => Promise<any> }, PER_IP?: any, ALL_USERS?: any }} env
   */
  async fetch(request, env) {
    const origin = request.headers.get('origin') || '';
    const headers = corsHeaders(origin);
    if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers });
    if (request.method !== 'POST') return json({ error: 'Use POST.' }, 405, { ...headers, allow: 'POST, OPTIONS' });
    if (!headers['access-control-allow-origin']) return json({ error: 'This endpoint serves loginscout.com.' }, 403, headers);

    const text = await request.text();
    if (text.length > MAX_BODY) return json({ error: 'Request too large.' }, 413, headers);
    let body = null;
    try {
      body = JSON.parse(text);
    } catch {
      return json({ error: 'Send JSON.' }, 400, headers);
    }
    const parsed = parseAiRequest(body);
    if (!parsed.ok) return json({ error: parsed.error }, 400, headers);

    const ip = request.headers.get('cf-connecting-ip') || 'unknown';
    if (!(await allowed(env.PER_IP, ip)) || !(await allowed(env.ALL_USERS, 'all'))) {
      return json({ error: 'Too many AI requests. Try again in a minute.' }, 429, { ...headers, 'retry-after': '60' });
    }

    try {
      const result = await env.AI.run(AI_MODEL, {
        messages: buildMessages(parsed.value),
        max_tokens: 600,
        temperature: 0.9,
        response_format: RESPONSE_FORMAT,
        chat_template_kwargs: { enable_thinking: false }
      });
      const names = cleanAiNames(extractNames(result), parsed.value.platform);
      if (!names.length) return json({ error: 'The AI did not come up with names that fit. Try another description.' }, 502, headers);
      return json({ names, model: AI_MODEL }, 200, headers);
    } catch (error) {
      // Log the failure only, never the prompt.
      console.error('ai-usernames: model call failed', error instanceof Error ? error.message : String(error));
      return json({ error: 'The AI is busy right now. Try again soon.' }, 503, headers);
    }
  }
};
