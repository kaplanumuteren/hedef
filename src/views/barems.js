// Barem ayarları ekranı — saf HTML üretimi (Firebase/DOM erişimi yok)
import { esc } from '../core/utils.js';
import { PRIM_TYPES, pctOf } from '../barems/barem.js';

const dis = locked => locked ? ' disabled' : '';
const typeOpts = sel => PRIM_TYPES.map(([k, n]) => `<option value="${k}" ${k === sel ? 'selected' : ''}>${n}</option>`).join('');

function tierRows(tiers, prefix, locked) {
  return tiers.map((t, i) => `<div class="btier">
    <div class="row"><b>${esc(t.name || '%' + pctOf(t.threshold))}</b>
      ${locked ? '' : `<span class="bact"><button class="alt" data-${prefix}up="${i}" title="Yukarı taşı">↑</button><button class="alt" data-${prefix}down="${i}" title="Aşağı taşı">↓</button><button class="alt" data-${prefix}del="${i}" title="Sil">✕</button></span>`}
    </div>
    <div class="bgrid">
      <div><label>Yüzde (%)</label><input class="mini" inputmode="decimal" data-${prefix}f="threshold" data-i="${i}" value="${pctOf(t.threshold)}"${dis(locked)}></div>
      <div><label>Adet başı TL</label><input class="mini" inputmode="decimal" data-${prefix}f="rate" data-i="${i}" value="${t.rate ?? 0}"${dis(locked)}></div>
    </div>
    <label>Prim türü</label>
    <select data-${prefix}f="primType" data-i="${i}"${dis(locked)}>${typeOpts(t.primType || 'unit')}</select>
    ${t.primType && t.primType !== 'unit' ? `<label>Prim değeri (${t.primType === 'percent' ? '%' : t.primType === 'multiplier' ? 'katsayı' : 'TL'})</label>
      <input inputmode="decimal" data-${prefix}f="primValue" data-i="${i}" value="${t.primValue ?? 0}"${dis(locked)}>` : ''}
  </div>`).join('') + (locked ? '' : `<button class="alt" data-${prefix}add="1">+ Kademe ekle</button>`);
}

function monthBaremCard(d, cfg) {
  const b = d.barem, locked = !!b?.locked;
  if (!b?.tiers?.length) {
    const tpl = cfg.templates.find(t => t.id === cfg.activeId) || cfg.templates[0];
    return `<div class="card stack"><small>Bu ayın baremi</small>
      <small>Bu ayda henüz barem snapshot'ı yok. Şablonu bu aya uygulayarak başla.</small>
      <div class="row"><select id="barem-tpl">${cfg.templates.map(t => `<option value="${t.id}" ${t.id === tpl?.id ? 'selected' : ''}>${esc(t.name)}</option>`).join('')}</select>
      <button data-mact="apply">Uygula</button></div></div>`;
  }
  return `<div class="card stack"><div class="row"><small>Bu ayın baremi · <b>${esc(b.name)}</b></small><span class="badge">${locked ? '🔒' : '✎'}</span></div>
    ${locked ? `<small style="color:var(--ok)">Kilitlendi${b.lockedAt ? ' · ' + new Date(b.lockedAt).toLocaleDateString('tr-TR') : ''}. Geçmiş hesaplamalar korunur.</small>` : '<small>Her ay kendi kopyasını taşır; şablon değişikliği bu ayı otomatik değiştirmez. Ürünlerin kendi oranları varsa onlar geçerlidir; kademe tutarını kullanmak için Ayarlar → Ürünler → “Kademe varsayılanı” seç.</small>'}
    ${tierRows(b.tiers, 'm', locked)}
    ${locked ? '' : `<label>Şablondan yeniden uygula</label>
      <div class="row"><select id="barem-tpl">${cfg.templates.map(t => `<option value="${t.id}" ${t.id === b.templateId ? 'selected' : ''}>${esc(t.name)}</option>`).join('')}</select>
      <button data-mact="apply">Uygula</button></div>
      <button class="alt" data-mact="lock">Bu ayın baremini kilitle</button>`}
  </div>`;
}

function templatesCard(cfg, selectedId) {
  const tpl = cfg.templates.find(t => t.id === selectedId) || cfg.templates.find(t => t.id === cfg.activeId) || cfg.templates[0];
  return `<div class="card stack"><small>Barem şablonları</small>
    <select id="barem-sel">${cfg.templates.map(t => `<option value="${t.id}" ${t.id === tpl?.id ? 'selected' : ''}>${esc(t.name)}</option>`).join('')}</select>
    ${tpl ? `<div class="row"><input id="barem-rname" value="${esc(tpl.name)}" aria-label="Şablon adı"><button class="alt" data-mact="rename" data-id="${tpl.id}">Adını kaydet</button></div>
      <div class="row"><button class="alt" data-mact="copy" data-id="${tpl.id}">Çoğalt</button>
      ${cfg.templates.length > 1 ? `<button class="alt" data-mact="deltpl" data-id="${tpl.id}">Sil</button>` : ''}</div>
      <small class="gh">${esc(tpl.name)} kademeleri</small>
      ${tierRows(tpl.tiers, 'c', false)}` : ''}
    <button class="alt" data-mact="newtpl">+ Yeni şablon</button>
    <small>Şablon değişiklikleri yalnızca sonradan uyguladığın aylara etkiler; kilitli ve geçmiş aylar sabit kalır.</small>
  </div>`;
}

function auditCard(cfg) {
  const label = {
    'template-applied': 'Şablon uygulandı', 'tier-updated': 'Kademe güncellendi',
    'tier-added': 'Kademe eklendi', 'tier-removed': 'Kademe silindi', 'locked': 'Ay kilitlendi',
    'template-created': 'Şablon oluşturuldu', 'template-copied': 'Şablon çoğaltıldı',
    'template-renamed': 'Şablon adlandırıldı', 'template-deleted': 'Şablon silindi',
    'config-tier': 'Şablon kademesi düzenlendi', 'backup-restored': 'Yedek geri yüklendi'
  };
  const rows = (cfg.audit || []).slice(0, 20);
  return `<div class="card"><small>Değişiklik geçmişi</small>${rows.length ? rows.map(a =>
    `<div class="item sale"><span>${label[a.action] || esc(a.action)}${a.month ? ' · ' + a.month : ''}${a.name ? ' · ' + esc(a.name) : ''}</span>
      <small>${new Date(a.at).toLocaleString('tr-TR', {day:'numeric', month:'short', hour:'2-digit', minute:'2-digit'})}</small></div>`).join('')
    : '<div class="item"><small>Henüz kayıt yok.</small></div>'}</div>`;
}

export const baremSettingsView = (d, cfg, selectedId) =>
  monthBaremCard(d, cfg) + templatesCard(cfg, selectedId) + auditCard(cfg);

export const baremSummary = (d, cfg) => {
  const b = d?.barem;
  if (!b?.tiers?.length) return 'Barem yok';
  return b.tiers.map(t => `%${pctOf(t.threshold)}`).join(' · ') + (b.locked ? ' 🔒' : '');
};
