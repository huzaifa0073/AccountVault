/**
 * Finds sign-in, sign-up and change-password forms on a page, reads what was
 * typed into them, and fills them. Works with plain forms, <form>-less
 * single-page apps, multi-step logins and open shadow DOM.
 */

const TEXT_TYPES = new Set(['text', 'email', 'tel', 'url', '']);
const EMAIL_HINT = /e-?mail/i;
const USERNAME_HINT = /user(?:name)?|login|nick|handle|display.?name|gamertag|screen.?name|account.?name|alias/i;
const IDENTIFIER_HINT = /user|e-?mail|login|account|phone|mobile|identifier|handle|nick|signin/i;
const SKIP_HINT = /search|query|captcha|coupon|promo|voucher|zip|postal|card.?number|cvv|cvc|expir|street|city|amount|quantity|first.?name|last.?name|full.?name|birth|\bage\b|gift/i;
const OTP_HINT = /one.?time|otp|verif|security.?code|auth.?code|2fa|mfa|totp|passcode|\bcode\b|token|pin\b/i;
const SIGNUP_TEXT = /sign\s*up|register|registration|create\s+(?:an\s+|your\s+|a\s+)?(?:new\s+)?account|join\b|join\s+now|get\s+started|new\s+account|enroll|signup/i;
const LOGIN_TEXT = /log\s*in|sign\s*in|log\s*on|signin|login/i;
const SUBMIT_TEXT = /log\s*in|sign\s*in|sign\s*up|register|create|join|continue|next|submit|enter|confirm|save|start|go\b|done|verify|weiter|anmelden|connexion|iniciar|entrar|accedi/i;
const NOT_SUBMIT_TEXT = /forgot|reset|show|hide|reveal|google|apple|facebook|microsoft|discord|github|twitter|steam|passkey|qr|cancel|back\b|terms|privacy|help/i;

/** Inputs that were password fields when we first saw them, even if "show password" made them text. */
const passwordInputs = new WeakSet();
/** Last non-empty value of each tracked input. Some sites clear fields as they submit. */
const lastValues = new WeakMap();

export function hintText(input) {
  const labels = input.labels ? [...input.labels].map((label) => label.textContent || '') : [];
  return [
    input.name,
    input.id,
    input.getAttribute('autocomplete'),
    input.getAttribute('placeholder'),
    input.getAttribute('aria-label'),
    input.getAttribute('data-testid'),
    ...labels
  ]
    .filter(Boolean)
    .join(' ')
    .slice(0, 400);
}

function autocomplete(input) {
  return String(input.getAttribute('autocomplete') || '').toLowerCase();
}

export function isVisible(element) {
  if (!element?.isConnected || element.disabled) return false;
  const rect = element.getBoundingClientRect();
  if (rect.width < 4 || rect.height < 4) return false;
  const style = getComputedStyle(element);
  return style.visibility !== 'hidden' && style.display !== 'none' && Number(style.opacity) > 0.05;
}

const SHADOW_WALK_MS = 3000;
let shadowRoots = [];
let shadowWalkAt = 0;

function collectShadowRoots(root, into) {
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_ELEMENT);
  let visited = 0;
  for (let node = walker.nextNode(); node && visited < 20000; node = walker.nextNode(), visited += 1) {
    if (node.shadowRoot) {
      into.push(node.shadowRoot);
      collectShadowRoots(node.shadowRoot, into);
    }
  }
  return into;
}

/**
 * Open shadow roots on the page. Walking the whole DOM is the costly part of a
 * scan, so it happens at most every few seconds; known roots are reused between.
 */
function openShadowRoots() {
  if (Date.now() - shadowWalkAt > SHADOW_WALK_MS) {
    shadowRoots = collectShadowRoots(document, []);
    shadowWalkAt = Date.now();
  }
  return shadowRoots.filter((root) => root.host.isConnected);
}

/** Every element matching `selector` in `root`, including inside open shadow roots. */
export function deepQueryAll(selector, root = document) {
  const found = [...root.querySelectorAll(selector)];
  for (const shadow of openShadowRoots()) {
    if (shadow !== root && (root === document || root.contains(shadow.host))) found.push(...shadow.querySelectorAll(selector));
  }
  return found;
}

function isPasswordInput(input) {
  if (input.type === 'password') {
    passwordInputs.add(input);
    return true;
  }
  return passwordInputs.has(input) && input.type === 'text';
}

function isTextInput(input) {
  return input instanceof HTMLInputElement && TEXT_TYPES.has(input.type) && !isPasswordInput(input);
}

export function isEmailField(input) {
  if (!input) return false;
  return input.type === 'email' || autocomplete(input).includes('email') || EMAIL_HINT.test(hintText(input));
}

function isUsernameField(input) {
  if (!input) return false;
  return autocomplete(input).includes('username') || (USERNAME_HINT.test(hintText(input)) && !EMAIL_HINT.test(hintText(input)));
}

