import { json } from '../../_shared/auth.js';
import { resolveBillingUser } from '../../_shared/billing.js';
import {
  burnerOrderHasSms,
  claimBurnerPurchaseLock,
  consumeBurnerPurchase,
  currentBurnerOrderId,
  getBurnerAccess,
  getOwnedBurnerOrder,
  isClosedUnusedBurnerOrder,
  publicQuotaView,
  reconcileBurnerOrder,
  releaseBurnerPurchaseLock,
  unsettledBurnerOrderIds
} from '../../_shared/burner-quota.js';
import {
  fivesimFetch,
  normalizeCountries,
  normalizeProducts,
  POPULAR_COUNTRIES,
  POPULAR_PRODUCTS,
  loadActivationOrder,
  providerErrorCode,
  publicOrderView,
  sanitizeCountry,
  sanitizeOperator,
  sanitizeOrderId,
  sanitizeProduct
} from '../../_shared/fivesim.js';

const NO_STORE = { 'cache-control': 'no-store' };
const UNAVAILABLE = 'New numbers are temporarily unavailable. Try again in a few minutes.';

const ACTION_FAILURES = {
  check: 'Couldn’t check for a code right now. Try again.',
  cancel: 'Couldn’t cancel this number. Try again.',
  finish: 'Couldn’t finish this number. Try again.',
  quota: 'Couldn’t refresh your balance. Try again.'
};

/** What a user sees for each known 5sim error. 5sim's own wording is never shown. */
const PROVIDER_ERRORS = {
  order_has_sms: [409, 'This number already got a code, so it can’t be canceled.'],
  order_no_sms: [409, 'No code has arrived yet, so there’s nothing to finish. Cancel the number instead to get a refund.'],
  order_closed: [409, 'This number has already closed.'],
  no_numbers: [409, 'No numbers are available for this service in this country right now. Try another country, or another operator under Advanced options.'],
  bad_selection: [400, 'This service isn’t offered in that country. Pick another country or service.'],
  unsupported_order: [409, 'This number can’t be changed from LoginScout.'],
  provider_unavailable: [503, UNAVAILABLE]
};

function errorResponse(err, action) {
  const code = providerErrorCode(err);
  if (code === 'provider_unavailable') console.error(`5sim unavailable during ${action}: ${err.message}`);
  if (PROVIDER_ERRORS[code]) {
    const [status, message] = PROVIDER_ERRORS[code];
    return json({ error: message, code }, status, NO_STORE);
  }
  const status = Number(err?.status) || 500;
  if (err?.provider || status >= 500) {
    // An unexpected 5sim reply is our problem to fix, not the user's.
    return json(
      { error: ACTION_FAILURES[action] || UNAVAILABLE, code: `${action}_failed` },
      status >= 500 ? status : 502,
      NO_STORE
    );
  }
  return json({ error: err?.message, code: `${action}_failed` }, status, NO_STORE);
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
      error: 'Your last number is still being set up. Wait a moment, then try again.',
      code: 'purchase_in_progress',
      quota: publicQuotaView(access)
    },
    409
  );
}

