// Bulut / yerel mod için birleşik ay verisi erişimi
import { cloud } from './firebase.js';
import { local, readLocalMonth, writeLocalMonth, readAllLocalMonths, monthKeys } from './storage.js';
import { getAllMonths, setMonth, onMonth } from './firestore.js';

export const readMonth = m => readLocalMonth(m);
export const writeMonth = (uid, m, data) =>
  (cloud && !globalThis.__localMode) ? setMonth(uid, m, data) : writeLocalMonth(m, data);

export const watchMonth = (uid, m, next, err) => onMonth(uid, m, next, err);

export const prevLocalMonth = m => {
  const k = monthKeys().filter(x => x < 'ht-' + m).sort().at(-1);
  return k ? readLocalMonth(k.slice(3)) : null;
};

export const prevCloudMonth = async (uid, m) => {
  const all = await getAllMonths(uid);
  const k = Object.keys(all).filter(x => x < m).sort().at(-1);
  return k ? all[k] : null;
};

export const loadAllMonths = async uid => (cloud && !globalThis.__localMode) ? getAllMonths(uid) : readAllLocalMonths();
export const backupMonths = loadAllMonths;
export const restoreMonth = (uid, m, doc) => writeMonth(uid, m, doc);
export { getBaremConfig, saveBaremConfig, appendAudit } from './baremStore.js';