function isOtpField(input) {
  return autocomplete(input) === 'one-time-code' || (OTP_HINT.test(hintText(input)) && !IDENTIFIER_HINT.test(hintText(input)));
}

function before(a, b) {
  return Boolean(a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING);
}

function rootOf(element) {
  const root = element.getRootNode();
  return root instanceof ShadowRoot ? root : document;
}

/** The form a field belongs to, or for <form>-less pages the nearest ancestor holding a button. */
export function containerFor(input) {
  const form = input.form || input.closest('form');
  if (form) return form;
  let node = input.parentElement;
  for (let depth = 0; node && depth < 8; depth += 1, node = node.parentElement) {
    if (node.querySelector('button, input[type="submit"], [role="button"]')) return node;
  }
  return rootOf(input) === document ? document.body : input.parentElement || document.body;
}

function textInputsIn(container) {
  return deepQueryAll('input', container).filter(
    (input) => isTextInput(input) && isVisible(input) && !SKIP_HINT.test(hintText(input)) && !isOtpField(input)
  );
}

function describe(container) {
  const submit = container.querySelector('button[type="submit"], input[type="submit"], button:not([type])');
  return [
    container.getAttribute?.('action'),
    container.id,
    container.getAttribute?.('name'),
    container.getAttribute?.('class'),
    container.getAttribute?.('aria-label'),
    submit?.textContent,
    submit?.value,
    container.querySelector?.('h1, h2, h3, legend')?.textContent
  ]
    .filter(Boolean)
    .join(' ')
    .slice(0, 600);
}

function classify(container, passwords, textInputs) {
  const modes = passwords.map(autocomplete);
  const hasNew = modes.some((mode) => mode.includes('new-password'));
  const hasCurrent = modes.some((mode) => mode.includes('current-password'));
  if (passwords.length >= 3 || (hasNew && hasCurrent)) return 'change';
  if (passwords.length === 2 || hasNew) return 'signup';
  if (hasCurrent) return 'login';

  const text = `${describe(container)} ${location.pathname} ${document.title}`;
  const signup = SIGNUP_TEXT.test(text);
  const login = LOGIN_TEXT.test(text);
  if (signup && !login) return 'signup';
  if (textInputs.length >= 3) return 'signup';
  if (signup && login) return SIGNUP_TEXT.test(describe(container)) ? 'signup' : 'login';
  return 'login';
}

/**
 * @typedef {{
 *   container: Element,
 *   kind: 'login' | 'signup' | 'change' | 'identifier',
 *   passwords: HTMLInputElement[],
 *   identifier: HTMLInputElement | null,
 *   email: HTMLInputElement | null,
 *   username: HTMLInputElement | null
 * }} FormRecord
 */

/** @returns {FormRecord[]} */
export function scanForms() {
  const passwords = deepQueryAll('input').filter((input) => isPasswordInput(input) && isVisible(input));
  const groups = new Map();
  for (const input of passwords) {
    const container = containerFor(input);
    if (!groups.has(container)) groups.set(container, []);
    groups.get(container).push(input);
  }

  const records = [];
  for (const [container, fields] of groups) {
    const texts = textInputsIn(container);
    const first = fields[0];
    const preceding = texts.filter((input) => before(input, first));
    const kind = classify(container, fields, texts);
    // Sign-up forms often ask for the email after the password; sign-in forms never do.
    const pool = kind === 'signup' ? texts : preceding;
    const email = pool.find(isEmailField) || null;
    const username = pool.find((input) => input !== email && isUsernameField(input)) || null;
    const named = preceding.find((input) => autocomplete(input).includes('username'));
    const identifier =
      named ||
      email ||
      username ||
      pool.filter((input) => IDENTIFIER_HINT.test(hintText(input))).pop() ||
      preceding[preceding.length - 1] ||
      null;
    records.push({ container, kind, passwords: fields, identifier, email, username });
  }

  // Step one of a multi-step sign-in: a lone username or email box with a button.
  if (!records.length) {
    for (const input of deepQueryAll('input')) {
      if (!isTextInput(input) || !isVisible(input)) continue;
      const hint = hintText(input);
      const looksLikeLogin =
        autocomplete(input).includes('username') || input.type === 'email' || (IDENTIFIER_HINT.test(hint) && !SKIP_HINT.test(hint));
      if (!looksLikeLogin) continue;
      const container = containerFor(input);
      if (records.some((record) => record.container === container)) continue;
      if (textInputsIn(container).length > 2) continue;
      records.push({ container, kind: 'identifier', passwords: [], identifier: input, email: null, username: null });
    }
  }
  return records;
}

/* ---------- reading values ---------- */

export function rememberValue(input) {
  if (input instanceof HTMLInputElement && input.value) lastValues.set(input, input.value);
}

function valueOf(input) {
  if (!input) return '';
  return String(input.value || lastValues.get(input) || '').trim();
}

