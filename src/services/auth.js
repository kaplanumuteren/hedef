// Firebase Authentication işlemleri
import { fb } from './firebase.js';

export const AUTH_ERRORS = {
  'auth/email-already-in-use': 'Bu e-posta zaten kayıtlı.',
  'auth/invalid-credential': 'E-posta veya şifre hatalı.',
  'auth/weak-password': 'Şifre çok zayıf.',
  'auth/invalid-email': 'Geçersiz e-posta.',
  'auth/unauthorized-domain': "Bu site adresi Firebase'de yetkili alan adlarına eklenmemiş.",
  'auth/popup-blocked': 'Açılır pencere engellendi. İzin verip tekrar dene.',
  'auth/popup-closed-by-user': 'Google penceresi kapatıldı.'
};
export const authError = e => AUTH_ERRORS[e?.code] || 'Hata: ' + e?.code;

export const onAuthChange = cb => fb.auth.onAuthStateChanged(fb.a, cb);
export const signIn = (email, pass) => fb.auth.signInWithEmailAndPassword(fb.a, email, pass);
export const signUp = (email, pass) => fb.auth.createUserWithEmailAndPassword(fb.a, email, pass);
export const signInGoogle = () => fb.auth.signInWithPopup(fb.a, new fb.auth.GoogleAuthProvider());
export const sendReset = email => fb.auth.sendPasswordResetEmail(fb.a, email);
export const signOut = () => fb.auth.signOut(fb.a);
