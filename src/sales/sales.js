// Satış işlemleri ve log yönetimi (d = ay verisi, m = 'YYYY-MM')
import { pace } from '../core/calc.js';
import { uidNew } from '../core/utils.js';

export const unitsTotal = d => (d.products || []).reduce((s, p) => s + p.sold, 0);
export const pid = p => p.id || (p.id = uidNew());

export function bump(d, delta, m, ts = Date.now()) {
  if (!pace(d, m).cur) return;
  d.daily = d.daily || {};
  const k = String(new Date(ts).getDate());
  d.daily[k] = Math.max(0, (d.daily[k] || 0) + delta);
}

export function addLog(d, p, n, m, ts = Date.now()) {
  d.log = [...(d.log || []), {p: pid(p), n, t: ts}].slice(-500);
  bump(d, n, m, ts);
}

// n adedi en son girişlerden geri al
export function takeLog(d, p, n, m) {
  const log = d.log || [];
  for (let k = log.length - 1; k >= 0 && n > 0; k--) {
    if (log[k].p !== p.id) continue;
    const x = Math.min(n, log[k].n);
    log[k].n -= x; n -= x; bump(d, -x, m, log[k].t);
    if (!log[k].n) log.splice(k, 1);
  }
  if (n > 0) bump(d, -n, m);
}

export function setSold(d, i, n, m) {
  const p = d.products[i]; if (!p) return false;
  const diff = Math.max(0, n) - p.sold; if (!diff) return false;
  p.sold += diff;
  if (diff > 0) addLog(d, p, diff, m); else takeLog(d, p, -diff, m);
  return true;
}

export function removeSale(d, k, m) {
  const e = d.log?.[k]; if (!e) return false;
  const p = d.products.find(x => x.id === e.p);
  if (p) p.sold = Math.max(0, p.sold - e.n);
  bump(d, -e.n, m, e.t);
  d.log.splice(k, 1);
  return true;
}

// Ekran için en yeni girişten eskiye doğru, ürünü çözümlenmiş liste
export const salesList = d => (d.log || [])
  .map((e, k) => ({e, k, p: d.products.find(x => x.id === e.p)}))
  .filter(x => x.p)
  .reverse();
