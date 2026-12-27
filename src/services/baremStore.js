// Barem şablonları ve denetim kaydı erişimi (bulut / yerel)
// Yol: users/{uid}/config/barems  ·  yerel: htbarems
import { cloud } from './firebase.js';
import { local } from './storage.js';
import { getBaremDoc, setBaremDoc } from './firestore.js';
import { readAllLocalMonths } from './storage.js';
import { defaultTemplate, auditEntry } from '../barems/barem.js';

const KEY = 'htbarems';

export const emptyBaremConfig = () => ({schemaVersion: 2, activeId: 'default', templates: [], audit: []});

// İlk kullanım: mevcut aylardaki ürün oranlarından kademe varsayılanı türet (yoksa 300/400/500)
async function initialConfig(uid) {
  const months = cloud ? null : readAllLocalMonths();
  const rates = [0, 0, 0], counts = [0, 0, 0];
  const docs = months ? Object.values(months) : [];
  if (cloud) {
    // Bulutta ilk açılışta mevcut ayın oranlarıyla devralma yapılmaz; 0 varsayılanı kullanılır
    // (mevcut ürünler kendi rates'lerini korur, yeni ürünler için şablondan sonra düzenlenebilir)
  } else {
    docs.forEach(d => (d?.products || []).forEach(p => {
      if (!Array.isArray(p.rates)) return;
      p.rates.slice(0, 3).forEach((r, i) => {
        if (Number(r) > 0) { rates[i] += Number(r); counts[i]++; }
      });
    }));
  }
  const fallback = rates.map((s, i) => counts[i] ? Math.round(s / counts[i]) : [300, 400, 500][i]);
  return {schemaVersion: 2, activeId: 'default', templates: [defaultTemplate(fallback)], audit: []};
}

export async function getBaremConfig(uid) {
  let cfg = null;
  try { cfg = (cloud && !globalThis.__localMode) ? await getBaremDoc(uid) : local.get(KEY); }
  catch { cfg = local.get(KEY); }
  if (!cfg || !Array.isArray(cfg.templates) || !cfg.templates.length) {
    cfg = await initialConfig(uid);
    try { await saveBaremConfig(uid, cfg); } catch { local.set(KEY, cfg); }
  }
  cfg.schemaVersion = 2;
  cfg.audit = Array.isArray(cfg.audit) ? cfg.audit : [];
  return cfg;
}

export const saveBaremConfig = (uid, cfg) => {
  if (cloud && !globalThis.__localMode) return setBaremDoc(uid, cfg).catch(() => local.set(KEY, cfg));
  return local.set(KEY, cfg);
};

export const setLocalBaremConfig = cfg => local.set(KEY, cfg);

export async function appendAudit(uid, action, detail = {}) {
  const cfg = await getBaremConfig(uid);
  cfg.audit = [auditEntry(action, detail), ...cfg.audit].slice(0, 200);
  await saveBaremConfig(uid, cfg);
  return cfg;
}
