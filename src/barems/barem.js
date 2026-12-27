// Dinamik barem motoru (Aşama 5) — saf fonksiyonlar, Firestore/DOM bağımsız
// Kararlar: docs/01-analiz.md §6 + docs/05-dinamik-barem.md
import { BAR, NAMES } from '../core/constants.js';
import { soldFor } from '../core/calc.js';
import { uidNew, num } from '../core/utils.js';

// primType: 'unit' mevcut davranış (ürün adedi × TL/adet); diğerleri hedef bazlı ek prim
export const PRIM_TYPES = [
  ['unit', 'Adet başı TL'],
  ['fixed', 'Sabit tutar'],
  ['percent', 'Yüzdelik prim'],
  ['multiplier', 'Katsayı']
];

export const defaultTiers = (rates = [300, 400, 500]) => BAR.map((threshold, i) => ({
  id: uidNew(),
  name: NAMES[i],
  threshold,
  rate: Number(rates[i]) || 0,
  primType: 'unit',
  primValue: Number(rates[i]) || 0
}));

export const defaultTemplate = rates => ({
  id: 'default',
  name: 'Standart barem',
  tiers: defaultTiers(rates),
  updatedAt: Date.now()
});

export const cloneTiers = tiers => tiers.map(t => ({...t}));
export const barsOf = barem => barem?.tiers?.length ? barem.tiers.map(t => Number(t.threshold) || 0) : BAR;
export const namesOf = barem => barem?.tiers?.length ? barem.tiers.map(t => t.name) : NAMES;
export const indicesOf = barem => barsOf(barem).map((_, i) => i);

// En yüksek eşik indeksi (eşikler artan sırada); barem yoksa eski 3'lü davranış
export const tierOf = (barem, r) => {
  let k = -1;
  barsOf(barem).forEach((b, i) => { if (r >= b) k = i; });
  return k;
};

export const needForOf = (t, i, barem) => Math.ceil(barsOf(barem)[i] * t.goal - 1e-9);

// Ürün rates'i varsa override (mevcut veri korunur), yoksa aylık kademe varsayılanı
export const effectiveRates = (d, p, barem = d?.barem) =>
  Array.isArray(p.rates) || barem?.tiers?.length
    ? (Array.isArray(p.rates) ? p.rates : barem.tiers.map(t => Number(t.rate) || 0))
    : [0, 0, 0];

export const usesBaremDefault = p => !Array.isArray(p.rates);

// Hedef bazlı ek prim (yalnızca primType !== 'unit'); taban = units × kademe adet başı tutarı
export function targetBonus(d, t, i, units, barem = d?.barem) {
  const tr = barem?.tiers?.[i];
  if (!tr || tr.primType === 'unit') return 0;
  const v = Number(tr.primValue) || 0;
  if (tr.primType === 'fixed') return v;
  const base = units * (Number(tr.rate) || 0);
  if (tr.primType === 'percent') return base * v / 100;
  if (tr.primType === 'multiplier') return base * v;
  return 0;
}

// Hedefin güncel toplam kazancı (ürün primleri + ulaşılan kademe bonusu)
export function targetEarn(d, t, barem = d?.barem) {
  const i = tierOf(barem, soldFor(d, t.id) / (t.goal > 0 ? t.goal : 1));
  const ps = (d.products || []).filter(p => p.gate === t.id);
  return ps.reduce((a, p) => a + unitEarn(d, p, barem), 0) + targetBonus(d, t, i, soldFor(d, t.id), barem);
}

export const unitEarn = (d, p, barem = d?.barem) => {
  const t = (d.targets || []).find(x => x.id === p.gate);
  const i = tierOf(barem, t && t.goal > 0 ? soldFor(d, t.id) / t.goal : 0);
  return i < 0 ? 0 : p.sold * (effectiveRates(d, p, barem)[i] || 0);
};

export const totalEarn = (d, barem = d?.barem) =>
  (d.products || []).reduce((s, p) => s + unitEarn(d, p, barem), 0) +
  (d.targets || []).reduce((s, t) => {
    const i = tierOf(barem, t.goal > 0 ? soldFor(d, t.id) / t.goal : 0);
    return s + (i < 0 ? 0 : targetBonus(d, t, i, soldFor(d, t.id), barem));
  }, 0);

export function validateTiers(tiers) {
  if (!Array.isArray(tiers) || !tiers.length) return {ok: false, reason: 'En az bir kademe gerekli.'};
  for (const t of tiers) {
    if (!(Number(t.threshold) > 0) || Number(t.threshold) > 2) return {ok: false, reason: 'Yüzdeler 0 ile 200 arasında olmalı.'};
    if (!(Number(t.rate) >= 0)) return {ok: false, reason: 'Adet başı tutar negatif olamaz.'};
    if (!PRIM_TYPES.some(([k]) => k === t.primType)) return {ok: false, reason: 'Geçersiz prim türü.'};
  }
  return {ok: true};
}

export const sortTiers = tiers => [...tiers].sort((a, b) => Number(a.threshold) - Number(b.threshold));

