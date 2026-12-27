# Aşama 6 — View ve navigasyon ayrıştırması

Branch: `refactor` · Tarih: 2026-12-27

## Değiştirilen / eklenen dosyalar

| Dosya | İşlem | Sorumluluk |
| --- | --- | --- |
| `src/views/common.js` | EKLENDİ | Ortak HTML yardımcıları: `ICONS`, `iconFor`, `colorOf`, `colorStyle`, `section`, `when`, `monthName`, `emptyCard`, `monthInput`, `avatar`, `chip`, `acc`, `CHEV` |
| `src/views/screens.js` | EKLENDİ | Tüm ekran şablonları: `salesView`, `analysis`, `moneyView`, `statsView`, `settings`, `profile`, `lockView`, `appView`, `loginView` |
| `index.html` | DEĞİŞTİ | Görünüm fonksiyonları çıkarıldı; 705 → 433 satır. Kalan: kabuk, state, `load/save/render(ctx)`, yedek, barem olayları, olay bağlama, giriş başlatma |
| `docs/06-view-ayristirma.md` | EKLENDİ | Bu rapor |

## Yapılan işler

- Ekranlar artık **context** (`ctx`) alır; DOM, `localStorage`, Firebase çağrısı içermez.
- `index.html` görünüm kodu üretmez, yalnızca `appView(ctx())` ve `loginView()` sonucunu `innerHTML`'e yazar.
- Navigasyon/olay mantığı (tab geçişi, şifre kilidi, satış +/-/sil/düzelt, ayarlardan hedef/ürün CRUD, izin günleri, barem işlemleri, yedek/geri yükleme) davranış değiştirmeden korunmuştur.
- Giriş ekranı HTML'i view katmanına taşındı; auth handler'lar `index.html`'de kaldı (Aşama 7'de `src/app/` altında toplanabilir).

## Test sonuçları

`npm test` → **24/24 PASS** (değişiklik yok).
Ek kontroller:
- `node --check` (index.html modül scripti): PASS
- `src/views/common.js`, `src/views/screens.js`, `src/views/barems.js` Node import: PASS
- Modüller HTTP 200 üzerinden servis ediliyor: PASS

## Bilinen sorunlar

- `index.html` hâlâ olay işleyicileri ve küçük koordinasyon mantığı içeriyor; Aşama 7'de `src/app/` ile sadeleştirilebilir.
- Görsel regresyon testi manuel (tarayıcı/LAN) gerekiyor; özellikle Baremler/Ürünler/Kilit ekranı mobilde kontrol edilmeli.

## Sıradaki adım

**Aşama 7 — Entegrasyon, test ve güvenlik:** tam manuel senaryo testi (yeni kullanıcı/önceki ay devralma/çoklu cihaz varsayımı), eski-yeni hesap karşılaştırması, Firebase Security Rules incelemesi (proje sahibinden rules gerekli), konsol hataları ve mobil düzen kontrolü. Saha 8'de dokümanlar güncellenecek.
