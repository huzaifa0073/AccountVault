/**
 * Open a confirmation link in the user's own browser after a tap.
 * Never fetch or visit the URL from a worker or this module.
 */

import { hostnameOf, MAX_VERIFICATION_URL_LENGTH, parseHttpUrl } from './extract.js';

export function verificationOpenPlan(url) {
  const raw = String(url || '').trim();
  if (raw.length > MAX_VERIFICATION_URL_LENGTH) {
    return { ok: false, href: '', domain: '', reason: 'too_long' };
  }
  const parsed = parseHttpUrl(url);
  if (!parsed) {
    return { ok: false, href: '', domain: '', reason: 'not_http' };
  }
  if (parsed.href.length > MAX_VERIFICATION_URL_LENGTH) {
    return { ok: false, href: '', domain: '', reason: 'too_long' };
  }
  return {
    ok: true,
    href: parsed.href,
    domain: hostnameOf(parsed.href),
    reason: ''
  };
}

/**
 * @param {string} url
 * @param {{ open?: typeof window.open }} [options]
 */
export function openVerificationLink(url, options = {}) {
  const plan = verificationOpenPlan(url);
  if (!plan.ok) return { opened: false, domain: '', href: '', reason: plan.reason };
  const open =
    options.open ||
    (typeof window !== 'undefined' && typeof window.open === 'function' ? window.open.bind(window) : null);
  if (!open) return { opened: false, domain: plan.domain, href: plan.href, reason: 'no_opener' };
  const child = open(plan.href, '_blank', 'noopener,noreferrer');
  if (child) {
    try {
      child.opener = null;
    } catch {
      /* some browsers freeze opener after noopener */
    }
  }
  return { opened: true, domain: plan.domain, href: plan.href, reason: '' };
}
