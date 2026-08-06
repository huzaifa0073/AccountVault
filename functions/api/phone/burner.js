import { json } from '../../_shared/auth.js';
import { resolveBillingUser } from '../../_shared/billing.js';
import {
  fivesimFetch,
  normalizeCountries,
  normalizeProducts,
  POPULAR_COUNTRIES,
  POPULAR_PRODUCTS,
  publicOrderView,
  publicProfileView,
  sanitizeCountry,
  sanitizeOperator,
  sanitizeOrderId,
  sanitizeProduct
} from '../../_shared/fivesim.js';

function errorResponse(err) {
  const status = Number(err?.status) || 500;
  return json({ error: err?.message || 'Burner numbers are temporarily unavailable.' }, status);
}

async function loadProfile(env) {
  const profile = await fivesimFetch(env, '/user/profile');
  return publicProfileView(profile);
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
    if (action === 'profile') {
      const profile = await loadProfile(env);
      return json({ ready: true, profile });
    }

    if (action === 'countries') {
      const countries = await loadCountries(env);
      return json({ ready: true, countries });
    }

    if (action === 'products') {
      const country = sanitizeCountry(body.country || 'usa');
      const operator = sanitizeOperator(body.operator || 'any');
      const products = await loadProducts(env, country, operator);
      return json({ ready: true, country, operator, products });
    }

    if (action === 'prices') {
      const prices = await loadPrices(env, {
        country: body.country || '',
        product: body.product || ''
      });
      return json({ ready: true, prices });
    }

    if (action === 'buy') {
      const country = sanitizeCountry(body.country || 'usa');
      const operator = sanitizeOperator(body.operator || 'any');
      const product = sanitizeProduct(body.product || body.service);
      const order = await fivesimFetch(
        env,
        `/user/buy/activation/${country}/${operator}/${product}`
      );
      const profile = await loadProfile(env).catch(() => null);
      return json({
        ready: true,
        order: publicOrderView(order),
        profile
      });
    }

    if (action === 'check') {
      const id = sanitizeOrderId(body.id || body.orderId);
      const order = await fivesimFetch(env, `/user/check/${id}`);
      return json({ ready: true, order: publicOrderView(order) });
    }

    if (action === 'cancel') {
      const id = sanitizeOrderId(body.id || body.orderId);
      const order = await fivesimFetch(env, `/user/cancel/${id}`);
      const profile = await loadProfile(env).catch(() => null);
      return json({ ready: true, order: publicOrderView(order), profile });
    }

    if (action === 'finish') {
      const id = sanitizeOrderId(body.id || body.orderId);
      const order = await fivesimFetch(env, `/user/finish/${id}`);
      const profile = await loadProfile(env).catch(() => null);
      return json({ ready: true, order: publicOrderView(order), profile });
    }

    if (action === 'bootstrap') {
      const country = sanitizeCountry(body.country || 'usa');
      const operator = sanitizeOperator(body.operator || 'any');
      const [profileResult, countriesResult, productsResult] = await Promise.allSettled([
        loadProfile(env),
        loadCountries(env),
        loadProducts(env, country, operator)
      ]);

      if (profileResult.status === 'rejected') throw profileResult.reason;

      return json({
        ready: true,
        profile: profileResult.value,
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
    return errorResponse(err);
  }
}
