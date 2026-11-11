import { json, normalizeUsername, readSession } from '../_shared/auth.js';
import { canStoreAccountCount, recordVaultUsage } from '../_shared/billing.js';
import { pinLockedMessage, verifyPinAttempt } from '../_shared/pin-guard.js';
import { recordSignupSource } from '../_shared/signup-sources.js';
import { applyReferralAtSignup, maybeRewardReferrer } from '../_shared/rewards.js';
import { scheduleWelcomeEmail } from '../_shared/welcome-email.js';
import { isValidVaultUsername, usernameProblem } from '../../src/lib/username-rules.js';

/** Returns an error response when the PIN is wrong or guessing is locked, else null. */
async function denyPin(request, env, username, authHash, storedHash, exists = true) {
  const result = await verifyPinAttempt(env, request, { username, authHash, storedHash, exists });
  if (result.ok) return null;
  if (result.locked) {
    return json(
      { error: pinLockedMessage(result.retryAfterSeconds), code: 'pin_locked', retryAfter: result.retryAfterSeconds },
      429,
      { 'retry-after': String(result.retryAfterSeconds) }
    );
  }
  return json({ error: 'Invalid username or PIN.' }, 401);
}

function isValidUserKey(username) {
  return isValidVaultUsername(username);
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

export function isBrowserExtensionOrigin(origin) {
  return /^(chrome-extension|moz-extension):\/\/[a-z0-9-]+$/i.test(String(origin || ''));
}

export function isSameOriginRequest(request) {
  const origin = request.headers.get('origin');
  if (!origin) return true;
  // The LoginScout browser extension calls from its own origin. A web page can't
  // send an extension Origin, and an extension only gets the SameSite session
  // cookie when it has host access to this site, which already lets it act here.
  if (isBrowserExtensionOrigin(origin)) return true;
  try {
    const requestUrl = new URL(request.url);
    if (origin === requestUrl.origin) return true;
    const originUrl = new URL(origin);
    const originHost = originUrl.host.replace(/^www\./, '');
    const requestHost = requestUrl.host.replace(/^www\./, '');
    if (originHost === requestHost) return true;
    // Vite (5173) proxies /api to wrangler (8788) during local development.
    const localDev = new Set(['127.0.0.1:5173', 'localhost:5173', '127.0.0.1:4173', 'localhost:4173']);
    return localDev.has(originUrl.host);
  } catch {
    return false;
  }
}

async function ensureGoogleKeyTable(env) {
  // Runtime-safe create so production does not depend on a manual schema migrate.
  await env.DB.prepare(`CREATE TABLE IF NOT EXISTS vault_google_keys (
    user_id TEXT PRIMARY KEY,
    key_b64 TEXT NOT NULL,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
  )`).run();
}

function randomKeyBase64() {
  const bytes = crypto.getRandomValues(new Uint8Array(32));
  let binary = '';
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary);
}

// Google-only mode intentionally trades zero-knowledge encryption for convenience:
// LoginScout stores a random 256-bit AES key in D1 and returns it only to the
// authenticated Google session on this origin. Username/PIN vaults remain local-only.
async function googleKeyFor(env, userId) {
  await ensureGoogleKeyTable(env);
  const now = new Date().toISOString();
  await env.DB.prepare(
    `INSERT OR IGNORE INTO vault_google_keys (user_id, key_b64, created_at, updated_at)
     VALUES (?, ?, ?, ?)`
  )
    .bind(userId, randomKeyBase64(), now, now)
    .run();
  const row = await env.DB.prepare('SELECT key_b64 FROM vault_google_keys WHERE user_id = ?')
    .bind(userId)
    .first();
  if (!row?.key_b64) throw new Error('Google vault key could not be created.');
  return row.key_b64;
}

function isGoogleVault(vault) {
  return isValidVault(vault) && vault.keyMode === 'google';
}

function nextRevision() {
  return `${new Date().toISOString()}#${crypto.randomUUID()}`;
}

function conflictResponse(user) {
  return json(
    {
      error: 'This vault was updated in another browser. Reload it before saving.',
      code: 'vault_conflict',
      vault: JSON.parse(user.vault_json),
      revision: user.updated_at
    },
    409
  );
}

