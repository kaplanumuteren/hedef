// Hedef yönetimi (d = ay verisi)
import { uidNew, num } from '../core/utils.js';

export const optional = t => t.optional ?? (t.id === 'high' || t.id === 'ff8');
export const hidden = t => !!t.hidden;

export function addTarget(d) {
  const id = uidNew();
  d.targets.push({id, name: 'Yeni hedef', goal: 0, optional: false});
  return id;
}

export function updateTarget(d, i, f, value) {
  const t = d.targets[i]; if (!t) return;
  t[f] = f === 'goal' ? Math.floor(num(value))
    : (f === 'optional' || f === 'hidden') ? !!value : value;
}

export const targetHasProducts = (d, id) => d.products.some(p => p.gate === id);

export function removeTarget(d, i) {
  const t = d.targets[i]; if (!t) return {ok: false, reason: 'missing'};
  if (d.products.some(p => p.gate === t.id)) return {ok: false, reason: 'has-products'};
  d.targets.splice(i, 1);
  d.products.forEach(p => { if (p.extra === t.id) p.extra = ''; });
  return {ok: true};
}

// Satış ekranı grupları: hedefler + bağlı olmayan ürünler
export function targetGroups(d) {
  const all = d.products.map((p, i) => [p, i]);
  const groups = d.targets.map(t => ({id: t.id, name: t.name, list: all.filter(([p]) => p.gate === t.id)}));
  groups.push({id: 'diger', name: 'Diğer', list: all.filter(([p]) => !d.targets.some(t => t.id === p.gate))});
  return groups;
}

export const visibleTargets = d => d.targets.filter(t => !hidden(t) && t.goal > 0);
export const mainTargets = d => visibleTargets(d).filter(t => !optional(t));
export const optionalTargets = d => visibleTargets(d).filter(optional);
