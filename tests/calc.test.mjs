// Aşama 2 regresyon testleri — eski motorun referans vektörü (docs/01-analiz.md §3.4)
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { BAR, NAMES } from '../src/core/constants.js';
import { soldFor, ratio, tier, gateOf, needFor, pace } from '../src/core/calc.js';
import { earn, earnTotal, forecast, tPrim } from '../src/earnings/earnings.js';
import { unitsTotal } from '../src/sales/sales.js';

const d = JSON.parse(readFileSync(new URL('./fixtures/2026-12.json', import.meta.url), 'utf8'));

test('sabitler korunur', () => {
  assert.deepEqual(BAR, [0.7, 0.85, 1]);
  assert.deepEqual(NAMES, ['%70', '%85', '%100']);
});

test('tier eşikleri dahil (sınır değerleri)', () => {
  assert.equal(tier(0), -1);
  assert.equal(tier(0.699999), -1);
  assert.equal(tier(0.7), 0);
  assert.equal(tier(0.849999), 0);
  assert.equal(tier(0.85), 1);
  assert.equal(tier(0.999999), 1);
  assert.equal(tier(1), 2);
  assert.equal(tier(1.4667), 2);
});

test('needFor tavan yuvarlama ve epsilon', () => {
  const t = {goal: 122};
  assert.deepEqual([0, 1, 2].map(i => needFor(t, i)), [86, 104, 122]);
  assert.equal(needFor({goal: 230}, 0), 161);
});

test('soldFor gate + extra katkısı', () => {
  assert.equal(soldFor(d, 'flag'), 88);       // 9 + 53 + 26
  assert.equal(soldFor(d, 'ff8'), 9);         // extra katkısı
  assert.equal(soldFor(d, 'high'), 53);       // extra katkısı
  assert.equal(soldFor(d, 'acc'), 138);       // 20 + 118
});

test('hedef oran ve kademe vektörü', () => {
  const expected = {
    flag: [88, 122, 0.7213, 0],
    high: [53, 38, 1.3947, 2],
    ff8: [9, 14, 0.6429, -1],
    a: [66, 113, 0.5841, -1],
    tab: [34, 69, 0.4928, -1],
    wear: [22, 15, 1.4667, 2],
    acc: [138, 230, 0.6, -1]
  };
  for (const [id, [sold, goal, r, k]] of Object.entries(expected)) {
    const t = d.targets.find(x => x.id === id);
    assert.equal(soldFor(d, id), sold, id);
    assert.equal(t.goal, goal, id);
    assert.ok(Math.abs(ratio(d, t) - r) < 0.0001, id);
    assert.equal(tier(ratio(d, t)), k, id);
  }
});

test('ürün bazlı earn ve toplamlar (referans: 19850 TL / 348 adet)', () => {
  const expected = {
    'Foldable': 2250, 'Flagship High': 10600, 'Flagship Low': 2600,
    'Mass High': 0, 'Mass Low': 0, 'Galaxy Tab S': 0, 'Galaxy Tab A': 0,
    'Galaxy Watch': 2400, 'Galaxy Buds': 2000,
    'Kılıf, Klavye, SmartTag2': 0, 'Diğer Aksesuar': 0
  };
  for (const p of d.products) assert.equal(earn(d, p), expected[p.name], p.name);
  assert.equal(earnTotal(d), 19850);
  assert.equal(unitsTotal(d), 348);
  assert.equal(gateOf(d, d.products[0]).id, 'flag');
});

test('tPrim hedef bazlı tahmini primler', () => {
  const check = (id, vals) => {
    const t = d.targets.find(x => x.id === id);
    const s = soldFor(d, t.id);
    const got = [0, 1, 2].map(i => Math.round(tPrim(d, t, i, Math.max(needFor(t, i), s))));
    assert.deepEqual(got, vals, id);
  };
  check('flag', [15450, 25563, 42839]);
  check('a', [1939, 3322, 5479]);
  check('tab', [1556, 2551, 4485]);
  check('wear', [2200, 3080, 4400]);
  check('acc', [1499, 2947, 5600]);
  assert.equal(tPrim(d, d.targets.find(x => x.id === 'ff8'), 0, 10), 0); // gate ürünü yok
});

test('pace ve forecast deterministik', () => {
  // 2026-12-27 Pazar (wd: [3] => yalnızca çarşambalar izinli, bugün çalışma günü)
  const P = pace(d, '2026-12', new Date(2026, 11, 27, 12));
  assert.equal(P.days, 31);
  assert.equal(P.cur, true);
  assert.equal(P.passed, 27);
  assert.equal(P.wp, 23); // 27 gün - 4 çarşamba (2,9,16,23)
  assert.equal(P.wl, 3);  // 28,29,31 (30 çarşamba izinli)
  assert.equal(P.dl, 4);  // bugün dahil kalan çalışma günü
  assert.ok(Math.abs(forecast(d, P) - 22439.130434782608) < 1e-6);
});
