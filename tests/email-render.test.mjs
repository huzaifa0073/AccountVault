import assert from 'node:assert/strict';
import test from 'node:test';
import { decodeMimeEncodedWords, extractEmailContent, mailboxPublicView, repairMojibake } from '../functions/_shared/temp-mail.js';

const google = [
  'From: Google <no-reply@accounts.google.com>',
  'Subject: =?UTF-8?B?U2VjdXJpdHkgYWxlcnQg4oCU?=',
  'MIME-Version: 1.0',
  'Content-Type: multipart/alternative; boundary="b1"',
  '',
  '--b1',
  'Content-Type: text/plain; charset="UTF-8"',
  'Content-Transfer-Encoding: quoted-printable',
  '',
  'If this was you, you don=E2=80=99t need to do anything. Caf=C3=A9 =E2=9C=93',
  '--b1',
  'Content-Type: text/html; charset="UTF-8"',
  'Content-Transfer-Encoding: quoted-printable',
  '',
  '<html><body><img src=3D"https://www.gstatic.com/images/branding/googlelogo.png" alt=3D"Google">',
  '<h1>A new sign-in</h1><p>If this was you, you don=E2=80=99t need to do anything. If not, we=E2=80=99ll help=',
  ' you secure your account.</p></body></html>',
  '--b1--',
  ''
].join('\r\n');

// The bytes of an apostrophe (E2 80 99) read one-per-character, as older versions stored them.
const MOJIBAKE_APOSTROPHE = 'â\u0080\u0099';
const MOJIBAKE_DASH = 'â\u0080\u0094';

test('quoted-printable UTF-8 decodes to real characters, not mojibake', () => {
  const { text, html } = extractEmailContent(google);
  assert.match(text, /you don’t need to do anything/);
  assert.match(text, /Café ✓/);
  assert.match(html, /we’ll help you secure your account/);
  assert.doesNotMatch(text + html, /[\u0080-\u009f]|â/);
});

test('remote images are held back with their alt text intact', () => {
  const { html } = extractEmailContent(google);
  assert.match(html, /data-remote-src="https:\/\/www\.gstatic\.com\/images\/branding\/googlelogo\.png"/);
  assert.match(html, /alt="Google"/);
});

test('declared non-UTF-8 charsets are honoured', () => {
  const raw = ['Content-Type: text/html; charset=iso-8859-1', 'Content-Transfer-Encoding: quoted-printable', '', '<p>Caf=E9 cr=E8me</p>'].join('\n');
  assert.match(extractEmailContent(raw).html, /Café crème/);
  const b64 = Buffer.from('Grüße — 日本', 'utf8').toString('base64');
  const raw2 = ['Content-Type: text/plain; charset=utf-8', 'Content-Transfer-Encoding: base64', '', b64].join('\n');
  assert.equal(extractEmailContent(raw2).text, 'Grüße — 日本');
});

test('encoded-word subjects honour the charset and join adjacent words', () => {
  assert.equal(decodeMimeEncodedWords('=?UTF-8?Q?Don=E2=80=99t_panic?='), 'Don’t panic');
  assert.equal(decodeMimeEncodedWords('=?ISO-8859-1?Q?Caf=E9?='), 'Café');
  assert.equal(decodeMimeEncodedWords('=?UTF-8?B?SGVsbG8g?= =?UTF-8?B?8J+RiyB3b3JsZA==?='), 'Hello 👋 world');
});

test('text stored by the old parser is repaired on read, real Latin-1 is left alone', () => {
  assert.equal(repairMojibake(`don${MOJIBAKE_APOSTROPHE}t`), 'don’t');
  assert.equal(repairMojibake(`CafÃ© ${MOJIBAKE_DASH} ok`), 'Café — ok');
  assert.equal(repairMojibake('Café ééé'), 'Café ééé');
  assert.equal(repairMojibake('plain text'), 'plain text');
  const view = mailboxPublicView({ address: 'a@b.c', user_id: 'u' }, [
    {
      id: '1',
      subject: `Don${MOJIBAKE_APOSTROPHE}t panic`,
      body_text: `we${MOJIBAKE_APOSTROPHE}ll help`,
      body_html: `<p>we${MOJIBAKE_APOSTROPHE}ll help</p>`,
      received_at: '2026-09-29T12:00:00Z'
    }
  ]);
  const message = view.messages[0];
  assert.equal(message.subject, 'Don’t panic');
  assert.match(message.body, /we’ll help/);
  assert.match(message.html, /we’ll help/);
});
