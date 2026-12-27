// Ekran şablonları (DOM erişimi yok) — state/context parametre alır
import { esc, tl, n1, money, num } from '../core/utils.js';
import { soldFor, ratio, gateOf, pace } from '../core/calc.js';
import { earn, earnTotal, forecast, tPrim, targetEarn } from '../earnings/earnings.js';
import { salesList, unitsTotal } from '../sales/sales.js';
import { optional, hidden, targetGroups, mainTargets, optionalTargets, targetHasProducts } from '../targets/targets.js';
import { productsByGate, orphanProducts } from '../products/products.js';
import { indicesOf, namesOf, tierOf, needForOf } from '../barems/barem.js';
import { ICONS, iconFor, colorOf, colorStyle, section, when, monthName, emptyCard, monthInput, avatar, CHEV, chip, acc } from './common.js';
import { WD, NAMES } from '../core/constants.js';
import { baremSettingsView } from './barems.js';
import { tutorialView, shouldShowTutorial } from './tutorial.js';
import { APP_VERSION, APP_BUILD } from '../core/version.js';

const item = ([p, i]) => `<div class="item"><span>${esc(p.name)}</span><div class="step"><button class="pm" data-step="-1" data-i="${i}" aria-label="${esc(p.name)} azalt">−</button><button class="num${p.sold ? '' : ' zero'}" data-count="${i}" aria-label="${esc(p.name)} adedi düzelt">${p.sold}</button><button class="pm plus" data-step="1" data-i="${i}" aria-label="${esc(p.name)} ekle">+</button></div></div>`;

export function salesView(ctx) {
  const { data, openD, freshKey } = ctx;
  if (!data.products.length) return emptyCard();
  return targetGroups(data).filter(g => g.list.length).map(g => {
    const sum = g.list.reduce((s, [p]) => s + p.sold, 0);
    return section(openD, freshKey, g.id, esc(g.name), iconFor(g.name), sum ? `<span class="badge">${sum}</span>` : '', () => g.list.map(item).join(''), colorOf(data, g.id));
  }).join('');
}

const dayKey = ts => {
  const d = new Date(ts);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};
const inRange = (ts, range, day, month) => {
  const d = new Date(ts);
  const now = new Date();
  const sameDay = (a, b) => a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
  if (range === 'today') return sameDay(d, now);
  if (range === 'yesterday') { const y = new Date(now); y.setDate(now.getDate() - 1); return sameDay(d, y); }
  if (range === 'week') { const from = new Date(now); from.setHours(0,0,0,0); from.setDate(from.getDate() - 6); return d >= from && d <= now; }
  if (range === 'day') return day ? dayKey(ts) === day : true;
  if (range === 'month') return month ? dayKey(ts).slice(0, 7) === month : true;
  return true;
};

export function logResults(ctx) {
  const { data, month, logf } = ctx;
  const f = logf || {q:'', product:'', range:'all', day:''};
  const sales = salesList(data);
  const q = (f.q || '').trim().toLowerCase();
  const filtered = sales.filter(({ e, p }) => {
    if (f.product && p.id !== f.product) return false;
    if (!inRange(e.t, f.range || 'all', f.day, month)) return false;
    if (q && !p.name.toLowerCase().includes(q)) return false;
    return true;
  });
  const total = filtered.reduce((s, x) => s + (x.e.n || 0), 0);
  const rows = filtered.map(({ e, k, p }) => `<div class="item sale"><span>${esc(p.name)}${e.n > 1 ? ` ×${e.n}` : ''}</span><small>${when(e.t)}</small><button class="del" data-dels="${k}" aria-label="Sil">✕</button></div>`).join('');
  const hasFilter = !!(f.q || f.product || (f.range && f.range !== 'all') || f.day);
  return `<div class="row" style="justify-content:space-between;gap:8px"><small>${filtered.length} kayıt · ${total} adet</small>${hasFilter ? '<button class="alt" data-lclear="1">Filtreyi temizle</button>' : ''}</div>
    <div class="card stack" style="gap:0;padding:0;overflow:hidden;margin:0">
      ${rows || '<div class="item"><small>Bu filtreye uygun satış yok.</small></div>'}
    </div>`;
}