async function requireOwnedOrder(env, userId, orderId) {
  const stored = await getOwnedBurnerOrder(env, userId, orderId);
  if (stored) return stored;
  const error = new Error('We couldn’t find this number on your account.');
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

async function loadProviderOrder(env, orderId) {
  return assertProviderOrder(await loadActivationOrder(env, orderId), orderId);
}

async function loadCountries(env) {
  try {
    const payload = await fivesimFetch(env, '/guest/countries', { auth: false });
    const countries = normalizeCountries(payload);
    if (countries.length) return countries;
  } catch (err) {
    console.warn('5sim /guest/countries failed; trying /countries', err?.status || '', err?.message || err);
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

/**
 * Refunds this month's numbers that closed without a code while nobody was
 * watching (timed out, or closed early by 5sim). Each one is confirmed with
 * 5sim first, including its message history, so a late code still counts.
 * A provider failure leaves the number for the next visit.
 */
async function refundClosedUnusedOrders(env, userId) {
  const ids = await unsettledBurnerOrderIds(env, userId);
  const outcomes = await Promise.allSettled(
    ids.map(async (id) => {
      const storedOrder = await getOwnedBurnerOrder(env, userId, id);
      const publicOrder = mergeStoredSms(await loadProviderOrder(env, id), storedOrder);
      const { refunded } = await reconcileBurnerOrder(env, userId, publicOrder);
      return refunded ? { orderId: id, source: storedOrder?.spendSource || 'quota' } : null;
    })
  );
  return outcomes.map((outcome) => (outcome.status === 'fulfilled' ? outcome.value : null)).filter(Boolean);
}

/** Don't let catch-up refunds hold the first page load past a few seconds. */
const BOOTSTRAP_REFUND_WAIT_MS = 4000;

async function refundsBeforeAction(env, userId, action, waitUntil) {
  if (!['bootstrap', 'buy', 'quota', 'profile'].includes(action)) return [];
  const work = refundClosedUnusedOrders(env, userId);
  if (action !== 'bootstrap') return work;

  let timer;
  const finished = await Promise.race([
    work.then((refunds) => ({ refunds })).catch(() => ({ refunds: [] })),
    new Promise((resolve) => {
      timer = setTimeout(() => resolve({ timedOut: true }), BOOTSTRAP_REFUND_WAIT_MS);
    })
  ]);
  clearTimeout(timer);
  if (!finished.timedOut) return finished.refunds;
  // Pages can finish the writes after the response; tests have no waitUntil,
  // so keep awaiting and still return any refunds that land.
  if (typeof waitUntil === 'function') {
    waitUntil(work.catch(() => []));
    return [];
  }
  return work.catch(() => []);
}

export async function onRequestPost({ request, env, waitUntil }) {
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
    // Opening the page, refreshing the balance or buying first refunds numbers
    // that closed without a code while nobody was watching.
    const refunds = await refundsBeforeAction(env, user.userId, action, waitUntil);
    const refundNotice = refunds.length ? { refunds } : {};
    // Checking an activation must not trigger quota repair or another order's
    // provider lookup. Only purchasing and explicit quota refresh reconcile it.
    const refreshed = ['buy', 'quota', 'profile'].includes(action)
      ? await refreshedBurnerAccess(env, user.userId)
      : { access: await getBurnerAccess(env, user.userId), verifiedOrderId: '' };
    let access = refreshed.access;
    let quota = publicQuotaView(access);
    if (action === 'quota' || action === 'profile') {
      // Never expose the shared 5sim wallet balance to end users.
      return json({ ready: true, quota, ...refundNotice });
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
            warning: 'Number ready. Your balance was already used up, so this one wasn’t charged.'
          });
        }

        return json({
          ready: true,
          // spendSource lets the app say what a cancel would give back.
          order: { ...publicOrder, spendSource: purchase.source },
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
      // A check only refunds a number that closed without a code. That state
      // comes from a fresh 5sim lookup that also searched its message history.
      const outcome = await reconcileBurnerOrder(env, user.userId, publicOrder, {
        allowRefund: isClosedUnusedBurnerOrder(publicOrder)
      });
      access = await getBurnerAccess(env, user.userId);
      quota = publicQuotaView(access);
      return json({
        ready: true,
        order: { ...publicOrder, spendSource: storedOrder.spendSource || '' },
        quota,
        ...(outcome.refunded ? { refund: { refunded: true, source: storedOrder.spendSource || 'quota' } } : {})
      });
    }

    if (action === 'cancel') {
      const id = sanitizeOrderId(body.id || body.orderId);
      await requireOwnedOrder(env, user.userId, id);
      let providerStateWasVerified = refreshed.verifiedOrderId === id;
      if (!providerStateWasVerified) {
        let checkedOrder = null;
        try {
          const storedOrder = await requireOwnedOrder(env, user.userId, id);
          checkedOrder = mergeStoredSms(
            await loadProviderOrder(env, id),
            storedOrder
          );
          await reconcileBurnerOrder(env, user.userId, checkedOrder);
          providerStateWasVerified = Boolean(checkedOrder?.id === id);
        } catch {
          // A cancellation may still be recorded, but without a trustworthy
          // SMS state it must not return a quota credit yet.
        }
        if (providerStateWasVerified && burnerOrderHasSms(checkedOrder)) {
          // 5sim refuses to cancel once a code arrived. Say so and hand back
          // the code instead of asking the provider anyway.
          access = await getBurnerAccess(env, user.userId);
          return json(
            { error: PROVIDER_ERRORS.order_has_sms[1], code: 'order_has_sms', order: checkedOrder, quota: publicQuotaView(access) },
            409,
            NO_STORE
          );
        }
      }
      const order = await fivesimFetch(env, `/user/cancel/${id}`);
      const storedOrder = await requireOwnedOrder(env, user.userId, id);
      const publicOrder = mergeStoredSms(assertProviderOrder(publicOrderView(order), id), storedOrder);
      const outcome = await reconcileBurnerOrder(env, user.userId, publicOrder, {
        allowRefund: providerStateWasVerified
      });
      access = await getBurnerAccess(env, user.userId);
      quota = publicQuotaView(access);
      return json({
        ready: true,
        order: publicOrder,
        quota,
        refund: {
          refunded: outcome.refunded,
          source: storedOrder.spendSource || 'quota',
          pending: !providerStateWasVerified
        }
      });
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
        ...refundNotice,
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
