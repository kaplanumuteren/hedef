// Saf hesaplama katmanı — mevcut iş kuralları birebir korunur (docs/01-analiz.md §3)
import { BAR } from './constants.js';

export const soldFor = (d, id) =>
  (d.products || []).filter(p => p.gate === id || p.extra === id).reduce((s, p) => s + p.sold, 0);

export const ratio = (d, t) => t && t.goal > 0 ? soldFor(d, t.id) / t.goal : 0;

// En yüksek eşik indeksi (eşikler artan sırada); 3'lü sabit baremle birebir aynı
export const tier = (r, bars = BAR) => {
  let k = -1;
  bars.forEach((b, i) => { if (r >= b) k = i; });
  return k;
};

export const gateOf = (d, p) => (d.targets || []).find(t => t.id === p.gate);

export const needFor = (t, i, bars = BAR) => Math.ceil(bars[i] * t.goal - 1e-9);

// Çalışma günlerine göre tempo (eski pace() ile aynı)
export function pace(d, m, now = new Date()) {
  const [y, mm] = m.split('-').map(Number);
  const days = new Date(y, mm, 0).getDate();
  const diff = (now.getFullYear() - y) * 12 + now.getMonth() + 1 - mm;
  const passed = diff > 0 ? days : diff < 0 ? 0 : now.getDate();
  const off = d?.off || {};
  let wp = 0, wl = 0, todayWork = false;
  for (let day = 1; day <= days; day++) {
    const iso = `${m}-${String(day).padStart(2, '0')}`;
    if ((off.wd || []).includes(new Date(y, mm - 1, day).getDay()) || (off.dates || []).includes(iso)) continue;
    if (day <= passed) { wp++; if (diff === 0 && day === passed) todayWork = true; }
    else wl++;
  }
  const dl = diff > 0 ? 0 : wl + (todayWork ? 1 : 0);
  return {days, passed, wp, wl, dl, cur: diff === 0};
}