export function historyView(ctx) {
  const { data, logf } = ctx;
  const f = logf || {q:'', product:'', range:'all', day:''};
  const productOpts = ['<option value="">Tüm ürünler</option>', ...data.products.map(p => `<option value="${esc(p.id)}" ${f.product === p.id ? 'selected' : ''}>${esc(p.name)}</option>`)].join('');
  const ranges = [['all','Tümü'],['today','Bugün'],['yesterday','Dün'],['week','Son 7 gün'],['day','Gün seç']];
  return `<header><h1>Kayıtlar</h1>${avatar}</header>
    <div class="card stack">
      <div class="row" style="gap:8px;flex-wrap:wrap">
        <input id="logq" placeholder="Ürün ara" value="${esc(f.q || '')}" style="flex:1;min-width:140px">
        <select id="logproduct" style="flex:1;min-width:160px">${productOpts}</select>
      </div>
      <div class="chips wrap">${ranges.map(([v,l]) => chip(`data-lrange="${v}"`, l, (f.range || 'all') === v)).join('')}</div>
      ${(f.range || 'all') === 'day' ? `<input type="date" id="logday" value="${esc(f.day || '')}">` : ''}
    </div>
    <div id="logresults">${logResults(ctx)}</div>`;
}

function targetCard(ctx, t, P) {
  const { data, openD, freshKey, sim } = ctx;
  const s = soldFor(data, t.id), r = s / t.goal, k = 'a-' + t.id, on = !!openD[k];
  const names = namesOf(data.barem), idx = indicesOf(data.barem);
  const next = idx.find(i => s < needForOf(t, i, data.barem));
  const sub = next === undefined ? '<span class="ok">Hedef tamam ✓</span>' : `${names[next]} için <b>${needForOf(t, next, data.barem) - s} satış</b> kaldı`;
  let body = '';
  if (on) {
    const avg = P.wp ? s / P.wp : 0, x = sim[t.id] ?? Math.round(avg), end = s + x * P.wl;
    const lvl = tierOf(data.barem, end / t.goal);
    body = `<div class="body${freshKey === k ? ' new' : ''}">
      <div class="stats"><div><small>Toplam satış</small><b>${s} <small>/ ${t.goal}</small></b></div><div><small>Günlük ortalama</small><b>${P.wp ? n1(avg) : '—'}</b></div></div>
      <div class="tiers" style="grid-template-columns:repeat(${names.length},1fr)">${idx.map(i => { const rem = needForOf(t, i, data.barem) - s; return `<div class="tier${rem <= 0 ? ' done' : ''}"><small>${esc(names[i])}</small><b>${rem <= 0 ? '✓' : rem}</b><small>${rem <= 0 ? 'tamam' : 'kaldı'}</small></div>`; }).join('')}</div>`;
    if (P.wl > 0) body += `<div class="sim"><span>Günde kaç satarım?</span><div class="step"><button class="pm" data-sim="-1" data-id="${esc(t.id)}" data-x="${x}" aria-label="azalt">−</button><span class="num">${x}</span><button class="pm plus" data-sim="1" data-id="${esc(t.id)}" data-x="${x}" aria-label="artır">+</button></div></div>
      <div class="result">Ay sonu <b>${end} adet · %${Math.floor(end / t.goal * 100)}</b><br><span class="${lvl < 0 ? 'no' : 'ok'}">${lvl < 0 ? 'barem altı' : names[lvl] + ' baremi'}</span></div>`;
    body += '</div>';
  }
  return `<div class="group" ${colorStyle(data, t.id)}><button class="head" data-acc="${esc(k)}" aria-expanded="${on}"><span class="ring" style="--p:${Math.min(100, r * 100)}"><b>%${Math.floor(r * 100)}</b></span><span class="title">${esc(t.name)}<small>${sub}</small></span>${CHEV}</button>${body}</div>`;
}

