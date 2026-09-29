/**
 * Destination and content guards for private-number SMS and voice.
 * Provider-agnostic: Telnyx, Sinch, and the mock provider all use this.
 * Number helpers are duplicated on purpose so this file never imports the
 * provider module (the provider imports escapeXml from here).
 */

const NANP_E164 = /^\+1[2-9]\d{2}[2-9]\d{6}$/;

function normalizeUsNumber(value) {
  const digits = String(value ?? '').replace(/\D/g, '');
  const national = digits.length === 11 && digits.startsWith('1') ? digits.slice(1) : digits;
  const e164 = `+1${national}`;
  return national.length === 10 && NANP_E164.test(e164) ? e164 : '';
}

export const STOP_KEYWORDS = Object.freeze(['stop', 'stopall', 'unsubscribe', 'cancel', 'end', 'quit', 'arret', 'arrêt']);
export const START_KEYWORDS = Object.freeze(['start', 'unstop', 'yes']);

/** NPA prefixes that are premium, personal, or otherwise not person-to-person. */
const BLOCKED_NPA = new Set(['500', '700', '900', '976']);

/** 911 / 933-style numbers we never originate to. */
const EMERGENCY_DIGITS = new Set(['911', '933', '988', '112']);

const N11 = new Set(['211', '311', '411', '511', '611', '711', '811', '911']);

export function phoneError(message, status = 400, code = 'invalid') {
  const error = new Error(message);
  error.status = status;
  error.code = code;
  return error;
}

/** Digits only, stripped of formatting. */
export function destinationDigits(value) {
  return String(value ?? '').replace(/\D/g, '');
}

function nationalDigits(digits) {
  if (digits.length === 11 && digits.startsWith('1')) return digits.slice(1);
  return digits;
}

export function isStopKeyword(text) {
  const value = String(text || '')
    .trim()
    .toLowerCase()
    .replace(/[!.]+$/g, '');
  return STOP_KEYWORDS.includes(value);
}

export function isStartKeyword(text) {
  const value = String(text || '')
    .trim()
    .toLowerCase()
    .replace(/[!.]+$/g, '');
  return START_KEYWORDS.includes(value);
}

export function isEmergencyNumber(value) {
  const digits = destinationDigits(value);
  const national = nationalDigits(digits);
  if (EMERGENCY_DIGITS.has(digits) || EMERGENCY_DIGITS.has(national)) return true;
  if (digits === '1911' || digits === '1933' || digits === '1988') return true;
  return false;
}

export function isN11Number(value) {
  const digits = destinationDigits(value);
  const national = nationalDigits(digits);
  return N11.has(digits) || N11.has(national);
}

export function isShortCode(value) {
  const digits = destinationDigits(value);
  const national = nationalDigits(digits);
  return national.length >= 3 && national.length <= 6 && !isEmergencyNumber(value);
}

export function isPremiumRate(value) {
  const digits = destinationDigits(value);
  const national = nationalDigits(digits);
  if (national.length !== 10) return false;
  return BLOCKED_NPA.has(national.slice(0, 3));
}

/**
 * Classify a user-entered destination for SMS or voice.
 * Only US/Canada NANP numbers are allowed. Emergency, short codes,
 * premium-rate, and international numbers are rejected with a stable code.
 *
 * @returns {{ ok: true, e164: string } | { ok: false, code: string, message: string }}
 */
export function classifyDestination(value, { kind = 'sms' } = {}) {
  const trimmed = String(value ?? '').trim();
  if (!trimmed) {
    return { ok: false, code: 'invalid_number', message: 'Enter a US or Canadian number.' };
  }
  if (isEmergencyNumber(trimmed)) {
    return {
      ok: false,
      code: 'emergency_blocked',
      message:
        kind === 'call'
          ? 'Emergency calling isn’t supported on this number. Use your regular phone for 911.'
          : 'This number can’t send texts to emergency services. Use your regular phone.'
    };
  }
  if (isShortCode(trimmed) || isN11Number(trimmed)) {
    return {
      ok: false,
      code: 'short_code_blocked',
      message: 'Short codes and N11 numbers aren’t supported. US and Canadian mobile/landline numbers only.'
    };
  }
  if (isPremiumRate(trimmed)) {
    return {
      ok: false,
      code: 'premium_blocked',
      message: 'Premium-rate numbers aren’t supported.'
    };
  }
  const e164 = normalizeUsNumber(trimmed);
  if (!e164 || !NANP_E164.test(e164)) {
    const digits = destinationDigits(trimmed);
    if (digits.length > 11 || (digits.length >= 10 && !digits.startsWith('1') && digits.length !== 10)) {
      return {
        ok: false,
        code: 'international_blocked',
        message: 'This number only texts and calls US and Canadian numbers.'
      };
    }
    return {
      ok: false,
      code: 'invalid_number',
      message: 'Enter a valid US or Canadian number.'
    };
  }
  if (isPremiumRate(e164)) {
    return { ok: false, code: 'premium_blocked', message: 'Premium-rate numbers aren’t supported.' };
  }
  return { ok: true, e164 };
}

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
