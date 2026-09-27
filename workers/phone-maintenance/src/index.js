/**
 * Cron trigger for private-number upkeep. All the logic lives in the Pages
 * Function at MAINTENANCE_URL; this Worker only calls it once a day.
 */
async function runMaintenance(env) {
  const secret = String(env.PHONE_MAINTENANCE_SECRET || '').trim();
  if (!secret) throw new Error('PHONE_MAINTENANCE_SECRET is not set.');
  const response = await fetch(env.MAINTENANCE_URL, {
    method: 'POST',
    headers: { authorization: `Bearer ${secret}` }
  });
  const body = await response.text();
  if (!response.ok) throw new Error(`Maintenance failed (${response.status}): ${body.slice(0, 300)}`);
  console.log('phone maintenance', body.slice(0, 500));
}

export default {
  async scheduled(_controller, env, ctx) {
    ctx.waitUntil(runMaintenance(env));
  }
};
