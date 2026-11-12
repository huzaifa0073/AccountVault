import { ensureOnce } from './ensure-once.js';

export const SCHEMA_KEYS = Object.freeze({
  tempMail: 'temp-mail',
  adminOps: 'admin-ops',
  billing: 'billing',
  burner: 'burner',
  freeTempMail: 'free-temp-mail',
  support: 'support',
  pin: 'pin-attempts',
  archive: 'admin-user-archive',
  outbound: 'outbound-mail',
  phone: 'phone-line',
  rewards: 'rewards',
  assistant: 'assistant',
  welcome: 'welcome-email',
  connector: 'ai-connector'
});

export async function schemaAtLeast(env, key, version) {
  if (!env?.DB) return false;
  try {
    const row = await env.DB.prepare('SELECT value FROM schema_meta WHERE key = ?').bind(key).first();
    return Number(row?.value) >= version;
  } catch {
    return false;
  }
}

export async function writeSchemaVersion(env, key, version) {
  await env.DB.prepare(
    `CREATE TABLE IF NOT EXISTS schema_meta (key TEXT PRIMARY KEY, value TEXT NOT NULL)`
  ).run();
  await env.DB.prepare(
    `INSERT INTO schema_meta (key, value) VALUES (?, ?)
     ON CONFLICT(key) DO UPDATE SET value = excluded.value`
  )
    .bind(key, String(version))
    .run();
}

/** Run schema work once per isolate, and skip it entirely when schema_meta says we already applied it. */
export async function ensureSchema(env, key, version, fn) {
  return ensureOnce(env, `schema:${key}:${version}`, async () => {
    if (await schemaAtLeast(env, key, version)) return;
    await fn();
    await writeSchemaVersion(env, key, version);
  });
}
