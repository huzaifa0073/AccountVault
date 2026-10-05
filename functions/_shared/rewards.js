/**
 * Free Premium rewards: "invite a friend, you both get a month" and the
 * founding-member offer (3 months for the first 100 people who send
 * feedback).
 *
 * A reward is a time-limited row in premium_grants that getEntitlement
 * treats as Premium while the user is otherwise on Free. Reward Premium
 * deliberately does NOT unlock things that cost money or reputation per use
 * (burner SMS numbers, sending mail from @loginscout.com): see
 * `rewardOnly` on the entitlement.
 *
 * Abuse limits: the referrer is only credited once the friend has saved
 * REFERRAL_QUALIFY_ACCOUNTS logins, at most REFERRER_MAX_REWARDS times,
 * and never for referring themselves. Codes are random, so a link never
 * reveals anyone's username (which is half of a PIN sign-in).
 */
import { SCHEMA_KEYS, ensureSchema } from './schema-meta.js';

export const REFERRAL_REWARD_DAYS = 30;
export const REFERRAL_QUALIFY_ACCOUNTS = 3;
export const REFERRER_MAX_REWARDS = 12;
export const FOUNDING_REWARD_DAYS = 90;
export const FOUNDING_SPOTS = 100;
export const REWARDS_SCHEMA_VERSION = 1;

const DAY_MS = 86_400_000;
const CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const CODE_PATTERN = /^[A-Z2-9]{6,12}$/;

export async function ensureRewardsTables(env) {
  return ensureSchema(env, SCHEMA_KEYS.rewards, REWARDS_SCHEMA_VERSION, () =>
    env.DB.batch([
      env.DB.prepare(`CREATE TABLE IF NOT EXISTS premium_grants (
        id TEXT PRIMARY KEY,
        user_id TEXT NOT NULL,
        source TEXT NOT NULL,
        days INTEGER NOT NULL,
        granted_at TEXT NOT NULL,
        expires_at TEXT NOT NULL
      )`),
      env.DB.prepare('CREATE INDEX IF NOT EXISTS idx_premium_grants_user ON premium_grants(user_id, expires_at)'),
      env.DB.prepare('CREATE INDEX IF NOT EXISTS idx_premium_grants_source ON premium_grants(source)'),
      env.DB.prepare(`CREATE TABLE IF NOT EXISTS referral_codes (
        user_id TEXT PRIMARY KEY,
        code TEXT NOT NULL UNIQUE,
        created_at TEXT NOT NULL
      )`),
      env.DB.prepare(`CREATE TABLE IF NOT EXISTS referrals (
        referred_id TEXT PRIMARY KEY,
        referrer_id TEXT NOT NULL,
        created_at TEXT NOT NULL,
        rewarded_at TEXT
      )`),
      env.DB.prepare('CREATE INDEX IF NOT EXISTS idx_referrals_referrer ON referrals(referrer_id)')
    ])
  );
}

export function normalizeReferralCode(value) {
  const code = String(value ?? '').trim().toUpperCase();
  return CODE_PATTERN.test(code) ? code : '';
}

export function randomReferralCode(length = 8) {
  const bytes = crypto.getRandomValues(new Uint8Array(length));
  return [...bytes].map((byte) => CODE_ALPHABET[byte % CODE_ALPHABET.length]).join('');
}

/**
 * The newest unexpired reward for a user, or null. Never throws: a missing
 * table just means "no rewards yet".
 */
export async function activeGrant(env, userId, now = Date.now()) {
  try {
    const row = await env.DB.prepare(
      `SELECT source, expires_at FROM premium_grants
       WHERE user_id = ? AND expires_at > ? ORDER BY expires_at DESC LIMIT 1`
    )
      .bind(userId, new Date(now).toISOString())
      .first();
    return row ? { source: String(row.source), expiresAt: String(row.expires_at) } : null;
  } catch {
    return null;
  }
}

