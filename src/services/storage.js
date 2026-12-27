// Yerel depolama erişimi (cihaz verisi ve tercihler)
export const local = {
  get(k) { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} },
  remove(k) { try { localStorage.removeItem(k); } catch {} }
};

export const monthKeyOf = m => 'ht-' + m;
export const monthKeys = () => {
  try { return Object.keys(localStorage).filter(k => /^ht-\d{4}-\d{2}$/.test(k)).sort(); }
  catch { return []; }
};

export const readLocalMonth = m => local.get(monthKeyOf(m));
export const writeLocalMonth = (m, d) => local.set(monthKeyOf(m), d);
export const readAllLocalMonths = () => {
  const out = {};
  monthKeys().forEach(k => { out[k.slice(3)] = local.get(k); });
  return out;
};

export const readUi = () => local.get('htset-ui') || {};
export const writeUi = ui => local.set('htset-ui', ui);
