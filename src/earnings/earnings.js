// Kazanç ve prim hesaplamaları (docs/01-analiz.md §3.3 + Aşama 5 dinamik barem)
// Barem parametresi verilmezse eski 3 kademeli davranış birebir korunur.
import { ratio, gateOf, soldFor } from '../core/calc.js';
import { tierOf, effectiveRates, targetBonus, targetEarn } from '../barems/barem.js';

export { targetEarn, targetBonus } from '../barems/barem.js';

export const earn = (d, p, barem = d?.barem) => {
  const i = tierOf(barem, ratio(d, gateOf(d, p)));
  return i < 0 ? 0 : p.sold * (effectiveRates(d, p, barem)[i] || 0);
};

export const earnTotal = (d, barem = d?.barem) =>
  (d.products || []).reduce((s, p) => s + earn(d, p, barem), 0) +
  (d.targets || []).reduce((s, t) => {
    const i = tierOf(barem, t.goal > 0 ? soldFor(d, t.id) / t.goal : 0);
    return s + (i < 0 ? 0 : targetBonus(d, t, i, soldFor(d, t.id), barem));
  }, 0);

// Hedef t, i. baremde "units" adette biterse o hedefin toplam prim tahmini
export const tPrim = (d, t, i, units, barem = d?.barem) => {
  const s = soldFor(d, t.id);
  if (!s) return 0;
  const rate = effectiveRates(d, {rates: null}, barem);
  return (d.products || []).filter(p => p.gate === t.id)
    .reduce((a, p) => a + p.sold * (units / s) * ((effectiveRates(d, p, barem)[i] ?? rate[i]) || 0), 0)
    + targetBonus(d, t, i, units, barem);
};

// Ay sonu: aynı hızla devam ederse
export const forecast = (d, P, barem = d?.barem) => !P.wp ? null :
  (d.products || []).reduce((s, p) => {
    const f = 1 + P.wl / P.wp;
    const t = gateOf(d, p);
    const i = tierOf(barem, ratio(d, t) * f);
    return i < 0 ? s : s + p.sold * f * (effectiveRates(d, p, barem)[i] || 0);
  }, 0) + (d.targets || []).reduce((s, t) => {
    const f = 1 + P.wl / P.wp, u = soldFor(d, t.id) * f;
    const i = tierOf(barem, t.goal > 0 ? u / t.goal : 0);
    return s + (i < 0 ? 0 : targetBonus(d, t, i, u, barem));
  }, 0);
