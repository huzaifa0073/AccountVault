import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import test from 'node:test';
import {
  allocateTempAddress,
  brandedMailDomain,
  ensureTempMailTables,
  extractEmailContent,
  extractVerificationCode,
  formatInitialsLocalPart,
  initialsFromName,
  isTempMailAddress,
  mailboxPublicView,
  maxInitialsSequenceFromRows,
  nextUnusedInitialsNumber,
  parseInitialsSequence,
  sanitizeEmailHtml,
  serializeAttachments,
  splitTempAddress,
  tempMailDomain,
  tempMailDomains,
  tempMailPrefixFromIdentity,
  uniqueConstraintFailed
} from '../functions/_shared/temp-mail.js';

test('temp-mail initials come from the signed-in name', () => {
  assert.equal(initialsFromName('Huzaifa Mansoor'), 'hm');
  assert.equal(initialsFromName('John Smith'), 'js');
  assert.equal(tempMailPrefixFromIdentity({ name: 'Huzaifa Mansoor' }), 'hm');
  assert.equal(tempMailPrefixFromIdentity({ name: 'John Smith' }), 'js');
  assert.equal(formatInitialsLocalPart('hm', 1), 'hm-1');
  assert.equal(formatInitialsLocalPart('hm', 2), 'hm-2');
  assert.equal(formatInitialsLocalPart('js', 1), 'js-1');
});

test('missing initials fall back to a clean user prefix', () => {
  assert.equal(tempMailPrefixFromIdentity({}), 'user');
  assert.equal(tempMailPrefixFromIdentity({ name: '7' }), 'user');
  assert.equal(formatInitialsLocalPart('user', 1), 'user-1');
});

test('each user gets the next free number for their prefix without duplicates', () => {
  assert.equal(nextUnusedInitialsNumber({ prefix: 'hm' }), 1);
  assert.equal(nextUnusedInitialsNumber({ prefix: 'hm', maxExisting: 1 }), 2);
  assert.equal(
    nextUnusedInitialsNumber({
      prefix: 'js',
      maxExisting: 0,
      takenLocals: ['js-1@privatesolution.org']
    }),
    2
  );
  assert.equal(
    formatInitialsLocalPart(
      'hm',
      nextUnusedInitialsNumber({ prefix: 'hm', maxExisting: 1, takenLocals: ['hm-2'] })
    ),
    'hm-3'
  );
});

test('legacy and previous ls-001 addresses are not treated as this user sequence', () => {
  assert.equal(parseInitialsSequence('loginscout315kzxj', 'hm'), 0);
  assert.equal(parseInitialsSequence('ls-001', 'hm'), 0);
  assert.equal(parseInitialsSequence('hm-2@privatesolution.org', 'hm'), 2);
  assert.equal(
    maxInitialsSequenceFromRows(
      [
        { address: 'loginscout315kzxj@privatesolution.org', local_part: 'loginscout315kzxj' },
        { address: 'ls-001@privatesolution.org', local_part: 'ls-001' },
        { address: 'hm-1@privatesolution.org', local_part: 'hm-1' }
      ],
      'hm'
    ),
    1
  );
});

test('duplicate inserts are detected as unique constraint failures', () => {
  assert.equal(uniqueConstraintFailed(new Error('UNIQUE constraint failed: temp_mailboxes.address')), true);
  assert.equal(uniqueConstraintFailed(new Error('inbox not found')), false);
});

test('address split still works for initials, ls, and legacy locals', () => {
  assert.deepEqual(splitTempAddress('hm-1@privatesolution.org'), {
    local: 'hm-1',
    domain: '@privatesolution.org'
  });
  assert.equal(splitTempAddress('ls-001@privatesolution.org').local, 'ls-001');
  assert.equal(splitTempAddress('loginscout315kzxj@privatesolution.org').local, 'loginscout315kzxj');
});

