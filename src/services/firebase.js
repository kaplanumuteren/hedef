// Firebase yapılandırması ve SDK başlatma (tek giriş noktası)
export const firebaseConfig = {
  apiKey: "AIzaSyAYwthLIivPdxeyfmmcspXu40-KUbXx7xE",
  authDomain: "hedef-kaeru.firebaseapp.com",
  projectId: "hedef-kaeru",
  storageBucket: "hedef-kaeru.firebasestorage.app",
  messagingSenderId: "1022921284596",
  appId: "1:1022921284596:web:dfe490c4708938744677a1"
};

export const cloud = !!firebaseConfig.apiKey;
export let fb = null;

export async function initFirebase() {
  const base = 'https://www.gstatic.com/firebasejs/13.4.0/';
  const [core, auth, fs] = await Promise.all(['app', 'auth', 'firestore'].map(n => import(`${base}firebase-${n}.js`)));
  const fa = core.initializeApp(firebaseConfig);
  fb = {auth, fs, a: auth.getAuth(fa), db: fs.getFirestore(fa)};
  return fb;
}
