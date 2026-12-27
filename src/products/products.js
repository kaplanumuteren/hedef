// Ürün yönetimi (d = ay verisi)
import { uidNew, num } from '../core/utils.js';
import { pid } from '../sales/sales.js';

export { pid };

export function addProduct(d) {
  if (!d.targets.length) return {ok: false, reason: 'no-target'};
  const id = uidNew();
  // Barem varsa yeni ürün kademe varsayılanını devralır (p.rates = null);
  // yoksa eski 3'lü [0,0,0] override davranışı korunur.
  d.products.push({
    id, name: 'Yeni ürün',
    rates: d.barem?.tiers?.length ? null : [0, 0, 0],
    gate: d.targets[0].id, extra: '', sold: 0
  });
  return {ok: true, id};
}

export function updateProduct(d, i, f, value, rateIdx) {
  const p = d.products[i]; if (!p) return;
  if (rateIdx !== undefined) {
    if (!Array.isArray(p.rates)) p.rates = [0, 0, 0];
    p.rates[rateIdx] = num(value);
  } else p[f] = value;
}

export const useBaremDefault = (d, i) => {
  const p = d.products[i]; if (!p) return;
  p.rates = null;
};
export const useProductRates = (d, i, barem) => {
  const p = d.products[i]; if (!p) return;
  p.rates = barem?.tiers?.length ? barem.tiers.map(t => Number(t.rate) || 0) : [0, 0, 0];
};

export const removeProduct = (d, i) => d.products.splice(i, 1);
export const productsByGate = (d, id) => d.products.filter(p => p.gate === id);
export const orphanProducts = d => d.products.map((p, i) => [p, i])
  .filter(([p]) => !d.targets.some(t => t.id === p.gate));
