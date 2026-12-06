import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { strongPasswordSchema } from '../lib/validation/passwordSchema.ts';
import { loginFormSchema } from '../lib/validation/loginSchema.ts';

// These cases mirror the server rules in apps/api/routes/auth.js (strongPassword).
describe('strongPasswordSchema (sign-up / reset)', () => {
  const ok = (p: string) => strongPasswordSchema.safeParse(p).success;

  it('accepts passwords meeting every rule', () => {
    assert.ok(ok('Strong#Pass1'));
    assert.ok(ok('ABCDEFG#1')); // the server does not require lowercase either
    assert.ok(ok('Pässwörd-9X')); // any non-alphanumeric counts as special
  });

  it('rejects each missing rule', () => {
    assert.ok(!ok('Sh#1a'), 'too short');
    assert.ok(!ok('strong#pass1'), 'no uppercase');
    assert.ok(!ok('Strong#Pass'), 'no number');
    assert.ok(!ok('StrongPass1'), 'no special character');
    assert.ok(!ok('A#1' + 'a'.repeat(130)), 'too long');
  });
});

describe('loginFormSchema', () => {
  it('accepts legacy short passwords (format rules are not applied at login)', () => {
    assert.ok(loginFormSchema.safeParse({ email: 'a@b.co', password: 'abc123' }).success);
  });

  it('requires an email and a password', () => {
    assert.ok(!loginFormSchema.safeParse({ email: 'not-an-email', password: 'x' }).success);
    assert.ok(!loginFormSchema.safeParse({ email: 'a@b.co', password: '' }).success);
  });
});
