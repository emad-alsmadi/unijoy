import { describe, it, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { apiRequest, extractBackendMessage, ApiError } from '../lib/api/base.ts';

const realFetch = globalThis.fetch;
const respond = (status: number, body: unknown) => {
  globalThis.fetch = (async () =>
    new Response(typeof body === 'string' ? body : JSON.stringify(body), {
      status,
      headers: { 'Content-Type': 'application/json' },
    })) as typeof fetch;
};

describe('extractBackendMessage (API error format contract)', () => {
  it('prefers field-level validation reasons over the generic message', () => {
    const body = JSON.stringify({
      message: 'Validation failed',
      data: [
        { msg: 'Password must contain at least one uppercase letter' },
        { msg: 'Password must contain at least one number' },
        { msg: 'Password must contain at least one number' },
      ],
    });
    assert.equal(
      extractBackendMessage(body),
      'Password must contain at least one uppercase letter\nPassword must contain at least one number',
    );
  });

  it('falls back to message, then error, then raw text', () => {
    assert.equal(extractBackendMessage('{"message":"Invalid email or password."}'), 'Invalid email or password.');
    assert.equal(extractBackendMessage('{"error":"RATE_LIMITED"}'), 'RATE_LIMITED');
    assert.equal(extractBackendMessage('Bad Gateway'), 'Bad Gateway');
    assert.equal(extractBackendMessage(''), 'Request failed');
  });
});

describe('apiRequest', () => {
  afterEach(() => {
    globalThis.fetch = realFetch;
  });

  it('throws ApiError with the HTTP status and the server reason', async () => {
    respond(422, { message: 'Validation failed', data: [{ msg: 'Name contains characters that are not allowed' }] });
    await assert.rejects(apiRequest('/auth/signup', { method: 'POST' }), (err: unknown) => {
      assert.ok(err instanceof ApiError);
      assert.equal(err.status, 422);
      assert.equal(err.message, 'Name contains characters that are not allowed');
      return true;
    });
  });

  it('maps network failures to status 0', async () => {
    globalThis.fetch = (async () => {
      throw new TypeError('fetch failed');
    }) as typeof fetch;
    await assert.rejects(apiRequest('/events'), (err: unknown) => err instanceof ApiError && err.status === 0);
  });

  it('sends the bearer token and returns parsed JSON', async () => {
    let seen: Headers | undefined;
    globalThis.fetch = (async (_url: string, init?: RequestInit) => {
      seen = new Headers(init?.headers);
      return new Response('{"ok":true}', { status: 200 });
    }) as typeof fetch;
    const data = await apiRequest<{ ok: boolean }>('/profile', { token: 'abc' });
    assert.deepEqual(data, { ok: true });
    assert.equal(seen?.get('Authorization'), 'Bearer abc');
  });
});
