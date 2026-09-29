/**
 * Destination and content guards for private-number SMS and voice.
 * Provider-agnostic: Telnyx, Sinch, and the mock provider all use this.
 * Number helpers live in src/lib/phone-destination.js so the browser can
 * pre-check; this file never imports the provider module (the provider
 * imports escapeXml from here).
 */

export {
  classifyDestination,
  destinationDigits,
  isEmergencyNumber,
  isN11Number,
  isPremiumRate,
  isShortCode,
  isStartKeyword,
  isStopKeyword,
  isTollFreeNumber,
  isUsCaAreaCode,
  phoneError,
  START_KEYWORDS,
  STOP_KEYWORDS,
  toE164Nanp,
  TOLL_FREE_NPAS
} from '../../src/lib/phone-destination.js';

export function sanitizeSmsBody(value) {
  return String(value ?? '')
    .replace(/\r\n/g, '\n')
    .slice(0, 1600)
    .trim();
}

export function escapeXml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}