export function analysis(ctx) {
  const { data, month, openD, sim } = ctx;
  const head = `<header><h1>Analiz</h1>${avatar}</header>`;
  if (!data.targets.length) return head + emptyCard();
  const P = pace(data, month);
  const vis = data.targets.filter(t => !hidden(t) && t.goal > 0);
  let h = head + `<div class="sum"><span>${monthName(month)}</span><span>${P.wl ? `bugünden sonra ${P.wl} çalışma günü` : 'son çalışma günü'}</span></div>`;
  if (!vis.length) return h + '<div class="card"><small>Gösterilecek hedef yok. Profil → Ayarlar\'dan hedef adedi gir.</small></div>';
  h += mainTargets(data).map(t => targetCard(ctx, t, P)).join('');
  const opt = optionalTargets(data);
  if (opt.length) h += acc(openD, 'a-opt', 'Opsiyonel hedefler', opt.length, () => opt.map(t => targetCard(ctx, t, P)).join(''));
  return h;
}

export function moneyView(ctx) {
  const { data, month, openD, freshKey } = ctx;
  const P = pace(data, month), end = forecast(data, P);
  let h = `<div class="card hero"><small>${monthName(month)} kazancın</small><div class="big">${money(earnTotal(data))}</div><div class="foot"><span>Ay sonu tahmini</span><b>${end === null ? '—' : money(end)}</b></div></div>`;
  const list = data.targets.map(t => ({ t, s: soldFor(data, t.id), ps: data.products.filter(p => p.gate === t.id) })).filter(x => x.ps.length);
  const names = namesOf(data.barem), idx = indicesOf(data.barem);
  const tip = P.cur && list.map(({ t, s }) => {
    const i = idx.find(i => s < needForOf(t, i, data.barem));
    if (i === undefined || !s || !(t.goal > 0)) return null;
    return { t, more: needForOf(t, i, data.barem) - s, gain: tPrim(data, t, i, needForOf(t, i, data.barem)) - targetEarn(data, t) };
  }).filter(x => x && x.gain > 0).sort((a, b) => a.more - b.more)[0];
  if (tip) h += `<div class="card tip"><small>En yakın fırsat</small><b>${esc(tip.t.name)}: ${tip.more} satış daha → <span class="ok">+${money(tip.gain)}</span></b></div>`;
  h += list.map(({ t, s, ps }) => {
    const k = 'm-' + t.id, on = !!openD[k], cur = tierOf(data.barem, ratio(data, t));
    const body = !on ? '' : `<div class="body${freshKey === k ? ' new' : ''}">${s && t.goal > 0 ? `<div class="tiers" style="grid-template-columns:repeat(${names.length},1fr)">${idx.map(i => `<div class="tier${i === cur ? ' done' : ''}"><small>${esc(names[i])}</small><b class="cash">${Math.round(tPrim(data, t, i, Math.max(needForOf(t, i, data.barem), s))).toLocaleString('tr-TR')}</b><small>TL</small></div>`).join('')}</div>` : ''}
      ${ps.map(p => `<div class="item sale"><span>${esc(p.name)} <small>×${p.sold}</small></span><b>${cur < 0 ? '—' : money(earn(data, p))}</b></div>`).join('')}</div>`;
    return `<div class="group" ${colorStyle(data, t.id)}><button class="head" data-acc="${esc(k)}" aria-expanded="${on}"><span class="title">${esc(t.name)}<small>${cur < 0 ? 'barem altı' : names[cur] + ' baremi'}</small></span><b class="money">${money(targetEarn(data, t))}</b>${CHEV}</button>${body}</div>`;
  }).join('');
  return list.length ? h : h + emptyCard();
}

