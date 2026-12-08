import { describe, it, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { apiRequest, setSessionEndedHandler } from '../lib/api/base.ts';

// apiRequest only reports ended sessions in the browser.
(globalThis as any).window ??= globalThis;

const realFetch = globalThis.fetch;
const respond = (status: number, body: unknown = { message: 'x' }) => {
  globalThis.fetch = (async () => new Response(JSON.stringify(body), { status })) as typeof fetch;
};

describe('session-ended handler (automatic sign-out)', () => {
  afterEach(() => {
    globalThis.fetch = realFetch;
    setSessionEndedHandler(null);
  });

  const run = async (status: number, token?: string) => {
    let calls = 0;
    setSessionEndedHandler(() => {
      calls++;
    });
    respond(status, { message: 'Session ended, please sign in again', error: 'TOKEN_REVOKED' });
    await apiRequest('/profile', { token }).catch(() => {});
    return calls;
  };

  it('fires when the server rejects the signed-in token (401)', async () => {
    assert.equal(await run(401, 'abc'), 1);
  });

  it('does not fire for a 401 without a token (e.g. wrong password at login)', async () => {
    assert.equal(await run(401), 0);
  });

  it('does not fire for other errors (403 forbidden, 500)', async () => {
    assert.equal(await run(403, 'abc'), 0);
    assert.equal(await run(500, 'abc'), 0);
  });
});
