import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { isValidBase32Secret, totpCode } from '../src/lib/redesign/totp.js';

test('real authenticator secrets are accepted, including spaced/dashed/padded forms', () => {
  for (const secret of ['JBSWY3DPEHPK3PXP', 'jbsw y3dp ehpk 3pxp', 'JBSW-Y3DP-EHPK-3PXP', 'GEZDGNBVGY3TQOJQ====']) {
    assert.ok(isValidBase32Secret(secret), secret);
  }
});

test('typos and junk are rejected instead of producing wrong codes', () => {
  for (const secret of ['', 'not a secret!!', 'JBSWY3DPEHPK3PX0', 'JBSW1Y3D', 'ABC', 'otpauth-ish:value']) {
    assert.equal(isValidBase32Secret(secret), false, secret);
  }
});

test('the RFC 6238 test secret produces the RFC code', async () => {
  // RFC 6238 SHA-1 vector: secret "12345678901234567890", T=59s → 94287082 (8 digits) / 287082 (6).
  const secret = 'GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ';
  assert.equal(await totpCode(secret, 59 * 1000), '287082');
});

test('the MFA screen validates secrets before saving', () => {
  const source = readFileSync(new URL('../src/lib/redesign/screens/MfaScreen.svelte', import.meta.url), 'utf8');
  assert.match(source, /if \(!isValidBase32Secret\(next\.secret\)\)/);
});
