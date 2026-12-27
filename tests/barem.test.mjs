// Aşama 5 — dinamik barem, aylık snapshot, kilit ve prim türleri
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  defaultTemplate, defaultTiers, tierOf, needForOf, barsOf, namesOf, effectiveRates,
  targetBonus, targetEarn, snapshotFromTemplate, inheritBarem, validateTiers, parseThreshold, pctOf,
  applyTemplateToMonth, updateMonthTier, addMonthTier, removeMonthTier, lockMonthBarem
} from '../src/barems/barem.js';
import {
  setActiveTemplate, createTemplate, copyTemplate, deleteTemplate, renameTemplate,
  updateConfigTier, addConfigTier, removeConfigTier, moveTier
} from '../src/barems/actions.js';
import { earn, earnTotal, tPrim, forecast } from '../src/earnings/earnings.js';
import { fresh } from '../src/core/model.js';
import { pace } from '../src/core/calc.js';
import { addProduct, useBaremDefault, useProductRates } from '../src/products/products.js';

const legacy = () => JSON.parse(readFileSync(new URL('./fixtures/2026-12.json', import.meta.url), 'utf8'));
const novTiers = () => defaultTiers([300, 400, 500]).map((t, i) => ({...t, threshold: [0.8, 0.9, 1][i]}));
const decTiers = () => defaultTiers([450, 550, 650]);

test('eski ay verisi (baremsiz) referans vektörü değiştirmez', () => {
  const d = legacy();
  assert.equal(d.barem, undefined);
  assert.equal(earnTotal(d), 19850);
  assert.equal(Math.round(tPrim(d, d.targets.find(t => t.id === 'flag'), 2, 122)), 42839);
  assert.ok(Math.abs(forecast(d, pace(d, '2026-12', new Date(2026, 11, 27, 12))) - 22439.130434782608) < 1e-6);
});

test('proje sahibinin Kasım/Aralık örneği: yüzdeler ve adet başı tutarlar', () => {
  const nov = { ...legacy(), barem: snapshotFromTemplate({id: 'nov', name: 'Kasım', tiers: novTiers()}) };
  const dec = fresh(nov); // Aralık otomatik devralma
  assert.deepEqual(barsOf(dec.barem), [0.8, 0.9, 1]);
  assert.deepEqual(dec.barem.tiers.map(t => t.rate), [300, 400, 500]);
  assert.equal(dec.barem.locked, false);
  assert.equal(dec.barem.templateId, 'nov');

  const decTpl = {id: 'dec', name: 'Aralık', tiers: decTiers()};
  assert.equal(applyTemplateToMonth(dec, decTpl).ok, true);
  assert.deepEqual(barsOf(dec.barem), [0.7, 0.85, 1]);
  assert.deepEqual(dec.barem.tiers.map(t => t.rate), [450, 550, 650]);
  assert.deepEqual(barsOf(nov.barem), [0.8, 0.9, 1], 'Kasım snapshotı bağımsız kalır');
  assert.deepEqual(nov.barem.tiers.map(t => t.rate), [300, 400, 500]);

  // Bağımsız snapshot: Aralık kademesi düzenlenince Kasım etkilenmez
  assert.equal(updateMonthTier(dec, 0, 'rate', 470).ok, true);
  assert.equal(dec.barem.tiers[0].rate, 470);
  assert.equal(nov.barem.tiers[0].rate, 300);
  assert.ok(dec.barem.revisions.length >= 2, 'ay içi revizyonlar tutulur');
});

test('ürün override ve kademe varsayılanı birlikte çalışır', () => {
  const d = { ...legacy(), barem: snapshotFromTemplate({id: 'dec', name: 'Aralık', tiers: decTiers()}) };
  const foldable = d.products.find(p => p.name === 'Foldable'); // override [250,350,500]
  assert.deepEqual(effectiveRates(d, foldable), [250, 350, 500]);
  const t = d.targets.find(x => x.id === 'flag');
  assert.equal(earn(d, foldable), 2250, 'mevcut ürün kendi rates ini korur');

  useBaremDefault(d, d.products.indexOf(foldable));
  assert.equal(foldable.rates, null);
  assert.deepEqual(effectiveRates(d, foldable), [450, 550, 650]);
  assert.equal(earn(d, foldable), foldable.sold * 450); // flag %72.13 → 1. kademe (Aralık %70)

  // Yeni ürün barem varsayılanını devralır
  const r = addProduct(d);
  const np = d.products.at(-1);
  assert.equal(r.ok, true);
  assert.equal(np.rates, null);
  useProductRates(d, d.products.length - 1, d.barem);
  assert.deepEqual(np.rates, [450, 550, 650]);
});

