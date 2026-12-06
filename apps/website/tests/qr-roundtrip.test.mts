import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { QRCodeSVG } from 'qrcode.react';
import jsQR from 'jsqr';
import { extractTicketCode } from '../lib/ticketCode.ts';

/**
 * End-to-end check of the ticket QR: render it exactly like RegistrationPanel does
 * (qrcode.react, level M, margin 2), rasterize it like a camera frame, decode it with
 * jsQR (the scanner's fallback on iOS / Firefox) and read the ticket code back.
 */
function rasterize(svg: string, pxPerModule: number) {
  const viewBox = /viewBox="0 0 (\d+) (\d+)"/.exec(svg);
  assert.ok(viewBox, 'svg has a viewBox');
  const cells = Number(viewBox[1]);
  const fg = /<path[^>]*fill="#000000"[^>]*d="([^"]+)"|<path[^>]*d="([^"]+)"[^>]*fill="#000000"/.exec(svg);
  assert.ok(fg, 'svg has a foreground path');
  const d = fg[1] || fg[2];

  const size = cells * pxPerModule;
  const rgba = new Uint8ClampedArray(size * size * 4).fill(255); // white background
  // qrcode.react encodes each horizontal run of dark modules as "M{x} {y}h{w}v1H{x}z"
  // (some runs are written "M{x},{y} h{w}...").
  let runs = 0;
  for (const m of d.matchAll(/M(\d+)[ ,](\d+)\s*h(\d+)v1H\d+z/g)) {
    runs++;
    const [x, y, w] = [Number(m[1]), Number(m[2]), Number(m[3])];
    for (let py = y * pxPerModule; py < (y + 1) * pxPerModule; py++) {
      for (let px = x * pxPerModule; px < (x + w) * pxPerModule; px++) {
        const i = (py * size + px) * 4;
        rgba[i] = rgba[i + 1] = rgba[i + 2] = 0;
      }
    }
  }
  // Guard against silently dropping path segments if the SVG format changes.
  assert.equal(runs, (d.match(/M/g) || []).length, 'every path segment was parsed');
  return { rgba, size };
}

describe('ticket QR round-trip (render -> camera frame -> decode)', () => {
  for (const code of ['ABCD-EFGH-JK23', 'ZZ99-QWER-TY78']) {
    it(`decodes ${code}`, () => {
      const svg = renderToStaticMarkup(
        createElement(QRCodeSVG, { value: code, size: 168, level: 'M', marginSize: 2 }),
      );
      const { rgba, size } = rasterize(svg, 6);
      const result = jsQR(rgba, size, size, { inversionAttempts: 'dontInvert' });
      assert.ok(result, 'jsQR found a QR code');
      assert.equal(result.data, code);
      assert.equal(extractTicketCode(result.data), code);
    });
  }
});