// ---- Şablon ve aylık snapshot yönetimi ----
export const newTemplate = (name, tiers) => ({
  id: uidNew(), name: name || 'Yeni barem', tiers: sortTiers(cloneTiers(tiers)), updatedAt: Date.now()
});
export const duplicateTemplate = tpl => ({
  ...newTemplate(tpl.name + ' (kopya)', tpl.tiers), tiers: cloneTiers(tpl.tiers)
});
export const updateTemplateTier = (tpl, i, field, value) => {
  const t = tpl.tiers[i]; if (!t) return {ok: false};
  t[field] = field === 'threshold' || field === 'rate' || field === 'primValue' ? num(value) : value;
  if (field === 'primType') {
    t.primValue = value === 'unit' || value === 'fixed' ? (Number(t.rate) || 0) : value === 'percent' ? 10 : 1;
  }
  if (field === 'rate' && t.primType === 'unit') t.primValue = t.rate;
  if (field === 'primValue' && t.primType === 'unit') t.rate = t.primValue;
  tpl.tiers = sortTiers(tpl.tiers);
  tpl.updatedAt = Date.now();
  return {ok: true};
};

// Aylık snapshot: ay dokümanı içinde tek kopya, önceki aydan otomatik devralınır, kilitlenince değişmez
export const snapshotFromTemplate = (tpl, prevRevisions = []) => ({
  templateId: tpl.id,
  name: tpl.name,
  locked: false,
  lockedAt: null,
  tiers: cloneTiers(tpl.tiers),
  revisions: prevRevisions.slice(-10)
});

export const inheritBarem = prev => prev?.barem?.tiers?.length
  ? { ...prev.barem, locked: false, lockedAt: null, tiers: cloneTiers(prev.barem.tiers), revisions: [] }
  : undefined;

export const canEditMonthBarem = d => !d?.barem?.locked;

function monthMutation(d, fn) {
  if (!canEditMonthBarem(d)) return {ok: false, reason: 'Bu ayın baremi kilitli.'};
  if (!d.barem?.tiers?.length) return {ok: false, reason: 'Bu ayda barem yok.'};
  const r = fn(d.barem);
  if (!r.ok) return r;
  const valid = validateTiers(d.barem.tiers);
  if (!valid.ok) return valid;
  d.barem.tiers = sortTiers(d.barem.tiers);
  d.barem.revisions = [...(d.barem.revisions || []), {at: Date.now(), action: r.action, tiers: cloneTiers(d.barem.tiers)}].slice(-10);
  return {ok: true};
}

export const applyTemplateToMonth = (d, tpl) => {
  if (d?.barem?.locked) return {ok: false, reason: 'Bu ayın baremi kilitli.'};
  const prev = Array.isArray(d?.barem?.revisions) ? d.barem.revisions : [];
  const snap = snapshotFromTemplate(tpl, prev);
  const valid = validateTiers(snap.tiers);
  if (!valid.ok) return valid;
  snap.tiers = sortTiers(snap.tiers);
  snap.revisions = [...prev, {at: Date.now(), action: 'template-applied', tiers: cloneTiers(snap.tiers)}].slice(-10);
  d.barem = snap;
  return {ok: true};
};

export const updateMonthTier = (d, i, field, value) =>
  monthMutation(d, barem => updateTemplateTier(barem, i, field, value).ok
    ? {ok: true, action: 'tier-updated'} : {ok: false, reason: 'Geçersiz kademe.'});

export const addMonthTier = (d, tier) =>
  monthMutation(d, barem => {
    if (barem.tiers.length >= 6) return {ok: false, reason: 'En fazla 6 kademe olabilir.'};
    barem.tiers.push({
      id: uidNew(),
      name: tier?.name || `%${Math.round((Number(tier?.threshold) || 1) * 100)}`,
      threshold: Number(tier?.threshold) || 1,
      rate: Number(tier?.rate) || 0,
      primType: tier?.primType || 'unit',
      primValue: Number(tier?.primValue ?? tier?.rate) || 0
    });
    return {ok: true, action: 'tier-added'};
  });

export const removeMonthTier = (d, i) =>
  monthMutation(d, barem => {
    if (barem.tiers.length <= 1) return {ok: false, reason: 'En az bir kademe kalmalı.'};
    barem.tiers.splice(i, 1);
    return {ok: true, action: 'tier-removed'};
  });

export const lockMonthBarem = d => {
  if (!d.barem?.tiers?.length) return {ok: false, reason: 'Bu ayda barem yok.'};
  if (d.barem.locked) return {ok: false, reason: 'Zaten kilitli.'};
  d.barem.locked = true;
  d.barem.lockedAt = Date.now();
  d.barem.revisions = [...(d.barem.revisions || []), {at: d.barem.lockedAt, action: 'locked', tiers: cloneTiers(d.barem.tiers)}].slice(-10);
  return {ok: true};
};

export const auditEntry = (action, detail = {}) => ({
  id: uidNew(), at: Date.now(), action, ...detail
});

export const parseThreshold = v => num(String(v).replace(',', '.').replace('%', '')) / 100;
export const pctOf = v => Math.round((Number(v) || 0) * 100);