export async function onRequestPost({ request, env, waitUntil }) {
  if (!env.DB) {
    return json({ error: 'D1 database binding DB is not configured.' }, 500);
  }

  let body;
  try {
    body = await request.json();
  } catch {
    return json({ error: 'Invalid JSON body.' }, 400);
  }

  const action = String(body.action ?? '');
  const session = await readSession(request, env);
  const googleUser = Boolean(session?.email);
  const username = googleUser ? session.email : normalizeUsername(body.username);
  const authHash = String(body.authHash ?? '');
  const googleOnlyActions = new Set(['googleKey', 'recoveryBackup', 'resetGoogle', 'migrateGoogle']);

  if (googleOnlyActions.has(action) && !googleUser) {
    return json({ error: 'Sign in with Google to use this vault action.' }, 401);
  }

  if (!isValidUserKey(username)) {
    return json({ error: usernameProblem(username), code: 'invalid_username' }, 400);
  }

  if (googleUser && !isSameOriginRequest(request)) {
    return json({ error: 'Invalid Google vault request.' }, 403);
  }

  if (action === 'googleKey') {
    if (!googleUser) return json({ error: 'Sign in with Google to access this key.' }, 401);
    try {
      return json({ ok: true, key: await googleKeyFor(env, username) }, 200, {
        'cache-control': 'no-store'
      });
    } catch {
      return json({ error: 'The Google-managed vault key is temporarily unavailable.' }, 500);
    }
  }

  if (action === 'recoveryBackup') {
    if (!googleUser) return json({ error: 'Sign in with Google to reset this vault.' }, 401);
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

  if (action === 'resetGoogle') {
    const expectedRevision = String(body.expectedRevision ?? '');
    if (body.confirm !== 'RESET_VAULT') {
      return json({ error: 'Confirm that the encrypted vault will be replaced.' }, 400);
    }
    if (!isGoogleVault(body.vault)) return json({ error: 'Invalid Google vault payload.' }, 400);
    if (!expectedRevision) {
      return json({ error: 'The recovery backup revision is required.' }, 400);
    }

    const current = await env.DB.prepare('SELECT vault_json, updated_at FROM vault_users WHERE username = ?')
      .bind(username)
      .first();
    if (!current) return json({ error: 'No cloud vault was found for this Google account.' }, 404);
    if (current.updated_at !== expectedRevision) return conflictResponse(current);
    if (JSON.parse(current.vault_json).keyMode === 'google') {
      return json({ error: 'Only a legacy PIN-encrypted Google vault can use this reset.' }, 409);
    }

    const revision = nextRevision();
    const update = await env.DB.prepare(
      `UPDATE vault_users
       SET auth_hash = ?, vault_json = ?, updated_at = ?
       WHERE username = ? AND updated_at = ?`
    )
      .bind('google-managed', JSON.stringify(body.vault), revision, username, expectedRevision)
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

  if (action === 'migrateGoogle') {
    if (!googleUser) return json({ error: 'Sign in with Google to migrate this vault.' }, 401);
    const expectedRevision = String(body.expectedRevision ?? '');
    if (!expectedRevision) return json({ error: 'The vault revision is required.' }, 400);
    if (!isGoogleVault(body.vault)) return json({ error: 'Invalid Google vault payload.' }, 400);

    const current = await env.DB.prepare('SELECT vault_json, updated_at FROM vault_users WHERE username = ?')
      .bind(username)
      .first();
    if (!current) return json({ error: 'No cloud vault was found for this Google account.' }, 404);
    if (current.updated_at !== expectedRevision) return conflictResponse(current);
    if (JSON.parse(current.vault_json).keyMode === 'google') {
      return json({ error: 'This vault has already been migrated.', code: 'already_migrated' }, 409);
    }

    const revision = nextRevision();
    const update = await env.DB.prepare(
      `UPDATE vault_users SET auth_hash = ?, vault_json = ?, updated_at = ?
       WHERE username = ? AND updated_at = ?`
    )
      .bind('google-managed', JSON.stringify(body.vault), revision, username, expectedRevision)
      .run();
    if (Number(update.meta?.changes ?? 0) === 0) {
      const latest = await env.DB.prepare('SELECT vault_json, updated_at FROM vault_users WHERE username = ?')
        .bind(username)
        .first();
      return conflictResponse(latest);
    }
    await recordVaultUsage(env, username, requestedAccountCount(body));
    return json({ ok: true, revision });
  }

  if (action === 'register') {
    if (!isValidVault(body.vault) || (googleUser && !isGoogleVault(body.vault))) {
      return json({ error: 'Invalid encrypted vault payload.' }, 400);
    }
    if (!googleUser && !/^[a-f0-9]{64}$/.test(authHash)) {
      return json({ error: 'Invalid PIN verifier.' }, 400);
    }
    // An email address is only ever a Google identity. A PIN username shaped
    // like an email would share that address's billing, credits and burner
    // numbers, and nobody verifies that the PIN user owns the address.
    if (!googleUser && username.includes('@')) {
      return json(
        {
          error: 'Choose a username without “@”. To use your email address, continue with Google.',
          code: 'email_username'
        },
        400
      );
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
    const revision = nextRevision();
    const insert = await env.DB.prepare(
      `INSERT OR IGNORE INTO vault_users
       (username, auth_hash, vault_json, created_at, updated_at) VALUES (?, ?, ?, ?, ?)`
    )
      .bind(username, googleUser ? 'google-managed' : authHash, JSON.stringify(body.vault), now, revision)
      .run();
    if (Number(insert.meta?.changes ?? 0) === 0) {
      return json({ error: 'That username already exists. Sign in instead.' }, 409);
    }

    await recordVaultUsage(env, username, accountCount);
    const signupProvider = googleUser ? session.provider || 'google' : 'pin';
    await recordSignupSource(env, username, body.attribution, {
      provider: signupProvider
    });
    const referred = await applyReferralAtSignup(env, username, body.referral).catch((error) => {
      console.error('referral at signup failed', error?.message || error);
      return false;
    });
    // First Google signup only. waitUntil keeps the send alive; signup still returns.
    if (signupProvider === 'google') {
      scheduleWelcomeEmail(waitUntil, env, {
        userId: username,
        email: username,
        provider: signupProvider
      });
    }

    return json({ ok: true, revision, referred });
  }

  if (action === 'login') {
    const user = await env.DB.prepare('SELECT auth_hash, vault_json, updated_at FROM vault_users WHERE username = ?')
      .bind(username)
      .first();

    if (!user) {
      // Unknown names still count against the caller's address, so guessing
      // usernames is limited too.
      if (!googleUser) {
        const denied = await denyPin(request, env, username, authHash, null, false);
        if (denied?.status === 429) return denied;
      }
      return json({ error: 'No cloud vault was found for this account.' }, 404);
    }
    if (!googleUser) {
      const denied = await denyPin(request, env, username, authHash, user.auth_hash);
      if (denied) return denied;
    }

    return json({ ok: true, vault: JSON.parse(user.vault_json), revision: user.updated_at });
  }

  if (action === 'save') {
    if (!isValidVault(body.vault) || (googleUser && !isGoogleVault(body.vault))) {
      return json({ error: 'Invalid encrypted vault payload.' }, 400);
    }

    const user = await env.DB.prepare('SELECT auth_hash, vault_json, updated_at FROM vault_users WHERE username = ?')
      .bind(username)
      .first();

    if (!user) return json({ error: 'No cloud vault was found for this account.' }, 404);
    if (!googleUser) {
      const denied = await denyPin(request, env, username, authHash, user.auth_hash);
      if (denied) return denied;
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
    if (googleUser && !baseRevision) {
      return json({ error: 'Reload the Google vault before saving.', code: 'vault_revision_required' }, 409);
    }
    if (baseRevision && user.updated_at !== baseRevision) {
      return conflictResponse(user);
    }

    const revision = nextRevision();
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
      return conflictResponse(latest);
    }

    await recordVaultUsage(env, username, accountCount);
    await maybeRewardReferrer(env, username, accountCount).catch((error) => {
      console.error('referral reward failed', error?.message || error);
    });

    return json({ ok: true, revision });
  }

  if (action === 'changePin') {
    if (googleUser) return json({ error: 'Google-managed vaults do not use a PIN.' }, 400);
    const newAuthHash = String(body.newAuthHash ?? '');

    if (!/^[a-f0-9]{64}$/.test(authHash)) {
      return json({ error: 'Invalid PIN verifier.' }, 400);
    }
    if (!/^[a-f0-9]{64}$/.test(newAuthHash)) {
      return json({ error: 'Invalid new PIN verifier.' }, 400);
    }

    if (!isValidVault(body.vault)) {
      return json({ error: 'Invalid encrypted vault payload.' }, 400);
    }

    const user = await env.DB.prepare('SELECT auth_hash FROM vault_users WHERE username = ?')
      .bind(username)
      .first();

    if (!user) return json({ error: 'Invalid username or PIN.' }, 401);
    const denied = await denyPin(request, env, username, authHash, user.auth_hash);
    if (denied) return denied;

    const revision = nextRevision();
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
