import { describe, it, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { apiRequest, ApiError, extractBackendCode } from '../lib/api/base.ts';

const realFetch = globalThis.fetch;

describe('API error codes', () => {
  afterEach(() => {
    globalThis.fetch = realFetch;
  });

  it('exposes the machine-readable code (e.g. EMAIL_NOT_VERIFIED) on ApiError', async () => {
    globalThis.fetch = (async () =>
      new Response(
        JSON.stringify({ success: false, message: 'Please confirm your email address first.', error: 'EMAIL_NOT_VERIFIED' }),
        { status: 403 },
      )) as typeof fetch;

    await assert.rejects(apiRequest('/auth/login', { method: 'POST' }), (err: unknown) => {
      assert.ok(err instanceof ApiError);
      assert.equal(err.status, 403);
      assert.equal(err.code, 'EMAIL_NOT_VERIFIED');
      assert.equal(err.message, 'Please confirm your email address first.');
      return true;
    });
  });

  it('only treats UPPER_SNAKE values as codes', () => {
    assert.equal(extractBackendCode('{"error":"TOKEN_REVOKED"}'), 'TOKEN_REVOKED');
    assert.equal(extractBackendCode('{"error":"Error: stack trace at line 3"}'), undefined);
    assert.equal(extractBackendCode('{"message":"x"}'), undefined);
    assert.equal(extractBackendCode('not json'), undefined);
  });
});
