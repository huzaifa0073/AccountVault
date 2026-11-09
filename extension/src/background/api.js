import { API_BASE } from '../shared/config.js';

export class ApiError extends Error {
  constructor(message, { status = 0, code = '', data = {} } = {}) {
    super(message);
    this.status = status;
    this.code = code;
    this.data = data;
  }
}

/**
 * JSON request to the LoginScout API. `cookies: false` leaves the site session
 * cookie off, so a username + PIN vault is never mistaken for a signed-in one.
 */
export async function api(pathname, { body, cookies = true } = {}) {
  let response;
  try {
    response = await fetch(`${API_BASE}${pathname}`, {
      method: body ? 'POST' : 'GET',
      credentials: cookies ? 'include' : 'omit',
      cache: 'no-store',
      headers: body ? { 'content-type': 'application/json' } : undefined,
      body: body ? JSON.stringify(body) : undefined,
      signal: AbortSignal.timeout(15_000)
    });
  } catch {
    throw new ApiError('LoginScout is not reachable right now. Check your connection.', { code: 'offline' });
  }

  const raw = await response.text();
  let data = {};
  try {
    data = raw ? JSON.parse(raw) : {};
  } catch {
    data = {};
  }
  if (!response.ok) {
    throw new ApiError(data.error || 'LoginScout could not finish that. Try again.', {
      status: response.status,
      code: data.code || '',
      data
    });
  }
  return data;
}
