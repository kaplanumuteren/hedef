// Firestore ay dokümanı işlemleri — tek katman, ekran dosyalarından çağrılmaz
import { fb } from './firebase.js';

const col = uid => fb.fs.collection(fb.db, 'users', uid, 'months');
const doc = (uid, m) => fb.fs.doc(fb.db, 'users', uid, 'months', m);

export const getAllMonths = async uid => {
  const all = await fb.fs.getDocs(col(uid));
  const out = {};
  all.docs.forEach(d => { out[d.id] = d.data(); });
  return out;
};

export const setMonth = (uid, m, data) => fb.fs.setDoc(doc(uid, m), structuredClone(data));
export const onMonth = (uid, m, next, err) =>
  fb.fs.onSnapshot(doc(uid, m), {includeMetadataChanges: true}, next, err);

// Aşama 5: kullanıcıya ait barem şablonları + denetim kaydı (tek doküman)
const baremDoc = uid => fb.fs.doc(fb.db, 'users', uid, 'config', 'barems');
export const getBaremDoc = async uid => {
  const snap = await fb.fs.getDoc(baremDoc(uid));
  return snap.exists() ? snap.data() : null;
};
export const setBaremDoc = (uid, cfg) => fb.fs.setDoc(baremDoc(uid), structuredClone(cfg));
