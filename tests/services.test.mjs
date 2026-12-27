// Aşama 3 servis testleri — yeni ay devralma
import test from 'node:test';
import assert from 'node:assert/strict';
import { defaults, fresh } from '../src/core/model.js';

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
