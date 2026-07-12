import { json, readSession } from '../../_shared/auth.js';

export async function onRequestGet({ request, env }) {
  const session = await readSession(request, env);
  return json({
    authenticated: Boolean(session?.email),
    email: session?.email ?? null
  });
}

