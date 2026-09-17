import { json } from '../../_shared/auth.js';
import { resolveBillingUser } from '../../_shared/billing.js';
import {
  claimBurnerPurchaseLock,
  consumeBurnerPurchase,
  currentBurnerOrderId,
  getBurnerAccess,
  getOwnedBurnerOrder,
  publicQuotaView,
  reconcileBurnerOrder,
  releaseBurnerPurchaseLock
} from '../../_shared/burner-quota.js';
import {
  fivesimFetch,
  normalizeCountries,
  normalizeProducts,
  POPULAR_COUNTRIES,
  POPULAR_PRODUCTS,
  publicOrderView,
  sanitizeCountry,
  sanitizeOperator,
  sanitizeOrderId,
  sanitizeProduct
} from '../../_shared/fivesim.js';

function errorResponse(err, action) {
  const status = Number(err?.status) || 500;
  const messages = {
    check: 'Couldn’t check for SMS right now. Try again.',
    cancel: 'Couldn’t cancel this number. Try again.',
    finish: 'Couldn’t finish this number. Try again.',
    quota: 'Couldn’t refresh your balance. Try again.'
  };
  return json({ error: status >= 500 ? (messages[action] || 'New numbers are temporarily unavailable. Try again.') : err?.message,
    code: `${action}_failed` }, status, { 'cache-control': 'no-store' });
}

function premiumRequired(access) {
  return json(
    {
      error: access.reason || 'Burner numbers are included with Premium.',
      code: 'premium_required',
      quota: publicQuotaView(access)
    },
    403
  );
}

function quotaExceeded(access) {
  return json(
    {
      error: access.reason || 'Monthly burner quota reached.',
      code: 'quota_exceeded',
      quota: publicQuotaView(access)
    },
    403
  );
}

function purchaseInProgress(access) {
  return json(
    {
      error: 'A burner number purchase is already in progress. Please wait a moment.',
      code: 'purchase_in_progress',
      quota: publicQuotaView(access)
    },
    409
  );
}

async function requireOwnedOrder(env, userId, orderId) {
  const stored = await getOwnedBurnerOrder(env, userId, orderId);
  if (stored) return stored;
  const error = new Error('Burner number not found.');
  error.status = 404;
  throw error;
}

function assertProviderOrder(publicOrder, expectedId) {
  if (publicOrder?.id === expectedId) return publicOrder;
  const error = new Error('The provider returned an invalid burner order.');
  error.status = 502;
  throw error;
}

function mergeStoredSms(publicOrder, storedOrder) {
  if (!publicOrder || publicOrder.sms?.length || !storedOrder?.sms?.length) return publicOrder;
  const sms = storedOrder.sms;
  const latestSms = sms[0] || null;
  return {
    ...publicOrder,
    sms,
    latestSms,
    latestCode: latestSms?.code || '',
    messagePending: false
  };
}

function activationHistoryRows(payload) {
  if (Array.isArray(payload)) return payload;
  if (!payload || typeof payload !== 'object') return [];
  const rows = payload.Data ?? payload.data ?? payload.orders ?? payload.items;
  return Array.isArray(rows) ? rows : [];
}

function mergeProviderSms(publicOrder, recoveredOrder) {
  if (!publicOrder || publicOrder.sms?.length || !recoveredOrder?.sms?.length) return publicOrder;
  const sms = recoveredOrder.sms;
  const latestSms = sms[0] || null;
  return {
    ...publicOrder,
    sms,
    latestSms,
    latestCode: recoveredOrder.latestCode || latestSms?.code || '',
    messagePending: false
  };
}

/**
 * 5sim can briefly report an activation as RECEIVED before its check response
 * includes the message. Its activation history is a second authoritative view
 * of the same order and often already contains that payload. Match by the
 * exact provider order id so an SMS from another activation can never leak.
 */
async function loadProviderOrder(env, orderId) {
  const current = assertProviderOrder(
    publicOrderView(await fivesimFetch(env, `/user/check/${orderId}`, { fresh: true })),
    orderId
  );
  // A provider order can move from RECEIVED-without-payload to TIMEOUT before
  // the next poll. History may still hold the SMS, so recover for every empty
  // activation snapshot rather than only while status remains RECEIVED.
  if (current.sms?.length) return current;

  try {
    const history = await fivesimFetch(env, '/user/orders', {
      fresh: true,
      searchParams: {
        category: 'activation',
        limit: 100,
        offset: 0,
        order: 'id',
        reverse: true
      }
    });
    const recovered = activationHistoryRows(history)
      .map((item) => publicOrderView(item))
      .find((item) => item?.id === orderId);
    return mergeProviderSms(current, recovered);
  } catch {
    // Keep the valid check response. The next poll can retry recovery without
    // turning a temporary history failure into a failed burner-number check.
    return current;
  }
}

