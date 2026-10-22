import { hasEmailOptOut, recordEmailOptOut, unsubscribePage, verifyUnsubscribeToken } from '../../_shared/welcome-email.js';

function html(body, status) {
  return new Response(body, {
    status,
    headers: {
      'content-type': 'text/html; charset=utf-8',
      'cache-control': 'no-store',
      'x-robots-tag': 'noindex'
    }
  });
}

async function handleUnsubscribe({ request, env }) {
  const token = new URL(request.url).searchParams.get('token');
  const userId = await verifyUnsubscribeToken(env, token);
  if (!userId) return html(unsubscribePage({ ok: false }), 400);

  const already = await hasEmailOptOut(env, userId);
  if (!already) await recordEmailOptOut(env, userId, userId, 'welcome');
  return html(unsubscribePage({ ok: true, already }), 200);
}

export async function onRequestGet(context) {
  return handleUnsubscribe(context);
}

/** RFC 8058 one-click (List-Unsubscribe=One-Click). Same token as the GET link. */
export async function onRequestPost(context) {
  return handleUnsubscribe(context);
}
