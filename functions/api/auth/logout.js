import { clearCookieHeader } from '../../_shared/auth.js';

export async function onRequestPost() {
  return new Response(JSON.stringify({ ok: true }), {
    headers: {
      'content-type': 'application/json; charset=utf-8',
      'set-cookie': clearCookieHeader('av_session')
    }
  });
}

