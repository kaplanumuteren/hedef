# Aşama 3 — Firebase ve servis katmanının ayrıştırılması

Branch: `refactor` · Tarih: 2026-12-27

## Değiştirilen / eklenen dosyalar

| Dosya | İşlem | Sorumluluk |
| --- | --- | --- |
| `src/core/model.js` | EKLENDİ | `defaults()`, `fresh(prev)` — ay verisi modeli ve devralma |
| `src/services/firebase.js` | EKLENDİ | Firebase config, `cloud`, `initFirebase()`, `fb` (canlı bağ) |
| `src/services/storage.js` | EKLENDİ | `localStorage` sarmalayıcı, ay anahtarları, `htset-ui` tercihleri |
| `src/services/firestore.js` | EKLENDİ | `getAllMonths`, `setMonth`, `onMonth` |
| `src/services/repository.js` | EKLENDİ | Bulut/yerel birleşik erişim: `readMonth`, `writeMonth`, `watchMonth`, `prev*Month`, `loadAllMonths`, `backupMonths`, `restoreMonth` |
| `src/services/auth.js` | EKLENDİ | `onAuthChange`, `signIn`, `signUp`, `signInGoogle`, `sendReset`, `signOut`, `authError` |
| `src/services/pin.js` | EKLENDİ | `hashPin`, `sha256Fallback`, `readPin`, `savePin`, `clearPin`, `pinKey` |
| `index.html` | DEĞİŞTİ | Tüm doğrudan `fb.*`, `localStorage.*`, Firebase SDK import ve hata mesajları kaldırıldı; servisler import edildi |
| `tests/services.test.mjs` | EKLENDİ | 3 test |

## Yapılan işler

- Ekran dosyasından **tüm Firebase SDK ve `localStorage` çağrıları** çıkarıldı (`rg` ile doğrulandı: 0 eşleşme).
- `fb` ES Module canlı bağı (`export let fb`) sayesinde `initFirebase()` sonrası tüm servisler aynı örneği görür.
- `save()` artık hem bulut hem yerel modda aynı `writeMonth()` arayüzünü çağırır; hata mesajı davranışı korundu.
- Yedek alma/yükleme ve geçmiş yükleme `repository` üzerinden yapılır.
- PIN kodu `src/services/pin.js` içine taşındı; `pinKey()` artık uid veya `'local'` döner (eski `htpin-...` anahtar formatı birebir korundu).
- `load()` içindeki `onSnapshot` / `hasPendingWrites` / önceki ay devralma koşulları **birebir korundu**.

## Test sonuçları

`npm test` → **11/11 PASS** (Aşama 2'nin 8 testi + 3 yeni servis testi):
- `sha256Fallback` vs Node `crypto` (byte-for-byte)
- `hashPin` vs Web Crypto SHA-256
- `fresh(prev)` devralma ve sıfırlama kuralları

Ek kontroller:
- `node --check` (index.html modül scripti): PASS
- 10 modülün tamamı Node import graph testinden geçti: PASS
- HTTP servisinden 10 modülün tamamı: 200 OK

## Bilinen sorunlar

- `src/services/auth.js` içindeki `authError` hata sözlüğü, Firebase konsolundaki yeni hata kodlarıyla genişletilebilir.
- `src/services/firestore.js` henüz `getMonthDoc` tek-doküman okuma fonksiyonunu içermiyor (Aşama 5 barem snapshot'ı için eklenecek).
- Firebase Security Rules hâlâ incelenmedi (Aşama 7/9, proje sahibi onayı gerekli).

## Sıradaki adım

**Aşama 4 — Satış, hedef, ürün ve kazanç modülleri:** Saf işlem fonksiyonları (`setSold`, `addLog`, `takeLog`, `removeSale`, hedef/ürün CRUD doğrulama, `optional`/`hidden`, `colorOf`/`iconFor` gibi view yardımcıları ayrıştırılırken) `src/sales/`, `src/targets/`, `src/products/`, `src/earnings/` altına taşınacak; ekranlar mevcut davranışı koruyarak bunları çağıracak.
