/* global __LS_API_BASE__ */
/** LoginScout origin the extension talks to. Set at build time (see scripts/build-extension.mjs). */
export const API_BASE = typeof __LS_API_BASE__ === 'string' ? __LS_API_BASE__ : 'https://loginscout.com';

export const APP_URL = `${API_BASE}/app`;
export const PRICING_URL = `${API_BASE}/pricing`;
export const TEMP_MAIL_URL = `${API_BASE}/app/temp-mail`;
