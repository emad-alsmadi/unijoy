import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const load = (lang: string) =>
  JSON.parse(readFileSync(join(root, 'locales', lang, 'translation.json'), 'utf8').replace(/^﻿/, ''));
const locales = { en: load('en'), ar: load('ar') };

const lookup = (obj: any, key: string) => key.split('.').reduce((o, p) => (o == null ? undefined : o[p]), obj);

function sourceFiles(dir: string, out: string[] = []): string[] {
  for (const name of readdirSync(dir)) {
    if (name === 'node_modules' || name.startsWith('.')) continue;
    const p = join(dir, name);
    if (statSync(p).isDirectory()) sourceFiles(p, out);
    else if (/\.tsx?$/.test(name)) out.push(p);
  }
  return out;
}

// Namespaces added with the admin dashboard, tickets, check-in, waitlist and search.
const CHECKED = ['adminDashboard', 'registration', 'checkIn', 'qrScanner', 'eventSearch', 'newPassword', 'invoice', 'session', 'account', 'verifyEmail'];

describe('translations', () => {
  const used = new Set<string>();
  for (const file of [...sourceFiles(join(root, 'app')), ...sourceFiles(join(root, 'components'))]) {
    for (const m of readFileSync(file, 'utf8').matchAll(/\bt\(\s*'([A-Za-z]+\.[A-Za-z0-9_.]+)'/g)) {
      if (CHECKED.includes(m[1].split('.')[0])) used.add(m[1]);
    }
  }

  it('finds the keys to check', () => {
    assert.ok(used.size > 40, `only ${used.size} keys found`);
  });

  for (const lang of ['en', 'ar'] as const) {
    it(`every used key exists in ${lang}`, () => {
      const missing = [...used].filter((k) => typeof lookup(locales[lang], k) !== 'string');
      assert.deepEqual(missing, []);
    });
  }

  it('placeholders match between languages', () => {
    const vars = (s: string) => [...s.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort().join(',');
    const mismatched = [...used].filter((k) => vars(lookup(locales.en, k) || '') !== vars(lookup(locales.ar, k) || ''));
    assert.deepEqual(mismatched, []);
  });
});

describe('errorBoundary translations', () => {
  // ErrorFallback builds these keys dynamically, so the source scan above cannot find them.
  const keys = Object.keys(locales.en.errorBoundary ?? {});

  it('has the namespace', () => {
    assert.ok(keys.length > 0);
  });

  it('en and ar have the same keys and placeholders', () => {
    assert.deepEqual(Object.keys(locales.ar.errorBoundary ?? {}).sort(), [...keys].sort());
    const vars = (s: string) => [...s.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort().join(',');
    const mismatched = keys.filter((k) => vars(locales.en.errorBoundary[k]) !== vars(locales.ar.errorBoundary[k]));
    assert.deepEqual(mismatched, []);
  });

  it('every key used by the error components exists', () => {
    const src = ['components/errors/ErrorFallback.tsx', 'app/(dashboard)/admin/error.tsx', 'app/(dashboard)/host/error.tsx']
      .map((f) => readFileSync(join(root, f), 'utf8'))
      .join('\n');
    const used = new Set([
      ...[...src.matchAll(/\bt\(\s*'([A-Za-z]+)'/g)].map((m) => m[1]),
      ...[...src.matchAll(/'errorBoundary\.([A-Za-z]+)'/g)].map((m) => m[1]),
    ]);
    assert.ok(used.size > 5);
    assert.deepEqual([...used].filter((k) => !keys.includes(k)), []);
  });
});
