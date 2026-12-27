// Saf yardımcı fonksiyonlar (DOM / ağ / depolama bağımlılığı yok)
export const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
export const tl = n => n.toLocaleString('tr-TR', {maximumFractionDigits: 2}) + ' TL';
export const n1 = n => n.toLocaleString('tr-TR', {maximumFractionDigits: 1});
export const num = v => Math.max(0, Number(String(v).replace(',', '.')) || 0);
export const uidNew = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
export const curMonth = (now = new Date()) => `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
export const money = x => tl(Math.round(x));
export const isMonthKey = k => /^\d{4}-\d{2}$/.test(k);