export function statsView(ctx) {
  const { allMonths, month, data, barSel } = ctx;
  if (!allMonths) return '<div class="card"><small>Yükleniyor…</small></div>';
  const all = { ...allMonths, [month]: data };
  const [y, m] = month.split('-').map(Number);
  const months = [5, 4, 3, 2, 1, 0].map(back => {
    const d = new Date(y, m - 1 - back, 1), k = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
    return { k, short: d.toLocaleDateString('tr-TR', { month: 'short' }), e: all[k]?.products ? earnTotal(all[k]) : null };
  });
  const max = Math.max(1, ...months.map(x => x.e || 0)), sel = months[barSel], prev = months[barSel - 1];
  const diff = sel.e !== null && prev && prev.e !== null ? sel.e - prev.e : null;
  let h = `<div class="card"><small>Aylara göre kazanç</small><div class="chart">${months.map((x, i) => `<button class="col${i === barSel ? ' on' : ''}" data-mb="${i}" aria-label="${monthName(x.k)}">
    <span>${x.e ? Math.round(x.e / 1000) + 'k' : '—'}</span><i style="height:${x.e ? x.e / max * 80 : 4}%"></i>${x.short}</button>`).join('')}</div>
    <div class="pick"><b>${monthName(sel.k)}</b><span>${sel.e === null ? 'Veri yok' : money(sel.e)}</span></div>
    <small>${diff === null ? 'Geçen ayla karşılaştırmak için iki ayın verisi olmalı.' : `${diff >= 0 ? '+' : ''}${money(diff)} geçen aya göre`}</small></div>`;
  const total = Object.values(all).reduce((s, d) => s + (d?.products ? earnTotal(d) : 0), 0);
  const units = Object.values(all).reduce((s, d) => s + (d?.products?.length ? unitsTotal(d) : 0), 0);
  const active = Object.keys(all).filter(k => all[k]?.products?.length).sort().at(-1);
  h += `<div class="two"><div class="card"><small>Toplam kazanılmış</small><b>${money(total)}</b></div><div class="card"><small>Toplam satılan</small><b>${units} adet</b></div></div>`;
  if (active) h += `<div class="card"><small>Son aktif ay</small><b>${monthName(active)}</b></div>`;
  const wd = [0, 0, 0, 0, 0, 0, 0];
  Object.entries(all).forEach(([k, d]) => {
    const [yy, mm] = k.split('-').map(Number);
    Object.entries(d?.daily || {}).forEach(([day, n]) => { wd[new Date(yy, mm - 1, day).getDay()] += n; });
  });
  const wmax = Math.max(...wd);
  if (wmax) h += `<div class="card"><small>Hangi gün daha çok satıyorsun?</small><div class="chart">${WD.map(([i, n]) => `<div class="col${wd[i] === wmax ? ' on' : ''}"><span>${wd[i]}</span><i style="height:${wd[i] / wmax * 70}%"></i>${n}</div>`).join('')}</div></div>`;
  const totalCur = earnTotal(data);
  const by = data.targets.map(t => ({ t, ps: data.products.filter(p => p.gate === t.id) })).filter(x => x.ps.length)
    .map(x => ({ t: x.t, e: x.ps.reduce((a, p) => a + earn(data, p), 0) })).sort((a, b) => b.e - a.e);
  if (by.length) h += `<div class="card"><small>Kazanç nereden geliyor?</small>${by.map(({ t, e }) => `<div class="group meter" ${colorStyle(data, t.id)}><div class="row"><span>${esc(t.name)}</span><b>${money(e)}</b></div><div class="bar"><i style="width:${totalCur ? e / totalCur * 100 : 0}%;background:var(--c)"></i></div></div>`).join('')}</div>`;
  return h;
}

const targetOpts = (data, sel, empty) => (empty ? '<option value="">Yok</option>' : '') + data.targets.map(t => `<option value="${t.id}" ${t.id === sel ? 'selected' : ''}>${esc(t.name)}</option>`).join('');