async function loadCountries(env) {
  try {
    const payload = await fivesimFetch(env, '/guest/countries', { auth: false });
    const countries = normalizeCountries(payload);
    if (countries.length) return countries;
  } catch {
    // Fall through to popular list.
  }

  try {
    const payload = await fivesimFetch(env, '/countries', { auth: false });
    const countries = normalizeCountries(payload?.countries || payload);
    if (countries.length) return countries;
  } catch {
    // Fall through.
  }

  return POPULAR_COUNTRIES.map((slug) => ({
    slug,
    name: slug.replace(/_/g, ' ').replace(/\b\w/g, (char) => char.toUpperCase()),
    iso: ''
  }));
}

async function loadProducts(env, country, operator) {
  const payload = await fivesimFetch(
    env,
    `/guest/products/${sanitizeCountry(country)}/${sanitizeOperator(operator)}`,
    { auth: false }
  );
  const products = normalizeProducts(payload);
  if (products.length) return products;
  return POPULAR_PRODUCTS.map((slug) => ({
    slug,
    category: 'activation',
    qty: 0,
    price: 0
  }));
}

async function loadPrices(env, { country = '', product = '' } = {}) {
  const searchParams = {};
  if (country) searchParams.country = sanitizeCountry(country);
  if (product) searchParams.product = sanitizeProduct(product);
  return fivesimFetch(env, '/guest/prices', { auth: false, searchParams });
}

/**
 * Repairs legacy usage rows lazily from the provider's authoritative order
 * state. A failed provider check never changes quota; it only leaves the last
 * known server-side count in place until a later successful check.
 */
async function refreshedBurnerAccess(env, userId) {
  let access = await getBurnerAccess(env, userId);
  if (!access.used) return { access, verifiedOrderId: '' };

  const orderId = await currentBurnerOrderId(env, userId);
  if (!orderId) return { access, verifiedOrderId: '' };

  try {
    const storedOrder = await getOwnedBurnerOrder(env, userId, orderId);
    const publicOrder = mergeStoredSms(
      await loadProviderOrder(env, orderId),
      storedOrder
    );
    await reconcileBurnerOrder(env, userId, publicOrder);
    access = await getBurnerAccess(env, userId);
    return { access, verifiedOrderId: publicOrder?.id || '' };
  } catch {
    // Do not refund on an unverified provider state or a provider failure.
  }
  return { access, verifiedOrderId: '' };
}