/** Adds `days` of Premium, stacking after any reward still running. */
export async function grantPremium(env, userId, source, days, now = Date.now()) {
  await ensureRewardsTables(env);
  const current = await activeGrant(env, userId, now);
  const start = Math.max(now, current ? Date.parse(current.expiresAt) : 0);
  const expiresAt = new Date(start + days * DAY_MS).toISOString();
  await env.DB.prepare(
    `INSERT INTO premium_grants (id, user_id, source, days, granted_at, expires_at) VALUES (?, ?, ?, ?, ?, ?)`
  )
    .bind(crypto.randomUUID(), userId, source, days, new Date(now).toISOString(), expiresAt)
    .run();
  return { source, expiresAt };
}

/** The user's own invite code, created on first use. */
export async function referralCodeFor(env, userId, now = Date.now()) {
  await ensureRewardsTables(env);
  const existing = await env.DB.prepare('SELECT code FROM referral_codes WHERE user_id = ?').bind(userId).first();
  if (existing?.code) return String(existing.code);
  for (let attempt = 0; attempt < 5; attempt += 1) {
    const code = randomReferralCode();
    const insert = await env.DB.prepare(
      'INSERT OR IGNORE INTO referral_codes (user_id, code, created_at) VALUES (?, ?, ?)'
    )
      .bind(userId, code, new Date(now).toISOString())
      .run();
    if (Number(insert?.meta?.changes) === 1) return code;
    // Lost a race for this user, or the code collided: re-read and retry.
    const row = await env.DB.prepare('SELECT code FROM referral_codes WHERE user_id = ?').bind(userId).first();
    if (row?.code) return String(row.code);
  }
  throw new Error('Could not create an invite code.');
}

/**
 * Called right after a new vault registers. Gives the new user their month
 * and remembers who invited them. Returns true when a referral was applied.
 */
export async function applyReferralAtSignup(env, newUserId, rawCode, now = Date.now()) {
  const code = normalizeReferralCode(rawCode);
  if (!code || !newUserId) return false;
  await ensureRewardsTables(env);
  const owner = await env.DB.prepare('SELECT user_id FROM referral_codes WHERE code = ?').bind(code).first();
  const referrerId = String(owner?.user_id || '');
  if (!referrerId || referrerId === newUserId) return false;

  const insert = await env.DB.prepare(
    'INSERT OR IGNORE INTO referrals (referred_id, referrer_id, created_at) VALUES (?, ?, ?)'
  )
    .bind(newUserId, referrerId, new Date(now).toISOString())
    .run();
  if (Number(insert?.meta?.changes) !== 1) return false;
  await grantPremium(env, newUserId, 'referred', REFERRAL_REWARD_DAYS, now);
  return true;
}

/**
 * Called after a vault save. Once an invited friend has really used
 * LoginScout (saved enough logins), the person who invited them earns a month.
 */
export async function maybeRewardReferrer(env, userId, accountCount, now = Date.now()) {
  if (Number(accountCount) < REFERRAL_QUALIFY_ACCOUNTS) return false;
  let pending;
  try {
    pending = await env.DB.prepare('SELECT referrer_id FROM referrals WHERE referred_id = ? AND rewarded_at IS NULL')
      .bind(userId)
      .first();
  } catch {
    return false; // No rewards tables yet: nobody was ever referred.
  }
  if (!pending?.referrer_id) return false;

  // Claim the reward first so two saves at once can't pay it twice.
  const claim = await env.DB.prepare('UPDATE referrals SET rewarded_at = ? WHERE referred_id = ? AND rewarded_at IS NULL')
    .bind(new Date(now).toISOString(), userId)
    .run();
  if (Number(claim?.meta?.changes) !== 1) return false;

  const referrerId = String(pending.referrer_id);
  const [stillThere, earned] = await Promise.all([
    env.DB.prepare('SELECT 1 AS ok FROM vault_users WHERE username = ?').bind(referrerId).first(),
    env.DB.prepare(`SELECT COUNT(*) AS count FROM premium_grants WHERE user_id = ? AND source = 'referral'`)
      .bind(referrerId)
      .first()
  ]);
  if (!stillThere || Number(earned?.count || 0) >= REFERRER_MAX_REWARDS) return false;
  await grantPremium(env, referrerId, 'referral', REFERRAL_REWARD_DAYS, now);
  return true;
}

