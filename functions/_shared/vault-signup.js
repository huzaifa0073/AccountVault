/**
 * What happens once a new vault row exists: usage, where the signup came from,
 * a friend's referral, and the one-time welcome email. Shared by /api/vault
 * register and the AI connector, which creates the vault for people who connect
 * an AI app before they ever opened LoginScout.
 */
import { recordVaultUsage } from './billing.js';
import { applyReferralAtSignup } from './rewards.js';
import { recordSignupSource } from './signup-sources.js';
import { scheduleWelcomeEmail } from './welcome-email.js';

/** @returns {Promise<boolean>} whether a referral was applied */
export async function finishVaultSignup(env, waitUntil, { username, accountCount = 0, provider, attribution, referral }) {
  await recordVaultUsage(env, username, accountCount);
  await recordSignupSource(env, username, attribution, { provider });
  const referred = await applyReferralAtSignup(env, username, referral).catch((error) => {
    console.error('referral at signup failed', error?.message || error);
    return false;
  });
  // First Google signup only. waitUntil keeps the send alive; signup still returns.
  if (provider === 'google') {
    scheduleWelcomeEmail(waitUntil, env, {
      userId: username,
      email: username,
      provider
    });
  }
  return referred;
}
