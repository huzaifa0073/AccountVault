import { json } from './auth.js';

/**
 * The Android app (Google Play) is consumption-only: nothing can be bought or
 * changed there. Its pages send this header with billing calls. Keep the name in
 * sync with src/app/android-app-mode.js.
 */
export const ANDROID_APP_HEADER = 'x-loginscout-app';

/** @param {Request} request */
export function isAndroidAppRequest(request) {
  return String(request?.headers?.get(ANDROID_APP_HEADER) || '').trim().toLowerCase() === 'android';
}

/** 403 for checkout and billing-portal calls made from the Android app. */
export function androidAppPurchaseRefused() {
  return json({ error: 'Plans can’t be bought or changed in the app.', code: 'android_app' }, 403);
}