function targetsSettings(ctx) {
  const { data, openD } = ctx;
  if (!data.targets.length) return '<div class="card"><small>Henüz hedef yok.</small></div><button data-act="addt">+ Hedef ekle</button>';
  return data.targets.map((t, i) => {
    const o = openD['t-' + t.id], tags = [optional(t) ? 'opsiyonel' : '', hidden(t) ? 'gizli' : ''].filter(Boolean).join(' · ');
    return `<div class="card"><div class="row"><button class="link" data-acc="t-${t.id}"><b>${esc(t.name)}</b><small>${tags || 'hedef adedi →'}</small></button>
      <input class="mini" inputmode="numeric" aria-label="Hedef adet" data-t="${i}" data-f="goal" value="${t.goal}"></div>
      ${o ? `<label>Hedef adı</label><input data-t="${i}" data-f="name" value="${esc(t.name)}">
      <label class="chk"><input type="checkbox" data-t="${i}" data-f="optional" ${optional(t) ? 'checked' : ''}> Opsiyonel (olursa iyi olur)</label>
      <label class="chk"><input type="checkbox" data-t="${i}" data-f="hidden" ${hidden(t) ? 'checked' : ''}> Ekranda gizle (hesapta kalır)</label>
      <p><button class="alt" data-delt="${i}">Sil</button></p>` : ''}</div>`;
  }).join('') + '<button data-act="addt">+ Hedef ekle</button>';
}

function productsSettings(ctx) {
  const { data, openD } = ctx;
  const names = namesOf(data.barem), defRates = data.barem?.tiers?.length ? data.barem.tiers.map(t => t.rate ?? 0) : null;
  const row = (p, i) => {
    const key = 'p-' + (p.id || 'i' + i), o = openD[key], own = Array.isArray(p.rates);
    const shown = own ? p.rates : defRates || [0, 0, 0];
    return `<div class="card"><button class="link" data-acc="${key}"><b>${esc(p.name)}</b><small>${shown.map(n1).join(' / ')} TL${own ? '' : ' · kademe varsayılanı'}</small></button>
      ${o ? `<label>Ürün / segment</label><input data-p="${i}" data-f="name" value="${esc(p.name)}">
      ${data.barem?.tiers?.length ? `<label>Prim oranı kaynağı</label><select data-pmode="${i}"><option value="barem" ${own ? '' : 'selected'}>Kademe varsayılanı (aylık)</option><option value="product" ${own ? 'selected' : ''}>Bu ürüne özel oranlar</option></select>` : ''}
      ${own ? `<div style="display:grid;grid-template-columns:repeat(${names.length},1fr);gap:8px">${names.map((n, j) => `<div><label>${esc(n)} TL/adet</label><input inputmode="decimal" data-p="${i}" data-r="${j}" value="${p.rates[j] ?? 0}"></div>`).join('')}</div>` : '<small>Aylık baremdeki adet başı tutarları kullanılır.</small>'}
      <label>Primi belirleyen hedef</label><select data-p="${i}" data-f="gate">${targetOpts(data, p.gate)}</select>
      <label>Ayrıca sayıldığı hedef</label><select data-p="${i}" data-f="extra">${targetOpts(data, p.extra, true)}</select>
      <p><button class="alt" data-delp="${i}">Sil</button></p>` : ''}</div>`;
  };
  let h = '';
  data.targets.forEach(t => { const ps = productsByGate(data, t.id).map(p => [p, data.products.indexOf(p)]); if (ps.length) h += `<small class="gh">${esc(t.name)}</small>` + ps.map(row).join(''); });
  const orphan = orphanProducts(data);
  if (orphan.length) h += '<small class="gh">Hedefi olmayan</small>' + orphan.map(row).join('');
  if (!data.products.length) h += '<div class="card"><small>Henüz ürün yok.</small></div>';
  return h + '<button data-act="addp">+ Ürün ekle</button>';
}

function workSettings(ctx) {
  const { data, month } = ctx;
  const off = data.off || { wd: [], dates: [] }, P = pace(data, month);
  const dates = (off.dates || []).filter(x => x.startsWith(month)).sort();
  return `<div class="card"><small>Çalışmadığın haftalık günler</small>
    <div class="chips wrap" style="margin-top:8px">${WD.map(([k, n]) => chip(`data-wd="${k}"`, n, (off.wd || []).includes(k))).join('')}</div>
    <label>Bu ay izinli bir tarih ekle</label><input type="date" id="offdate" min="${month}-01" max="${month}-${String(P.days).padStart(2, '0')}">
    ${dates.map(d => `<div class="row"><span>${d.split('-').reverse().join('.')}</span><button class="alt" data-rmdate="${d}">Kaldır</button></div>`).join('')}
    <small style="display:block;margin-top:10px">Günlük hedef ve ay sonu tahmini sadece çalışacağın günlere göre hesaplanır. Haftalık günler sonraki aya taşınır, tarihler taşınmaz.</small></div>`;
}