test('prim türleri: unit / fixed / percent / multiplier', () => {
  const d = {
    targets: [{id: 't', name: 'Hedef', goal: 100}],
    products: [{id: 'p', name: 'Ürün', rates: null, gate: 't', extra: '', sold: 80}],
    barem: snapshotFromTemplate({id: 'x', name: 'Tür testi', tiers: [
      {id: 'a', name: '%80', threshold: 0.8, rate: 450, primType: 'fixed', primValue: 1000},
      {id: 'b', name: '%90', threshold: 0.9, rate: 550, primType: 'percent', primValue: 10},
      {id: 'c', name: '%100', threshold: 1, rate: 650, primType: 'multiplier', primValue: 1.5}
    ]})
  };
  // 80 adet / 100 hedef = %80 → 1. kademe: ürün 80×450 + sabit 1000
  assert.equal(targetBonus(d, d.targets[0], 0, 80), 1000);
  assert.equal(earnTotal(d), 80 * 450 + 1000);
  assert.equal(targetEarn(d, d.targets[0]), 80 * 450 + 1000);
  // %90 → taban 90 × 550 = 49500, %10 = 4950
  assert.equal(targetBonus(d, d.targets[0], 1, 90), 4950);
  // %100 → taban 100 × 650 = 65000, ×1.5 = 97500
  assert.equal(targetBonus(d, d.targets[0], 2, 100), 97500);
  assert.equal(targetBonus({...d, barem: null}, d.targets[0], 1, 90), 0, 'baremsiz bonus 0');
});

test('barem olmayan aya şablon uygulanabilir (ilk kurulum)', () => {
  const d = legacy(); // baremsiz
  const tpl = {id: 'dec', name: 'Aralık', tiers: decTiers()};
  const r = applyTemplateToMonth(d, tpl);
  assert.equal(r.ok, true);
  assert.equal(d.barem.locked, false);
  assert.deepEqual(d.barem.tiers.map(t => t.rate), [450, 550, 650]);
  assert.equal(d.barem.revisions.at(-1).action, 'template-applied');
  // Eski referans hâlâ aynı (rates override olduğu için)
  assert.equal(earnTotal(d), 19850);
});

test('kilit sonrası ay snapshotı değişmez, yeni ay kilitlenmeden devralır', () => {
  const d = { ...legacy(), barem: snapshotFromTemplate({id: 'dec', name: 'Aralık', tiers: decTiers()}) };
  assert.equal(lockMonthBarem(d).ok, true);
  assert.equal(d.barem.locked, true);
  assert.equal(updateMonthTier(d, 0, 'rate', 999).reason, 'Bu ayın baremi kilitli.');
  assert.equal(addMonthTier(d).reason, 'Bu ayın baremi kilitli.');
  assert.equal(removeMonthTier(d, 0).reason, 'Bu ayın baremi kilitli.');
  assert.equal(applyTemplateToMonth(d, defaultTemplate()).reason, 'Bu ayın baremi kilitli.');
  const next = fresh(d);
  assert.equal(next.barem.locked, false, 'yeni ay kilitsiz açılır');
  assert.equal(next.barem.lockedAt, null);
  assert.deepEqual(barsOf(next.barem), barsOf(d.barem));
});

test('şablon CRUD, doğrulama ve kademe sıralama/taşıma', () => {
  const cfg = {schemaVersion: 2, activeId: 'default', templates: [defaultTemplate([300, 400, 500])], audit: []};
  const id = cfg.templates[0].id;
  assert.equal(setActiveTemplate(cfg, id).ok, true);
  assert.equal(renameTemplate(cfg, id, 'Kasım').ok, true);
  assert.equal(cfg.templates[0].name, 'Kasım');
  const cp = copyTemplate(cfg, id);
  assert.equal(cp.ok, true);
  assert.equal(cfg.templates.length, 2);
  assert.notEqual(cfg.templates[1].id, id);
  assert.equal(addConfigTier(cfg, cp.id, {threshold: 0.6, rate: 200}).ok, true);
  assert.deepEqual(barsOf(cfg.templates[1]), [0.6, 0.7, 0.85, 1]);
  assert.equal(moveTier(cfg.templates[1].tiers, 0, 1).ok, true);
  assert.deepEqual(barsOf(cfg.templates[1]), [0.7, 0.6, 0.85, 1]);
  cfg.templates[1].tiers.sort((a, b) => a.threshold - b.threshold);
  assert.equal(updateConfigTier(cfg, cp.id, 0, 'threshold', 0.75).ok, true);
  assert.equal(removeConfigTier(cfg, cp.id, 0).ok, true);
  assert.equal(deleteTemplate(cfg, cp.id).ok, true);
  assert.equal(deleteTemplate(cfg, id).reason, 'En az bir şablon kalmalı.');
  assert.equal(validateTiers([]).ok, false);
  assert.equal(validateTiers(cfg.templates[0].tiers).ok, true);
  assert.equal(parseThreshold('85'), 0.85);
  assert.equal(pctOf(0.85), 85);
  assert.equal(needForOf({goal: 100}, 1, {tiers: decTiers()}), 85);
  assert.equal(tierOf({tiers: decTiers()}, 0.849999), 0);
  assert.equal(tierOf({tiers: decTiers()}, 0.85), 1);
  assert.deepEqual(namesOf({tiers: decTiers()}), ['%70', '%85', '%100']);
});