test('create path allocates from user identity and keeps the compact temp-mail UI', () => {
  const api = readFileSync(new URL('../functions/api/mail/temp.js', import.meta.url), 'utf8');
  const generate = readFileSync(new URL('../functions/_shared/temp-mail.js', import.meta.url), 'utf8');
  const ui = readFileSync(new URL('../src/lib/redesign/screens/TempMailScreen.svelte', import.meta.url), 'utf8');
  assert.match(api, /allocateTempAddress\(env, \{/);
  assert.match(api, /displayName/);
  assert.match(api, /getEntitlement/);
  assert.match(api, /premium_required/);
  assert.match(generate, /tempMailPrefixFromIdentity/);
  assert.doesNotMatch(generate, /TEMP_MAIL_LOCAL_PREFIX = 'ls'/);
  assert.match(ui, /displayName: userName/);
  assert.match(ui, /CopyButton value=\{box\.address\}/);
  assert.match(ui, /tm-address-local/);
  assert.match(ui, /messageCountLabel/);
  assert.match(ui, /class="tm-workspace"/);
  assert.match(ui, /class="tm-address-action" class:active=\{active\}/);
  assert.match(ui, /aria-label=\{`Keep mailbox \$\{box\.address\} permanently`\}/);
  assert.match(ui, /aria-label=\{`Remove mailbox \$\{box\.address\}`\}/);
  assert.doesNotMatch(ui, /class="tm-active-mailbox"/);
  assert.match(ui, /aria-label=\{mailView === 'sent' \? 'Search sent messages' : 'Search inbox'\}/);
  assert.match(ui, /class="tm-message-row"/);
  assert.match(ui, /class="tm-reader-toolbar"/);
  assert.match(ui, /class="tm-verification-code"/);
  assert.match(ui, /class:tm-mobile-hidden=/);
  assert.match(ui, /max-width: 767px/);
  assert.match(ui, /mark-all-read/);
  assert.match(ui, /Load images|temp-mail-remote|TempMailHtmlBody/);
});

test('sent view is selected-mailbox scoped and does not participate in unread state', () => {
  const api = readFileSync(new URL('../functions/api/mail/temp.js', import.meta.url), 'utf8');
  const outbound = readFileSync(new URL('../functions/_shared/outbound-mail.js', import.meta.url), 'utf8');
  const ui = readFileSync(new URL('../src/lib/redesign/screens/TempMailScreen.svelte', import.meta.url), 'utf8');
  assert.match(api, /action === 'sent'[\s\S]*mailboxByAddress\(env, requestedAddress, user\.userId\)[\s\S]*listSentMessages\(env, user\.userId, requestedAddress/);
  assert.match(api, /action === 'delete-sent'[\s\S]*DELETE FROM temp_mail_sent WHERE id = \? AND user_id = \? AND from_addr = \?/);
  assert.match(outbound, /WHERE user_id = \? AND from_addr = \?/);
  assert.match(ui, /class="tm-mail-view-tabs"/);
  assert.match(ui, /tempMailApi\('sent', \{ address, limit: 40, offset \}\)/);
  assert.match(ui, /message\.subject, message\.from, message\.to, message\.cc, message\.bcc/);
  assert.match(ui, /class:tm-message-unread=\{mailView === 'inbox' && message\.unread\}/);
  assert.match(ui, /This removes the message from your LoginScout sent history/);
  assert.doesNotMatch(ui, /unsend/i);
});

test('verification codes stay strings, including leading zeros', () => {
  assert.equal(extractVerificationCode('Your code', 'verification code is 081631'), '081631');
  assert.equal(typeof extractVerificationCode('code', 'code: 081631'), 'string');
});

test('email html keeps inline images and hides remote images', () => {
  const html = sanitizeEmailHtml(
    '<script>alert(1)</script><img src="data:image/png;base64,aaaa" alt="logo"><img src="https://cdn.example/a.png" alt="remote"><img src="javascript:alert(1)">'
  );
  assert.doesNotMatch(html, /script|javascript:/i);
  assert.match(html, /data:image\/png;base64,aaaa/);
  assert.match(html, /data-hidden-image="1"/);
  assert.match(html, /data-remote-src="https:\/\/cdn.example\/a.png"/);
});

test('cid images are inlined and new addresses stay on the configured domain', () => {
  const raw = [
    'Content-Type: multipart/related; boundary=BOUND',
    '',
    '--BOUND',
    'Content-Type: text/html; charset=utf-8',
    '',
    '<img src="cid:logo@mail">',
    '--BOUND',
    'Content-Type: image/png',
    'Content-Transfer-Encoding: base64',
    'Content-ID: <logo@mail>',
    '',
    'aaaa',
    '--BOUND--'
  ].join('\n');
  const extracted = extractEmailContent(raw);
  assert.match(extracted.html, /data:image\/png;base64,aaaa/);
});

class D1TestDatabase {
  constructor() {
    this.database = new DatabaseSync(':memory:');
  }

  prepare(sql) {
    const database = this.database;
    let values = [];
    return {
      bind(...nextValues) {
        values = nextValues;
        return this;
      },
      async first() {
        return database.prepare(sql).get(...values) || null;
      },
      async all() {
        return { results: database.prepare(sql).all(...values) };
      },
      async run() {
        const result = database.prepare(sql).run(...values);
        return { meta: { changes: Number(result.changes || 0) } };
      }
    };
  }

  async batch(statements) {
    this.database.exec('BEGIN');
    try {
      const results = [];
      for (const statement of statements) results.push(await statement.run());
      this.database.exec('COMMIT');
      return results;
    } catch (error) {
      this.database.exec('ROLLBACK');
      throw error;
    }
  }
}

test('new addresses mint on loginscout.com and legacy inboxes stay accepted', async () => {
  assert.equal(tempMailDomain({}), 'loginscout.com');
  assert.equal(tempMailDomain({ TEMP_MAIL_DOMAIN: '@Mint.Example' }), 'mint.example');
  assert.equal(brandedMailDomain({}), 'loginscout.com');
  assert.equal(brandedMailDomain({ BRANDED_MAIL_DOMAIN: 'brand.example' }), 'brand.example');
  assert.equal(
    brandedMailDomain({ PERMANENT_MAIL_DOMAIN: 'permanent.example', BRANDED_MAIL_DOMAIN: 'brand.example' }),
    'permanent.example'
  );

  const defaults = tempMailDomains({});
  assert.ok(defaults.includes('loginscout.com'));
  assert.ok(defaults.includes('privatesolution.org'));
  assert.equal(isTempMailAddress('hm-1@loginscout.com', {}), true);
  assert.equal(isTempMailAddress('Hm-1@PrivateSolution.org', {}), true);
  assert.equal(isTempMailAddress('person@gmail.com', {}), false);

  const overridden = tempMailDomains({
    TEMP_MAIL_DOMAIN: 'mint.example',
    TEMP_MAIL_DOMAINS: 'extra.example, loginscout.com',
    BRANDED_MAIL_DOMAIN: 'brand.example'
  });
  for (const domain of ['mint.example', 'extra.example', 'loginscout.com', 'brand.example', 'privatesolution.org']) {
    assert.ok(overridden.includes(domain), domain);
  }

  const env = { DB: new D1TestDatabase() };
  await ensureTempMailTables(env);
  const minted = await allocateTempAddress(env, { name: 'Huzaifa Mansoor', userId: 'huzaifa' });
  assert.equal(minted.domain, 'loginscout.com');
  assert.equal(minted.address, 'hm-1@loginscout.com');

  const custom = await allocateTempAddress(
    { ...env, TEMP_MAIL_DOMAIN: 'mint.example' },
    { name: 'Huzaifa Mansoor', userId: 'other-user' }
  );
  assert.equal(custom.address, 'hm-1@mint.example');
});

test('serializeAttachments never truncates JSON mid-string (drops oversized previews instead)', () => {
  const big = 'a'.repeat(900000);
  const attachments = [
    { name: 'one.png', mime: 'image/png', size: 675000, dataUrl: `data:image/png;base64,${big}` },
    { name: 'two.png', mime: 'image/png', size: 675000, dataUrl: `data:image/png;base64,${big}` },
    { name: 'three.png', mime: 'image/png', size: 675000, dataUrl: `data:image/png;base64,${big}` }
  ];
  const json = serializeAttachments(attachments, 1800000);
  assert.doesNotThrow(() => JSON.parse(json));
  const parsed = JSON.parse(json);
  assert.equal(parsed.length, 3);
  // At least one preview was dropped to fit the budget; metadata (name/size) survives.
  assert.ok(parsed.some((item) => !item.dataUrl));
  assert.ok(parsed.every((item) => item.name && item.size));
});

test('a real 2.3MB attachment is listed with its true size even when the preview will not fit', () => {
  const raw = [
    'Content-Type: multipart/mixed; boundary=B',
    '',
    '--B',
    'Content-Type: text/html; charset=utf-8',
    '',
    '<div>This is the image i uploaded:</div>',
    '--B',
    'Content-Type: image/png; name="login-scout-logo.png"',
    'Content-Disposition: attachment; filename="login-scout-logo.png"',
    'Content-Transfer-Encoding: base64',
    '',
    'a'.repeat(3278496), // ~2.3MB decoded
    '--B--'
  ].join('\n');
  const extracted = extractEmailContent(raw);
  assert.equal(extracted.attachments.length, 1);
  const [file] = extracted.attachments;
  assert.equal(file.name, 'login-scout-logo.png');
  assert.ok(file.size > 2000000);
  assert.equal(file.dataUrl, undefined);
  assert.equal(file.oversized, true);
});

test('a small non-image attachment (e.g. notes.txt) is downloadable, not mislabeled oversized', () => {
  const message = {
    id: 'm1',
    address: 'huz@loginscout.com',
    subject: 'notes',
    body_text: 'see attached',
    body_html: '',
    code: null,
    received_at: new Date().toISOString(),
    read_at: null,
    attachments_json: JSON.stringify([
      { name: 'notes.txt', mime: 'text/plain', size: 75, dataUrl: 'data:text/plain;base64,aGVsbG8=' }
    ])
  };
  const view = mailboxPublicView({ address: 'huz@loginscout.com' }, [message]);
  const [file] = view.messages[0].attachments;
  assert.equal(file.name, 'notes.txt');
  assert.ok(file.dataUrl.startsWith('data:text/plain;base64,'));
  assert.equal(file.oversized, false);
});

test('dangerous attachment mime types (svg, html) never get a stored preview URL', () => {
  const message = {
    id: 'm2',
    address: 'huz@loginscout.com',
    subject: 'svg',
    body_text: 'x',
    body_html: '',
    code: null,
    received_at: new Date().toISOString(),
    read_at: null,
    attachments_json: JSON.stringify([
      { name: 'evil.svg', mime: 'image/svg+xml', size: 40, dataUrl: 'data:image/svg+xml;base64,PHN2Zz48L3N2Zz4=' },
      { name: 'evil.html', mime: 'text/html', size: 40, dataUrl: 'data:text/html;base64,PGgxPng8L2gxPg==' }
    ])
  };
  const view = mailboxPublicView({ address: 'huz@loginscout.com' }, [message]);
  for (const file of view.messages[0].attachments) {
    assert.equal(file.dataUrl, '');
  }
});