const accountSettings = ({ user, cloud }) => `<div class="card"><small>Hesap</small><div>${esc(user?.email || 'Deneme modu')}</div></div>
  <div class="card stack"><button class="alt" data-act="backup">Verilerimi yedekle (indir)</button>
  <button class="alt" data-act="restore">Yedekten geri yükle</button>
  <button class="alt" data-act="reset">Bu ayın satışlarını sıfırla</button>
  <button class="alt" data-tut="reset">Rehberi tekrar göster</button>
  ${cloud ? '<button class="alt" data-act="out">Çıkış yap</button>' : ''}
  <small>Yedek, tüm aylarını ve barem şablonlarını tek dosya olarak indirir. Geri yükleme seçtiğin yedek dosyasındaki verileri bu hesaba/cihaza yazar.</small></div>
  <div class="card"><small>Sürüm</small><div>v${esc(APP_VERSION)}</div><small>build ${esc(APP_BUILD)}</small></div>`;

export function settings(ctx) {
  const { data, openD, baremCfg, baremSel } = ctx;
  return acc(openD, 's-t', 'Hedefler', data.targets.length, () => targetsSettings(ctx))
    + acc(openD, 's-p', 'Ürünler', data.products.length, () => productsSettings(ctx))
    + acc(openD, 's-w', 'Çalışma günleri', '', () => workSettings(ctx))
    + acc(openD, 's-b', 'Baremler', data.barem ? namesOf(data.barem).join(' · ') : 'yok', () => baremCfg ? baremSettingsView(data, baremCfg, baremSel) : '<div class="card"><small>Yükleniyor…</small></div>')
    + acc(openD, 's-a', 'Hesap', '', () => accountSettings(ctx));
}

export function profile(ctx) {
  const { ui, month } = ctx;
  const tabs = [['money', 'Kazanç'], ['stats', 'İstatistik'], ['set', 'Ayarlar']];
  const h = `<header class="left"><button class="round alt" data-tab="ana" aria-label="Geri">‹</button><h1>Profil</h1></header>
    <div class="chips">${tabs.map(([k, n]) => chip(`data-pt="${k}"`, n, ui.ptab === k)).join('')}</div>${monthInput(month)}`;
  return h + (ui.ptab === 'stats' ? statsView(ctx) : ui.ptab === 'set' ? settings(ctx) : moneyView(ctx));
}

export function appView(ctx) {
  const { tab } = ctx;
  let h = ctx.cloud ? '' : '<div class="warn"><b>Deneme modu:</b> veriler yalnızca bu cihazda.</div>';
  if (shouldShowTutorial(ctx.ui)) h += tutorialView(ctx.ui?.tut || 0);
  if (tab === 'sales') h += '<h1>Satış</h1>' + salesView(ctx);
  if (tab === 'log') h += historyView(ctx);
  if (tab === 'ana') h += analysis(ctx);
  if (tab === 'pro') h += profile(ctx);
  h += `<nav>${[['sales', 'Satış'], ['log', 'Kayıtlar'], ['ana', 'Analiz']].map(([k, n]) => `<button class="${tab === k || (k === 'ana' && tab === 'pro') ? '' : 'alt'}" data-tab="${k}">${n}</button>`).join('')}</nav>`;
  return h;
}

export function loginView() {
  return `<h1>Hedef Takip</h1><form class="card stack" id="f">
    <input type="email" name="email" placeholder="E-posta" autocomplete="email" required>
    <input type="password" name="pass" placeholder="Şifre (en az 6 karakter)" minlength="6" required>
    <button name="login">Giriş yap</button>
    <button class="alt" type="button" id="google">Google ile giriş yap</button>
    <button class="alt" name="signup">Kayıt ol</button>
    <button class="alt" type="button" id="reset">Şifremi unuttum</button>
    <small id="msg"></small></form>`;
}
