// Ortak görünüm yardımcıları (DOM yok, sadece HTML string üretir)
import { esc } from '../core/utils.js';

export const CHEV = '<svg class="chev" viewBox="0 0 24 24"><path d="M6 9l6 6 6-6"/></svg>';
export const chip = (attr, label, on) => `<button class="chip${on ? ' on' : ''}" ${attr}>${label}</button>`;
export const acc = (openD, key, title, sub, body) =>
  `<button class="acc" data-acc="${key}"><span>${title}</span><small>${sub}</small><i>${openD[key] ? '▴' : '▾'}</i></button>${openD[key] ? `<div class="accbody">${body()}</div>` : ''}`;

export const ICONS = {
  phone: '<rect x="7" y="3" width="10" height="18" rx="2.5"/><path d="M11 18h2"/>',
  tablet: '<rect x="4" y="3" width="16" height="18" rx="2.5"/><path d="M11 18h2"/>',
  watch: '<rect x="6" y="7" width="12" height="10" rx="3"/><path d="M9 7l1-4h4l1 4M9 17l1 4h4l1-4"/>',
  head: '<path d="M4 14v-2a8 8 0 0 1 16 0v2"/><rect x="3" y="14" width="4" height="6" rx="2"/><rect x="17" y="14" width="4" height="6" rx="2"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>'
};
export const iconFor = name => ICONS[/tab/i.test(name) ? 'tablet' : /wear|watch|saat|bud/i.test(name) ? 'watch' : /aksesuar|kulakl/i.test(name) ? 'head' : 'phone'];

const COLORS = [['#6750a4', '#b9a1ff'], ['#1769aa', '#86c5ff'], ['#00796b', '#6fdcc8'], ['#a8500f', '#ffb783'], ['#a8336a', '#ff9ec4'], ['#5f6b14', '#cbd87a']];
export function colorOf(data, id) {
  const has = t => data.products.some(p => p.gate === t.id);
  const order = [...data.targets.filter(has), ...data.targets.filter(t => !has(t))];
  return COLORS[Math.max(0, order.findIndex(t => t.id === id)) % COLORS.length];
}
export const colorStyle = (data, id) => { const [a, b] = colorOf(data, id); return `style="--cl:${a};--cd:${b}"`; };

export function section(openD, freshKey, key, title, icon, info, rows, color, extra = '') {
  const k = 'g-' + key, on = !!openD[k];
  return `<div class="group${extra}"${color ? ` style="--cl:${color[0]};--cd:${color[1]}"` : ''}><button class="head" data-acc="${esc(k)}" aria-expanded="${on}"><span class="ico"><svg viewBox="0 0 24 24">${icon}</svg></span><span class="title">${title}</span>${info}<svg class="chev" viewBox="0 0 24 24"><path d="M6 9l6 6 6-6"/></svg></button>${on ? `<div class="body${freshKey === k ? ' new' : ''}">${rows()}</div>` : ''}</div>`;
}

export const when = ts => {
  const t = new Date(ts), y = new Date(); y.setDate(y.getDate() - 1);
  const day = t.toDateString() === new Date().toDateString() ? 'bugün' : t.toDateString() === y.toDateString() ? 'dün' : t.toLocaleDateString('tr-TR', {day: 'numeric', month: 'long'});
  return day + ' ' + t.toLocaleTimeString('tr-TR', {hour: '2-digit', minute: '2-digit'});
};

export const monthName = k => new Date(k + '-01T12:00').toLocaleDateString('tr-TR', {month: 'long', year: 'numeric'});
export const emptyCard = () => `<div class="card"><b>Hoş geldin 👋</b><p>Henüz hedef veya ürün yok. Profil bölümünden önce hedeflerini, sonra ürünlerini ekle.</p><button data-act="gosettings">Profile git</button></div>`;
export const monthInput = month => `<input type="month" id="month" value="${month}">`;
export const avatar = '<button class="round avatar" data-tab="pro" aria-label="Profil"><svg width="26" height="26" viewBox="0 0 24 24" fill="currentColor"><circle cx="12" cy="8.5" r="4"/><path d="M4 20c0-4 3.6-6 8-6s8 2 8 6z"/></svg></button>';
