// Aşama 4 modül testleri — satış, hedef, ürün, kazanç işlemleri
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { setSold, removeSale, salesList, unitsTotal, bump } from '../src/sales/sales.js';
import { optional, hidden, addTarget, updateTarget, removeTarget, targetHasProducts, targetGroups, mainTargets, optionalTargets } from '../src/targets/targets.js';
import { addProduct, updateProduct, removeProduct, productsByGate, orphanProducts } from '../src/products/products.js';
import { earn, earnTotal, tPrim } from '../src/earnings/earnings.js';
import { appView, historyView, logResults } from '../src/views/screens.js';

const clone = () => JSON.parse(readFileSync(new URL('./fixtures/2026-12.json', import.meta.url), 'utf8'));
const M = '2026-12';
const fixed = new Date(2026, 11, 27, 12); // Pazar, çalışma günü

test('setSold artırma ve azaltma log + daily tutarlılığı', () => {
  const d = clone();
  const i = d.products.findIndex(p => p.name === 'Galaxy Buds');
  const before = d.products[i].sold, beforeDaily = d.daily['27'] || 0;
  assert.equal(setSold(d, i, before + 3, M), true);
  assert.equal(d.products[i].sold, before + 3);
  assert.equal(d.log.at(-1).n, 3);
  assert.equal(d.daily['27'], beforeDaily + 3);

  assert.equal(setSold(d, i, before + 1, M), true);
  assert.equal(d.products[i].sold, before + 1);
  assert.equal(d.daily['27'], beforeDaily + 1);
  assert.equal(setSold(d, i, before + 1, M), false); // değişiklik yok
  assert.equal(unitsTotal(d), 348 + 1);
});

test('removeSale ürün adedini ve günlük toplamı geri alır', () => {
  const d = clone();
  const k = 0, e = d.log[k];
  const p = d.products.find(x => x.id === e.p);
  const before = p.sold, day = String(new Date(e.t).getDate()), beforeDaily = d.daily[day];
  assert.equal(removeSale(d, k, M), true);
  assert.equal(p.sold, before - e.n);
  assert.equal(d.daily[day], beforeDaily - e.n);
  assert.equal(d.log.length, 18 - 1);
});

test('salesList en yeni girişten eskiye ve ürün çözümlenmiş', () => {
  const d = clone();
  const list = salesList(d);
  assert.equal(list.length, d.log.length);
  assert.ok(list[0].e.t >= list.at(-1).e.t);
  assert.ok(list.every(x => x.p && x.p.id === x.e.p));
});

test('bump yalnızca cari ayda günlük kayıt tutar', () => {
  const d = clone();
  bump(d, 5, '2026-11', fixed);
  assert.equal(d.daily['27'], undefined);
  bump(d, 5, M, fixed);
  assert.equal(d.daily['27'], 5);
});

test('hedef ekleme/güncelleme/silme ve koruma kuralları', () => {
  const d = clone();
  assert.equal(optional(d.targets.find(t => t.id === 'high')), true);
  assert.equal(hidden({id: 'x', hidden: true}), true);
  updateTarget(d, 0, 'goal', '122,7');
  assert.equal(d.targets[0].goal, 122);
  assert.equal(targetHasProducts(d, 'flag'), true);
  assert.equal(removeTarget(d, 0).reason, 'has-products');

  const id = addTarget(d);
  assert.equal(d.targets.at(-1).id, id);
  assert.equal(removeTarget(d, d.targets.length - 1).ok, true);
  assert.equal(mainTargets(d).length, 5);      // flag, a, tab, wear, acc
  assert.equal(optionalTargets(d).length, 2);  // high (bayrak), ff8 (id kuralı)
  assert.equal(targetGroups(d).at(-1).id, 'diger');
});

test('ürün ekleme/güncelleme/silme ve gate/extra grupları', () => {
  const d = clone();
  assert.equal(addProduct({targets: [], products: []}).ok, false);
  const r = addProduct(d);
  assert.equal(r.ok, true);
  updateProduct(d, d.products.length - 1, null, '12,5', 1);
  assert.equal(d.products.at(-1).rates[1], 12.5);
  updateProduct(d, d.products.length - 1, 'gate', 'acc');
  assert.equal(d.products.at(-1).gate, 'acc');
  assert.ok(productsByGate(d, 'wear').length === 2);
  assert.equal(orphanProducts(d).length, 0);
  removeProduct(d, d.products.length - 1);
  assert.equal(d.products.length, 11);
});

test('kazanç motoru referans vektörle tutarlı', () => {
  const d = clone();
  assert.equal(earnTotal(d), 19850);
  const foldable = d.products.find(p => p.name === 'Foldable');
  assert.equal(earn(d, foldable), 2250);
  const ff8 = d.targets.find(t => t.id === 'ff8');
  assert.equal(tPrim(d, ff8, 0, 10), 0); // extra katkısı prim üretmez
});


test('Kayıtlar sekmesi ve filtreleri (ürün, gün, metin)', () => {
  const d = clone();
  const ctx = (logf) => ({data: d, month: M, tab: 'log', ui: {tutorialDone: true}, logf});
  const all = logResults(ctx({q:'', product:'', range:'all', day:''}));
  assert.match(all, /18 kayıt · 18 adet/);
  assert.match(historyView(ctx({})), /id="logq"/);
  assert.match(appView(ctx({})), /data-tab="log"/);

  const pid = d.log.at(-1).p;
  const byProduct = logResults(ctx({q:'', product: pid, range:'all', day:''}));
  assert.ok(!byProduct.includes('18 kayıt'));
  assert.match(byProduct, /Filtreyi temizle/);

  const byDay = logResults(ctx({q:'', product:'', range:'day', day:'2026-12-26'}));
  assert.match(byDay, /18 kayıt · 18 adet/);
  assert.match(logResults(ctx({q:'', product:'', range:'day', day:'2026-12-01'})), /Bu filtreye uygun satış yok/);

  // Türkçe büyük/küçük harf duyarsız arama
  assert.match(logResults(ctx({q:'FLAGSHIP LOW', product:'', range:'all', day:''})), /Flagship Low/);
  assert.match(logResults(ctx({q:'olmayan ürün', product:'', range:'all', day:''})), /Bu filtreye uygun satış yok/);
});
