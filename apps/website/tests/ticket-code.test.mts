import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { extractTicketCode } from '../lib/ticketCode.ts';

describe('extractTicketCode (camera / manual input)', () => {
  it('accepts the QR payload and tolerant manual input', () => {
    assert.equal(extractTicketCode('ABCD-EFGH-JK23'), 'ABCD-EFGH-JK23');
    assert.equal(extractTicketCode('abcd efgh jk23'), 'ABCD-EFGH-JK23');
    assert.equal(extractTicketCode(' ABCDEFGHJK23\n'), 'ABCD-EFGH-JK23');
  });

  it('rejects QR codes that are not UniJoy tickets', () => {
    assert.equal(extractTicketCode('https://example.com/menu'), null);
    assert.equal(extractTicketCode('WIFI:S:Cafe;T:WPA;P:secret;;'), null);
    assert.equal(extractTicketCode('ABCD-EFGH-JK2'), null); // too short
    assert.equal(extractTicketCode('ABCD-EFGH-JK230'), null); // too long
    assert.equal(extractTicketCode('ABC0-EFGH-JK23'), null); // 0 is not in the alphabet
    assert.equal(extractTicketCode(''), null);
    assert.equal(extractTicketCode(null), null);
  });
});
