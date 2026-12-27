// Aşama 3 servis testleri — PIN özetleme ve yeni ay devralma
import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { sha256Fallback, hashPin } from '../src/services/pin.js';
import { defaults, fresh } from '../src/core/model.js';

test('sha256Fallback Node crypto ile birebir aynı', () => {
  const msg = new TextEncoder().encode('salt-1234' + '1234');
  const mine = [...new Uint8Array(sha256Fallback(msg))].map(x => x.toString(16).padStart(2, '0')).join('');
  assert.equal(mine, createHash('sha256').update(msg).digest('hex'));
});

test('hashPin Web Crypto ile aynı sonuç', async () => {
  const got = await hashPin('1234', 'salt-1234');
  const ref = createHash('sha256').update('salt-12341234').digest('hex');
  assert.equal(got, ref);
});

test('fresh önceki ayı devralır, satışları ve izin tarihlerini sıfırlar', () => {
  const prev = {
    targets: [{id: 'a', name: 'A', goal: 10}],
    products: [{id: 'p', name: 'P', sold: 7, rates: [1, 2, 3], gate: 'a', extra: ''}],
    off: {wd: [3], dates: ['2026-12-25']},
    daily: {'1': 5},
    log: [{p: 'p', n: 7, t: 1}]
  };
  const d = fresh(prev);
  assert.deepEqual(d.targets, prev.targets);
  assert.equal(d.products[0].sold, 0);
  assert.equal(d.products[0].rates[2], 3);
  assert.deepEqual(d.off, {wd: [3], dates: []});
  assert.equal(d.daily, undefined);
  assert.equal(d.log, undefined);
  assert.deepEqual(fresh(null), defaults());
});

test('savePin / readPin / clearPin doğru anahtarda ve doğrulanabilir özet üretir', async () => {
  const store = new Map();
  globalThis.localStorage = {
    getItem: k => store.has(k) ? store.get(k) : null,
    setItem: (k, v) => store.set(k, String(v)),
    removeItem: k => store.delete(k)
  };
  const { readPin, savePin, clearPin } = await import('../src/services/pin.js');
  await savePin('uid-1', '1234');
  const saved = readPin('uid-1');
  assert.ok(saved && saved.salt && saved.hash);
  assert.equal(saved.len, 4);
  assert.equal(await hashPin('1234', saved.salt), saved.hash);
  assert.equal(await hashPin('9999', saved.salt) === saved.hash, false);
  assert.ok(store.has('htpin-uid-1'));
  clearPin('uid-1');
  assert.equal(readPin('uid-1'), null);
  delete globalThis.localStorage;
});