export async function onRequestPost({ request, env }) {
  let body = {};
  try {
    body = await request.json();
  } catch {
    body = {};
  }

  const user = await resolveBillingUser(request, env, body);
  if (!user?.userId) {
    return json({ error: 'Sign in to use burner numbers.' }, 401);
  }

  const action = String(body.action || 'profile').toLowerCase();
  try {
    // Checking an activation must not trigger quota repair or another order's
    // provider lookup. Only purchasing and explicit quota refresh reconcile it.
    const refreshed = ['buy', 'quota', 'profile'].includes(action)
      ? await refreshedBurnerAccess(env, user.userId)
      : { access: await getBurnerAccess(env, user.userId), verifiedOrderId: '' };
    let access = refreshed.access;
    let quota = publicQuotaView(access);
    if (action === 'quota' || action === 'profile') {
      // Never expose the shared 5sim wallet balance to end users.
      return json({ ready: true, quota });
    }

    if (!access.paid) {
      return premiumRequired(access);
    }

    if (action === 'countries') {
      const countries = await loadCountries(env);
      return json({ ready: true, countries, quota });
    }

    if (action === 'products') {
      const country = sanitizeCountry(body.country || 'usa');
      const operator = sanitizeOperator(body.operator || 'any');
      const products = await loadProducts(env, country, operator);
      return json({ ready: true, country, operator, products, quota });
    }

    if (action === 'prices') {
      const prices = await loadPrices(env, {
        country: body.country || '',
        product: body.product || ''
      });
      return json({ ready: true, prices, quota });
    }

    if (action === 'buy') {
      if (!access.canBuy) return quotaExceeded(access);

      const purchaseLocked = await claimBurnerPurchaseLock(env, user.userId);
      if (!purchaseLocked) return purchaseInProgress(access);

      const country = sanitizeCountry(body.country || 'usa');
      const operator = sanitizeOperator(body.operator || 'any');
      const product = sanitizeProduct(body.product || body.service);
      try {
        const order = await fivesimFetch(
          env,
          `/user/buy/activation/${country}/${operator}/${product}`
        );
        const publicOrder = publicOrderView(order);

        const purchase = await consumeBurnerPurchase(env, user.userId, {
          orderId: publicOrder?.id || '',
          product: publicOrder?.product || product,
          country: publicOrder?.country || country,
          price: publicOrder?.price,
          limit: access.limit
        });

        if (purchase.consumed) {
          await reconcileBurnerOrder(env, user.userId, publicOrder, {
            trustedPurchase: true,
            spendSource: purchase.source
          });
        }

        const nextAccess = await getBurnerAccess(env, user.userId);
        if (!purchase.consumed) {
          // Extremely rare race: 5sim succeeded but quota and extra credits were
          // already used. Still return the number so the user is not charged twice.
          return json({
            ready: true,
            order: publicOrder,
            quota: publicQuotaView(nextAccess),
            warning: 'Monthly quota and extra credits were already used; this purchase still succeeded.'
          });
        }

        return json({
          ready: true,
          order: publicOrder,
          quota: publicQuotaView(nextAccess)
        });
      } finally {
        await releaseBurnerPurchaseLock(env, user.userId);
      }
    }

    if (action === 'check') {
      const id = sanitizeOrderId(body.id || body.orderId);
      const storedOrder = await requireOwnedOrder(env, user.userId, id);
      const publicOrder = mergeStoredSms(await loadProviderOrder(env, id), storedOrder);
      await reconcileBurnerOrder(env, user.userId, publicOrder, { allowRefund: false });
      access = await getBurnerAccess(env, user.userId);
      quota = publicQuotaView(access);
      return json({ ready: true, order: publicOrder, quota });
    }

    if (action === 'cancel') {
      const id = sanitizeOrderId(body.id || body.orderId);
      await requireOwnedOrder(env, user.userId, id);
      let providerStateWasVerified = refreshed.verifiedOrderId === id;
      if (!providerStateWasVerified) {
        try {
          const storedOrder = await requireOwnedOrder(env, user.userId, id);
          const checkedOrder = mergeStoredSms(
            await loadProviderOrder(env, id),
            storedOrder
          );
          await reconcileBurnerOrder(env, user.userId, checkedOrder);
          providerStateWasVerified = Boolean(checkedOrder?.id === id);
        } catch {
          // A cancellation may still be recorded, but without a trustworthy
          // SMS state it must not return a quota credit yet.
        }
      }
      const order = await fivesimFetch(env, `/user/cancel/${id}`);
      const storedOrder = await requireOwnedOrder(env, user.userId, id);
      const publicOrder = mergeStoredSms(assertProviderOrder(publicOrderView(order), id), storedOrder);
      await reconcileBurnerOrder(env, user.userId, publicOrder, {
        allowRefund: providerStateWasVerified
      });
      access = await getBurnerAccess(env, user.userId);
      quota = publicQuotaView(access);
      return json({ ready: true, order: publicOrder, quota });
    }

    if (action === 'finish') {
      const id = sanitizeOrderId(body.id || body.orderId);
      const storedOrder = await requireOwnedOrder(env, user.userId, id);
      const order = await fivesimFetch(env, `/user/finish/${id}`);
      const publicOrder = mergeStoredSms(assertProviderOrder(publicOrderView(order), id), storedOrder);
      await reconcileBurnerOrder(env, user.userId, publicOrder);
      access = await getBurnerAccess(env, user.userId);
      quota = publicQuotaView(access);
      return json({ ready: true, order: publicOrder, quota });
    }

    if (action === 'bootstrap') {
      if (!access.paid) {
        return json({
          ready: true,
          premiumRequired: true,
          quota,
          countries: [],
          products: [],
          country: sanitizeCountry(body.country || 'usa'),
          operator: sanitizeOperator(body.operator || 'any')
        });
      }

      const country = sanitizeCountry(body.country || 'usa');
      const operator = sanitizeOperator(body.operator || 'any');
      const [countriesResult, productsResult] = await Promise.allSettled([
        loadCountries(env),
        loadProducts(env, country, operator)
      ]);

      return json({
        ready: true,
        premiumRequired: false,
        quota,
        countries:
          countriesResult.status === 'fulfilled'
            ? countriesResult.value
            : POPULAR_COUNTRIES.map((slug) => ({
                slug,
                name: slug.replace(/_/g, ' ').replace(/\b\w/g, (char) => char.toUpperCase()),
                iso: ''
              })),
        products:
          productsResult.status === 'fulfilled'
            ? productsResult.value
            : POPULAR_PRODUCTS.map((slug) => ({
                slug,
                category: 'activation',
                qty: 0,
                price: 0
              })),
        country,
        operator
      });
    }

    return json({ error: `Unknown action: ${action}` }, 400);
  } catch (err) {
    return errorResponse(err, action);
  }
}
