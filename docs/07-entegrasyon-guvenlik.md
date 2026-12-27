# Aşama 7 — Entegrasyon, test ve güvenlik

Branch: `refactor` · Tarih: 2026-12-27

## Otomatik doğrulama

- `npm test` → **25/25 PASS** (`node --test tests/*.test.mjs`)
- `node --check` (index modül scripti): PASS
- Modül import graph (core/services/barems/views): PASS
- Yerel statik sunucu üzerinden modüller 200 OK: `python3 -m http.server 8000 --bind 0.0.0.0`

## Regresyon karşılaştırması

- Referans vektör (`tests/fixtures/2026-12.json`, `docs/01-analiz.md §3.4`): **korundu**.
  - `earnTotal = 19850`
  - `unitsTotal = 348`
  - `tPrim(flag, %100, 122) = 42839`
  - `forecast = 22439.13` (2026-12-27 bağlamı)
- Baremsiz eski ay dokümanı davranışı değişmedi (varsayılan `[0.70,0.85,1.00]` + ürün `rates`).

## Güvenlik incelemesi

### Firebase Security Rules

Paylaşılan kural:

```txt
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /users/{uid}/{document=**} {
      allow read, write: if request.auth != null && request.auth.uid == uid;
    }
  }
}
```

Değerlendirme:
- `users/{uid}/months/{YYYY-MM}` ve `users/{uid}/config/barems` yollarını kapsar. **Ek kural gerekli değil.**
- Yalnızca oturum açmış kullanıcı kendi `uid` verisine erişebilir.
- Repo referansı için `firestore.rules` eklendi; Firebase Console'daki yayınlanmış kuralla aynı tutulmalıdır.

### PIN

- PIN düz metin saklanmaz; `salt + pin` SHA-256 özeti `localStorage` içinde cihaz bazlı tutulur (`htpin-local` / `htpin-<uid>`).
- PIN Firestore'a yazılmaz.
- `crypto.subtle` olmayan LAN HTTP bağlamında JS SHA-256 fallback kullanılır (Node crypto ile uyumlu test var).
- Sınırlama: istemci tarafı 5 deneme / 30 sn bekleme; sunucu tarafı kilidi yok. Salt kriptografik rastgele değil (mevcut davranışla uyumlu). İleride PBKDF2/Argon2 + server-side policy değerlendirilebilir.

### Veri bütünlüğü / migration

- Yeni ay devralmada satışlar/log/daily sıfırlanır; hedefler, ürünler, izin hafta günleri ve barem snapshot'ı kopyalanır.
- `barem` alanı olmayan eski dokümanlar okunabilir; hesaplama eski motorla aynı sonucu verir.
- Barem şablonu/config: `schemaVersion: 2`. Ay snapshot'ı ay dokümanı içinde tek kopyadır.
- Ay kilidi kullanıcı onayıyladır; kilitli snapshot mutasyonları reddedilir.

## Manuel kontrol listesi (kullanıcı/cihazda yapılmalı)

- [ ] Bulut giriş (e-posta/Google) ve çıkış
- [ ] PIN oluşturma, yanlış PIN bekleme, şifremi unuttum, PIN değiştirme
- [ ] Satış + / - / adet düzeltme / son satış silme
- [ ] Hedef/ürün ekle-düzenle-sil (bağlı hedef silme koruması)
- [ ] İzin günü/hafta günü ve tempo hesapları
- [ ] Baremler: şablon oluştur/çoğalt/uygula, kademe düzenle, ay kilitle, yeni ay devralma
- [ ] Baremsiz eski ay açılışı ve kazanç değerlerinin aynı görünmesi
- [ ] Yedek indir → geri yükle (`months + barems`)
- [ ] Mobil Safari/Chrome düzeni, klavye, güvenli alan boşlukları
- [ ] Konsolda kritik hata olmaması

## Bilinen riskler

- Olay koordinasyonu hâlâ `index.html` içinde (view ayrıldı, app/controller ayrımı sınırlı).
- Bulut modda ilk barem config varsayılan tutarları `[300,400,500]` ile açılır; mevcut ürün `rates` override'ları korunur.
- Firebase tarafında rules yayın durumu Console'dan ayrıca teyit edilmelidir.