export async function foundingSpotsLeft(env) {
  await ensureRewardsTables(env);
  const row = await env.DB.prepare(`SELECT COUNT(*) AS count FROM premium_grants WHERE source = 'founding'`).first();
  return Math.max(0, FOUNDING_SPOTS - Number(row?.count || 0));
}

export async function hasFoundingReward(env, userId) {
  await ensureRewardsTables(env);
  const row = await env.DB.prepare(`SELECT 1 AS ok FROM premium_grants WHERE user_id = ? AND source = 'founding' LIMIT 1`)
    .bind(userId)
    .first();
  return Boolean(row);
}

/** Everything the Rewards screen shows. */
export async function rewardsStatus(env, userId, origin, now = Date.now()) {
  const code = await referralCodeFor(env, userId, now);
  const [invited, rewarded, grant, spotsLeft, founding] = await Promise.all([
    env.DB.prepare('SELECT COUNT(*) AS count FROM referrals WHERE referrer_id = ?').bind(userId).first(),
    env.DB.prepare(`SELECT COUNT(*) AS count FROM premium_grants WHERE user_id = ? AND source = 'referral'`)
      .bind(userId)
      .first(),
    activeGrant(env, userId, now),
    foundingSpotsLeft(env),
    hasFoundingReward(env, userId)
  ]);
  const monthsEarned = Number(rewarded?.count || 0);
  return {
    code,
    link: `${String(origin || 'https://loginscout.com').replace(/\/+$/, '')}/signup?ref=${code}`,
    invited: Number(invited?.count || 0),
    monthsEarned,
    monthsLeftToEarn: Math.max(0, REFERRER_MAX_REWARDS - monthsEarned),
    rewardDays: REFERRAL_REWARD_DAYS,
    qualifyAccounts: REFERRAL_QUALIFY_ACCOUNTS,
    grant,
    founding: { claimed: founding, spotsLeft, days: FOUNDING_REWARD_DAYS, spots: FOUNDING_SPOTS }
  };
}

export const FEEDBACK_LIMITS = Object.freeze({ minImprove: 20, maxField: 1000 });

/** Validates the founding-member feedback form. Returns { ok, error, answers }. */
export function cleanFoundingFeedback(raw = {}) {
  const field = (value) => String(value ?? '').replace(/\s+/g, ' ').trim().slice(0, FEEDBACK_LIMITS.maxField);
  const rating = Math.round(Number(raw.rating));
  const answers = {
    rating,
    found: field(raw.found),
    useFor: field(raw.useFor),
    improve: field(raw.improve)
  };
  if (!(rating >= 1 && rating <= 5)) return { ok: false, error: 'Pick a rating from 1 to 5.' };
  if (answers.improve.length < FEEDBACK_LIMITS.minImprove) {
    return { ok: false, error: `Tell us a little more about what would make LoginScout better (at least ${FEEDBACK_LIMITS.minImprove} characters).` };
  }
  return { ok: true, answers };
}

export function foundingFeedbackTicket(answers) {
  const stars = '★'.repeat(answers.rating) + '☆'.repeat(5 - answers.rating);
  return {
    category: 'complaint',
    subject: `Founding member feedback · ${stars}`,
    description: [
      `Rating: ${answers.rating}/5`,
      `How they found LoginScout: ${answers.found || '(not answered)'}`,
      `What they use it for: ${answers.useFor || '(not answered)'}`,
      `What would make it better: ${answers.improve}`
    ].join('\n\n')
  };
}
