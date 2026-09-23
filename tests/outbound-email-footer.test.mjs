import test from 'node:test';
import assert from 'node:assert/strict';
import {
  OUTBOUND_EMAIL_FOOTER_HTML,
  OUTBOUND_EMAIL_FOOTER_TEXT,
  hasOutboundEmailFooter,
  isLoginScoutSender,
  appendOutboundEmailFooterHtml,
  appendOutboundEmailFooterText,
  formatOutboundEmail
} from '../functions/_shared/temp-mail.js';

test('OUTBOUND_EMAIL_FOOTER_HTML has subtle styling and clickable link to https://loginscout.com', () => {
  assert.match(OUTBOUND_EMAIL_FOOTER_HTML, /https:\/\/loginscout\.com/);
  assert.match(OUTBOUND_EMAIL_FOOTER_HTML, /Sent with <a[^>]+>LoginScout<\/a> secure email\./);
  assert.match(OUTBOUND_EMAIL_FOOTER_HTML, /color:\s*#64748b/);
  assert.match(OUTBOUND_EMAIL_FOOTER_HTML, /font-size:\s*12px/);
  assert.match(OUTBOUND_EMAIL_FOOTER_HTML, /border-top:\s*1px solid #e2e8f0/);
});

test('OUTBOUND_EMAIL_FOOTER_TEXT follows plain-text signature standard', () => {
  assert.equal(
    OUTBOUND_EMAIL_FOOTER_TEXT,
    '--\nSent with LoginScout secure email.\nhttps://loginscout.com'
  );
});

test('hasOutboundEmailFooter accurately detects footer presence', () => {
  assert.equal(hasOutboundEmailFooter(''), false);
  assert.equal(hasOutboundEmailFooter('Just a normal message'), false);
  assert.equal(hasOutboundEmailFooter(OUTBOUND_EMAIL_FOOTER_HTML), true);
  assert.equal(hasOutboundEmailFooter(OUTBOUND_EMAIL_FOOTER_TEXT), true);
  assert.equal(hasOutboundEmailFooter('Thanks!\nSent with LoginScout secure email.'), true);
  assert.equal(hasOutboundEmailFooter('<p>Hi</p>Sent securely with LoginScout.'), true);
});

test('appendOutboundEmailFooterHtml appends footer to simple HTML', () => {
  const input = '<p>Hello, thanks for reaching out!</p>';
  const result = appendOutboundEmailFooterHtml(input);
  assert.match(result, /<p>Hello, thanks for reaching out!<\/p>/);
  assert.match(result, /class="loginscout-email-footer"/);
  assert.match(result, /https:\/\/loginscout\.com/);
});

test('appendOutboundEmailFooterHtml inserts before </body> in full HTML documents', () => {
  const input = '<!DOCTYPE html><html><body><p>Test document</p></body></html>';
  const result = appendOutboundEmailFooterHtml(input);
  assert.match(result, /<p>Test document<\/p>/);
  assert.match(result, /class="loginscout-email-footer"[\s\S]*<\/body><\/html>/i);
});

test('appendOutboundEmailFooterHtml places footer ABOVE blockquote for replies and forwards', () => {
  const reply =
    '<p>Thanks, that works for me.</p>' +
    '<blockquote type="cite"><p>On Monday, John wrote: Can we meet at 3pm?</p></blockquote>';

  const result = appendOutboundEmailFooterHtml(reply, { isReplyOrForward: true });

  const footerIndex = result.indexOf('loginscout-email-footer');
  const quoteIndex = result.indexOf('<blockquote');

  assert.notEqual(footerIndex, -1, 'Footer should be present');
  assert.notEqual(quoteIndex, -1, 'Quote should be present');
  assert.ok(
    footerIndex < quoteIndex,
    'Footer must appear above the quoted conversation block'
  );
});

test('appendOutboundEmailFooterHtml places footer ABOVE gmail_quote div', () => {
  const reply =
    '<p>Sounds good!</p>' +
    '<div class="gmail_quote"><div dir="ltr">Original email text</div></div>';

  const result = appendOutboundEmailFooterHtml(reply, { isReplyOrForward: true });

  const footerIndex = result.indexOf('loginscout-email-footer');
  const quoteIndex = result.indexOf('gmail_quote');

  assert.ok(footerIndex < quoteIndex, 'Footer must appear above gmail_quote');
});

test('appendOutboundEmailFooterHtml is idempotent and never duplicates footer', () => {
  const input = '<p>Single email</p>';
  const firstPass = appendOutboundEmailFooterHtml(input);
  const secondPass = appendOutboundEmailFooterHtml(firstPass);
  const thirdPass = appendOutboundEmailFooterHtml(secondPass);

  const occurrences = (thirdPass.match(/loginscout-email-footer/g) || []).length;
  assert.equal(occurrences, 1, 'Footer must be appended exactly once');
});

test('appendOutboundEmailFooterText appends footer to plain text', () => {
  const input = 'Hello from temp mail!';
  const result = appendOutboundEmailFooterText(input);
  assert.equal(
    result,
    'Hello from temp mail!\n\n--\nSent with LoginScout secure email.\nhttps://loginscout.com'
  );
});

test('appendOutboundEmailFooterText places footer ABOVE quoted conversation', () => {
  const reply = 'Thanks, that works for me.\n\n> On Sep 20, Alice wrote:\n> Are you available?';
  const result = appendOutboundEmailFooterText(reply, { isReplyOrForward: true });

  const footerIndex = result.indexOf('Sent with LoginScout secure email.');
  const quoteIndex = result.indexOf('> On Sep 20');

  assert.ok(footerIndex !== -1 && quoteIndex !== -1);
  assert.ok(footerIndex < quoteIndex, 'Footer must be placed before plain text quote');
});

test('appendOutboundEmailFooterText is idempotent and never duplicates footer', () => {
  const input = 'Draft message';
  const first = appendOutboundEmailFooterText(input);
  const second = appendOutboundEmailFooterText(first);

  const occurrences = (second.match(/Sent with LoginScout secure email\./g) || []).length;
  assert.equal(occurrences, 1, 'Plain-text footer must appear exactly once');
});

test('isLoginScoutSender validates @loginscout.com sender addresses', () => {
  assert.equal(isLoginScoutSender('support@loginscout.com'), true);
  assert.equal(isLoginScoutSender('hm-1@loginscout.com'), true);
  assert.equal(isLoginScoutSender('MAIN@LOGINSCOUT.COM'), true);
  assert.equal(isLoginScoutSender('external@gmail.com'), false);
  assert.equal(isLoginScoutSender('user@yahoo.com'), false);
});

test('formatOutboundEmail brands outgoing emails from LoginScout addresses', () => {
  const outbound = formatOutboundEmail({
    from: 'support@loginscout.com',
    text: 'Here is your requested information.',
    html: '<p>Here is your requested information.</p>'
  });

  assert.equal(outbound.branded, true);
  assert.match(outbound.text, /Sent with LoginScout secure email\./);
  assert.match(outbound.html, /Sent with <a[^>]+>LoginScout<\/a> secure email\./);
});

test('formatOutboundEmail skips non-LoginScout senders when from address is specified', () => {
  const outbound = formatOutboundEmail({
    from: 'stranger@external.com',
    text: 'Raw external email',
    html: '<p>Raw external email</p>'
  });

  assert.equal(outbound.branded, false);
  assert.equal(outbound.text, 'Raw external email');
  assert.equal(outbound.html, '<p>Raw external email</p>');
});
