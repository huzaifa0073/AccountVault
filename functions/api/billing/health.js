import { json } from '../../_shared/auth.js';

const PRICE_KEYS = [
  'STRIPE_PRICE_PREMIUM_MONTHLY',
  'STRIPE_PRICE_PREMIUM_YEARLY',
  'STRIPE_PRICE_PRO_MONTHLY',
  'STRIPE_PRICE_PRO_YEARLY'
];

export async function onRequestGet({ env }) {
  const configured = {
    stripeSecret: Boolean(env.STRIPE_SECRET_KEY),
    webhookSecret: Boolean(env.STRIPE_WEBHOOK_SECRET),
    prices: Object.fromEntries(PRICE_KEYS.map((key) => [key, Boolean(env[key])]))
  };
  const ready = configured.stripeSecret && Object.values(configured.prices).every(Boolean);
  return json({ ready, ...configured }, ready ? 200 : 503);
}
