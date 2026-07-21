import { json, normalizeUsername, readSession } from '../_shared/auth.js';
import { canStoreAccountCount, recordVaultUsage } from '../_shared/billing.js';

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

function requestedAccountCount(body) {
  const count = Number(body.accountCount);
  return Number.isInteger(count) && count >= 0 ? count : 0;
}

function isSameOriginRequest(request) {
  const origin = request.headers.get('origin');
  return !origin || origin === new URL(request.url).origin;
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

  if (action === 'recoveryBackup' || action === 'resetPin') {
    if (!session?.email) {
      return json({ error: 'Sign in with Google to reset this vault.' }, 401);
    }
    if (!isSameOriginRequest(request)) {
      return json({ error: 'Invalid recovery request.' }, 403);
    }
  }

  if (action === 'recoveryBackup') {
    const user = await env.DB.prepare(
      `SELECT u.vault_json, u.updated_at, COALESCE(g.account_count, 0) AS account_count
       FROM vault_users u
       LEFT JOIN vault_usage g ON g.user_id = u.username
       WHERE u.username = ?`
    )
      .bind(username)
      .first();

    if (!user) {
      return json({ error: 'No cloud vault was found for this Google account.' }, 404);
    }

    return json({
      ok: true,
      vault: JSON.parse(user.vault_json),
      revision: user.updated_at,
      accountCount: Number(user.account_count ?? 0)
    });
  }

  if (action === 'resetPin') {
    const newAuthHash = String(body.newAuthHash ?? '');
    const expectedRevision = String(body.expectedRevision ?? '');

    if (body.confirm !== 'RESET_VAULT') {
      return json({ error: 'Confirm that the encrypted vault will be replaced.' }, 400);
    }
    if (!/^[a-f0-9]{64}$/.test(newAuthHash)) {
      return json({ error: 'Invalid new PIN verifier.' }, 400);
    }
    if (!isValidVault(body.vault)) {
      return json({ error: 'Invalid encrypted vault payload.' }, 400);
    }
    if (!expectedRevision) {
      return json({ error: 'The recovery backup revision is required.' }, 400);
    }

    const revision = new Date().toISOString();
    const update = await env.DB.prepare(
      `UPDATE vault_users
       SET auth_hash = ?, vault_json = ?, updated_at = ?
       WHERE username = ? AND updated_at = ?`
    )
      .bind(newAuthHash, JSON.stringify(body.vault), revision, username, expectedRevision)
      .run();

    if (Number(update.meta?.changes ?? 0) === 0) {
      return json(
        {
          error: 'The vault changed after the backup was downloaded. Start the reset again.',
          code: 'vault_conflict'
        },
        409
      );
    }

    await recordVaultUsage(env, username, 0);
    return json({ ok: true, revision });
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

    const accountCount = requestedAccountCount(body);
    const storageCheck = await canStoreAccountCount(env, username, accountCount);
    if (!storageCheck.allowed) {
      return json(
        {
          error: `Your ${storageCheck.entitlement.plan} plan allows ${storageCheck.entitlement.limit} accounts. Upgrade to add another account.`,
          code: 'account_limit',
          plan: storageCheck.entitlement.plan,
          limit: storageCheck.entitlement.limit
        },
        402
      );
    }

    const now = new Date().toISOString();
    await env.DB.prepare(
      'INSERT INTO vault_users (username, auth_hash, vault_json, created_at, updated_at) VALUES (?, ?, ?, ?, ?)'
    )
      .bind(username, authHash, JSON.stringify(body.vault), now, now)
      .run();

    await recordVaultUsage(env, username, accountCount);

    return json({ ok: true, revision: now });
  }

  if (action === 'login') {
    const user = await env.DB.prepare('SELECT auth_hash, vault_json, updated_at FROM vault_users WHERE username = ?')
      .bind(username)
      .first();

    if (!user || user.auth_hash !== authHash) {
      return json({ error: 'Invalid username or PIN.' }, 401);
    }

    return json({ ok: true, vault: JSON.parse(user.vault_json), revision: user.updated_at });
  }

  if (action === 'save') {
    if (!isValidVault(body.vault)) {
      return json({ error: 'Invalid encrypted vault payload.' }, 400);
    }

    const user = await env.DB.prepare('SELECT auth_hash, vault_json, updated_at FROM vault_users WHERE username = ?')
      .bind(username)
      .first();

    if (!user || user.auth_hash !== authHash) {
      return json({ error: 'Invalid username or PIN.' }, 401);
    }

    const accountCount = requestedAccountCount(body);
    const storageCheck = await canStoreAccountCount(env, username, accountCount);
    if (!storageCheck.allowed) {
      return json(
        {
          error: `Your ${storageCheck.entitlement.plan} plan allows ${storageCheck.entitlement.limit} accounts. Upgrade to add another account.`,
          code: 'account_limit',
          plan: storageCheck.entitlement.plan,
          limit: storageCheck.entitlement.limit
        },
        402
      );
    }

    const baseRevision = typeof body.baseRevision === 'string' ? body.baseRevision : '';
    if (baseRevision && user.updated_at !== baseRevision) {
      return json(
        {
          error: 'This vault was updated in another browser. The changes need to be combined.',
          code: 'vault_conflict',
          vault: JSON.parse(user.vault_json),
          revision: user.updated_at
        },
        409
      );
    }

    const revision = new Date().toISOString();
    const update = baseRevision
      ? await env.DB.prepare(
          'UPDATE vault_users SET vault_json = ?, updated_at = ? WHERE username = ? AND updated_at = ?'
        )
          .bind(JSON.stringify(body.vault), revision, username, baseRevision)
          .run()
      : await env.DB.prepare('UPDATE vault_users SET vault_json = ?, updated_at = ? WHERE username = ?')
          .bind(JSON.stringify(body.vault), revision, username)
          .run();

    if (baseRevision && Number(update.meta?.changes ?? 0) === 0) {
      const latest = await env.DB.prepare('SELECT vault_json, updated_at FROM vault_users WHERE username = ?')
        .bind(username)
        .first();
      return json(
        {
          error: 'This vault was updated in another browser. The changes need to be combined.',
          code: 'vault_conflict',
          vault: JSON.parse(latest.vault_json),
          revision: latest.updated_at
        },
        409
      );
    }

    await recordVaultUsage(env, username, accountCount);

    return json({ ok: true, revision });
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

    const revision = new Date().toISOString();
    await env.DB.prepare('UPDATE vault_users SET auth_hash = ?, vault_json = ?, updated_at = ? WHERE username = ?')
      .bind(newAuthHash, JSON.stringify(body.vault), revision, username)
      .run();

    return json({ ok: true, revision });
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