/** What the user typed into a form, ready to send to the vault. */
export function readCapture(record) {
  const passwordField =
    record.kind === 'change'
      ? record.passwords.find((input) => autocomplete(input).includes('new-password')) || record.passwords[1]
      : record.passwords[0];
  const password = passwordField ? String(passwordField.value || lastValues.get(passwordField) || '') : '';

  let username = '';
  let email = '';
  if (record.kind === 'signup') {
    email = valueOf(record.email);
    username = valueOf(record.username);
    if (!email && !username) username = valueOf(record.identifier);
  } else if (record.identifier) {
    const value = valueOf(record.identifier);
    if (isEmailField(record.identifier) && value.includes('@')) email = value;
    else username = value;
  }
  return { kind: record.kind, username, email, password };
}

/* ---------- filling ---------- */

const nativeValueSetter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set;

/** Sets a value the way typing would, so React, Vue and friends notice. */
export function fillInput(input, value) {
  if (!input || value == null) return;
  input.focus({ preventScroll: true });
  nativeValueSetter.call(input, value);
  input.dispatchEvent(new InputEvent('input', { bubbles: true, composed: true, inputType: 'insertText', data: value }));
  input.dispatchEvent(new Event('change', { bubbles: true }));
  rememberValue(input);
}

/** Fills a sign-in form (or the first step of one) with saved credentials. */
export function fillLogin(record, credentials) {
  const { username = '', loginEmail = '', password = '' } = credentials;
  if (record.identifier) {
    const wantsEmail = isEmailField(record.identifier);
    const value = wantsEmail ? loginEmail || username : username || loginEmail;
    if (value) fillInput(record.identifier, value);
  }
  if (record.kind === 'signup') {
    if (record.email && loginEmail) fillInput(record.email, loginEmail);
    if (record.username && username) fillInput(record.username, username);
    for (const input of record.passwords) fillInput(input, password);
  } else if (record.passwords[0] && password) {
    fillInput(record.passwords[0], password);
  }
}

/** Fills a sign-up form with freshly generated credentials. */
export function fillSignup(record, { username = '', email = '', password = '' }) {
  const emailField = record.email || (record.identifier && isEmailField(record.identifier) ? record.identifier : null);
  const usernameField = record.username || (record.identifier && record.identifier !== emailField ? record.identifier : null);
  if (emailField && email) fillInput(emailField, email);
  if (usernameField && username) fillInput(usernameField, username);
  const targets = record.kind === 'change' ? record.passwords.slice(-2) : record.passwords;
  for (const input of targets) fillInput(input, password);
  // No email to offer: put the cursor where the user needs to type one.
  if (emailField && !email && !emailField.value) emailField.focus();
}

/** Limits the sign-up form puts on generated values. */
export function generationLimits(record) {
  const length = (input, attr) => {
    const value = Number(input?.getAttribute(attr));
    return Number.isFinite(value) && value > 0 ? value : 0;
  };
  const password = record.passwords[0];
  const emailField = record.email || (record.identifier && isEmailField(record.identifier) ? record.identifier : null);
  const usernameField = record.username || (record.identifier && record.identifier !== emailField ? record.identifier : null);
  return {
    wantsEmail: Boolean(emailField),
    wantsUsername: Boolean(usernameField),
    passwordMin: length(password, 'minlength'),
    passwordMax: length(password, 'maxlength'),
    usernameMax: length(usernameField, 'maxlength')
  };
}

/* ---------- verification codes ---------- */

/** One code box, or a row of single-character boxes. */
export function findCodeInputs() {
  const inputs = deepQueryAll('input').filter(
    (input) => isVisible(input) && !isPasswordInput(input) && ['text', 'tel', 'number', ''].includes(input.type)
  );
  const singles = inputs.filter((input) => Number(input.getAttribute('maxlength')) === 1);
  if (singles.length >= 4 && singles.length <= 8) return singles;
  const single = inputs.find(isOtpField);
  return single ? [single] : [];
}

export function fillCode(inputs, code) {
  if (!inputs.length) return false;
  if (inputs.length === 1) {
    fillInput(inputs[0], code);
    return true;
  }
  [...code].slice(0, inputs.length).forEach((char, index) => fillInput(inputs[index], char));
  return true;
}

/* ---------- submit detection helpers ---------- */

export function buttonFromEvent(event) {
  const target = event.composedPath?.()[0] || event.target;
  if (!(target instanceof Element)) return null;
  return target.closest('button, input[type="submit"], input[type="button"], input[type="image"], [role="button"], a');
}

export function looksLikeSubmit(button) {
  if (!button) return false;
  if (button instanceof HTMLButtonElement && button.type === 'button' && !SUBMIT_TEXT.test(button.textContent || '')) return false;
  if (button instanceof HTMLInputElement && button.type === 'submit') return true;
  const text = `${button.textContent || ''} ${button.value || ''} ${button.getAttribute('aria-label') || ''}`.trim().slice(0, 120);
  if (NOT_SUBMIT_TEXT.test(text)) return false;
  if (button instanceof HTMLButtonElement && button.type === 'submit' && button.form) return true;
  return SUBMIT_TEXT.test(text);
}
