import { json, normalizeUsername, readSession } from '../_shared/auth.js';

function isValidUserKey(username) {
  return /^[a-z0-9._-]{3,64}$/.test(username) || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(username);
}

function isValidVault(vault) {
  return (
    vault &&
    typeof vault === 'object' &&
    typeof vault.salt === 'string' &&
    typeof vault.iv === 'string' &&
    typeof vault.ciphertext === 'string'
  );
}

export async function onRequestPost({ request, env }) {
  if (!env.DB) {
    return json({ error: 'D1 database binding DB is not configured.' }, 500);
  }

  let body;
  try {
    body = await request.json();
  } catch {
    return json({ error: 'Invalid JSON body.' }, 400);
  }

  const action = body.action;
  const session = await readSession(request, env);
  const username = session?.email || normalizeUsername(body.username);
  const authHash = String(body.authHash ?? '');

  if (!isValidUserKey(username)) {
    return json({ error: 'Use a valid username or sign in with Google.' }, 400);
  }

  if (!/^[a-f0-9]{64}$/.test(authHash)) {
    return json({ error: 'Invalid PIN verifier.' }, 400);
  }

  if (action === 'register') {
    if (!isValidVault(body.vault)) {
      return json({ error: 'Invalid encrypted vault payload.' }, 400);
    }

    const existing = await env.DB.prepare('SELECT username FROM vault_users WHERE username = ?')
      .bind(username)
      .first();

    if (existing) {
      return json({ error: 'That username already exists. Sign in instead.' }, 409);
    }

    const now = new Date().toISOString();
    await env.DB.prepare(
      'INSERT INTO vault_users (username, auth_hash, vault_json, created_at, updated_at) VALUES (?, ?, ?, ?, ?)'
    )
      .bind(username, authHash, JSON.stringify(body.vault), now, now)
      .run();

    return json({ ok: true });
  }

  if (action === 'login') {
    const user = await env.DB.prepare('SELECT auth_hash, vault_json FROM vault_users WHERE username = ?')
      .bind(username)
      .first();

    if (!user || user.auth_hash !== authHash) {
      return json({ error: 'Invalid username or PIN.' }, 401);
    }

    return json({ ok: true, vault: JSON.parse(user.vault_json) });
  }

  if (action === 'save') {
    if (!isValidVault(body.vault)) {
      return json({ error: 'Invalid encrypted vault payload.' }, 400);
    }

    const user = await env.DB.prepare('SELECT auth_hash FROM vault_users WHERE username = ?')
      .bind(username)
      .first();

    if (!user || user.auth_hash !== authHash) {
      return json({ error: 'Invalid username or PIN.' }, 401);
    }

    await env.DB.prepare('UPDATE vault_users SET vault_json = ?, updated_at = ? WHERE username = ?')
      .bind(JSON.stringify(body.vault), new Date().toISOString(), username)
      .run();

    return json({ ok: true });
  }

  if (action === 'changePin') {
    const newAuthHash = String(body.newAuthHash ?? '');

    if (!/^[a-f0-9]{64}$/.test(newAuthHash)) {
      return json({ error: 'Invalid new PIN verifier.' }, 400);
    }

    if (!isValidVault(body.vault)) {
      return json({ error: 'Invalid encrypted vault payload.' }, 400);
    }

    const user = await env.DB.prepare('SELECT auth_hash FROM vault_users WHERE username = ?')
      .bind(username)
      .first();

    if (!user || user.auth_hash !== authHash) {
      return json({ error: 'Invalid username or PIN.' }, 401);
    }

    await env.DB.prepare('UPDATE vault_users SET auth_hash = ?, vault_json = ?, updated_at = ? WHERE username = ?')
      .bind(newAuthHash, JSON.stringify(body.vault), new Date().toISOString(), username)
      .run();

    return json({ ok: true });
  }

  return json({ error: 'Unknown action.' }, 400);
}

export async function onRequestGet({ request, env }) {
  const session = await readSession(request, env);
  const email = session?.email ?? null;
  return json({
    authenticated: Boolean(email),
    email: email || null
  });
}
