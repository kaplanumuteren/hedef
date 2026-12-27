// Barem şablonu konfigürasyonu için saf mutasyonlar (ay snapshot'ı barem.js'de)
import { uidNew } from '../core/utils.js';
import { duplicateTemplate, newTemplate, sortTiers, updateTemplateTier, validateTiers } from './barem.js';

export const setActiveTemplate = (cfg, id) => {
  if (!cfg.templates.some(t => t.id === id)) return {ok: false, reason: 'Şablon yok.'};
  cfg.activeId = id;
  return {ok: true};
};

export const createTemplate = (cfg, name, from) => {
  const base = from?.tiers || cfg.templates[0]?.tiers || [];
  const tpl = newTemplate(name || 'Yeni barem', base);
  cfg.templates.push(tpl);
  cfg.activeId = tpl.id;
  return {ok: true, id: tpl.id};
};

export const copyTemplate = (cfg, id) => {
  const src = cfg.templates.find(t => t.id === id);
  if (!src) return {ok: false, reason: 'Şablon yok.'};
  const tpl = duplicateTemplate(src);
  cfg.templates.push(tpl);
  cfg.activeId = tpl.id;
  return {ok: true, id: tpl.id};
};

export const deleteTemplate = (cfg, id) => {
  if (cfg.templates.length <= 1) return {ok: false, reason: 'En az bir şablon kalmalı.'};
  const i = cfg.templates.findIndex(t => t.id === id);
  if (i < 0) return {ok: false, reason: 'Şablon yok.'};
  cfg.templates.splice(i, 1);
  if (cfg.activeId === id) cfg.activeId = cfg.templates[0].id;
  return {ok: true};
};

export const renameTemplate = (cfg, id, name) => {
  const tpl = cfg.templates.find(t => t.id === id);
  if (!tpl) return {ok: false};
  tpl.name = String(name || '').trim() || tpl.name;
  tpl.updatedAt = Date.now();
  return {ok: true};
};

const findTpl = (cfg, id) => cfg.templates.find(t => t.id === id);

export function updateConfigTier(cfg, tplId, i, field, value) {
  const tpl = findTpl(cfg, tplId); if (!tpl) return {ok: false};
  const r = updateTemplateTier(tpl, i, field, value);
  if (r.ok && !validateTiers(tpl.tiers).ok) return {ok: false, reason: validateTiers(tpl.tiers).reason};
  return r;
}

export function addConfigTier(cfg, tplId, tier = {}) {
  const tpl = findTpl(cfg, tplId); if (!tpl) return {ok: false};
  if (tpl.tiers.length >= 6) return {ok: false, reason: 'En fazla 6 kademe olabilir.'};
  const last = tpl.tiers.at(-1);
  tpl.tiers.push({
    id: uidNew(),
    name: tier.name || `%${Math.round((Number(tier.threshold) || Math.min(0.2 + (last?.threshold || 0), 2)) * 100)}`,
    threshold: Number(tier.threshold) || Math.min(0.2 + (last?.threshold || 0), 2),
    rate: Number(tier.rate) || 0,
    primType: tier.primType || 'unit',
    primValue: Number(tier.primValue ?? tier.rate) || 0
  });
  tpl.tiers = sortTiers(tpl.tiers);
  tpl.updatedAt = Date.now();
  return {ok: true};
}

export function removeConfigTier(cfg, tplId, i) {
  const tpl = findTpl(cfg, tplId); if (!tpl) return {ok: false};
  if (tpl.tiers.length <= 1) return {ok: false, reason: 'En az bir kademe kalmalı.'};
  tpl.tiers.splice(i, 1);
  tpl.updatedAt = Date.now();
  return {ok: true};
}

// Komşu iki kademenin eşik+adını yer değiştirir: prim paketleri basamakta kayar,
// adlar her zaman kendi yüzdeleriyle eşleşir ve liste artan yüzdeyle sıralı kalır.
export function moveTier(tiers, i, dir) {
  const j = i + dir;
  if (j < 0 || j >= tiers.length) return {ok: false};
  [tiers[i].threshold, tiers[j].threshold] = [tiers[j].threshold, tiers[i].threshold];
  [tiers[i].name, tiers[j].name] = [tiers[j].name, tiers[i].name];
  return {ok: true};
}
