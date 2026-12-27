# Hedef Takip

Telefon odaklı, kişisel satış hedefi ve prim takip uygulaması. Vanilla JS (ES Modules), statik hosting, Firebase Auth + Firestore; Firebase yapılandırması yoksa yerel (localStorage) deneme modunda çalışır.

## Özellikler

- Aylık hedefler ve ürün/segment bazlı satış girişi
- Barem/kademe hesaplama, kazanç özeti, analiz, istatistik
- Dinamik barem şablonları: kademe yüzdesi/adet başı TL/düzenlenebilir prim türü (`unit`, `fixed`, `percent`, `multiplier`)
- Aylık bağımsız barem snapshot'ı, önceki aydan otomatik devralma, kullanıcı onayıyla ay kilidi
- Barem/şablon denetim kaydı (`audit`) ve ay içi revizyonlar
- JSON yedek alma / geri yükleme (`months + barems`)
- Profil PIN kilidi (cihaz bazlı, SHA-256 özet)
- Mobil/desktop uyumlu mevcut tema
- İlk kullanım rehberi (tamamlanmadıysa gösterilir, Ayarlar'dan tekrar açılabilir)

## Çalıştırma

Statik dosya sunucusu yeterlidir (ES Modules nedeniyle `file://` ile açmayın).

```bash
cd ~/Belgeler/web/hedef
python3 -m http.server 8000 --bind 0.0.0.0
# Tarayıcı: http://localhost:8000
# Aynı ağdan: http://<LAN-IP>:8000
```

## Testler

```bash
npm test
# veya
node --test tests/*.test.mjs
```

Testler saf hesaplama/servis/barem modüllerini doğrular; Firebase ağına bağlanmaz.

## Proje yapısı

```text
index.html                # Uygulama kabuğu + state/olay koordinasyonu
style.css                 # Mevcut tema
src/
  core/                   # constants, utils, pure calc, month model
  services/               # firebase, auth, firestore, storage, repository, pin, baremStore
  sales/                  # satış/log işlemleri
  targets/                # hedef işlemleri
  products/               # ürün işlemleri
  earnings/               # kazanç/prim/tahmin
  barems/                 # dinamik barem motoru + şablon aksiyonları
  views/                  # HTML ekran şablonları (DOM/Firebase yok)
tests/                    # node:test regresyon testleri
docs/                     # analiz ve aşama raporları
firestore.rules           # Firestore güvenlik kuralları (referans)
```

## Veri modeli

- Firestore: `users/{uid}/months/{YYYY-MM}` (ay snapshot'ı)
- Firestore: `users/{uid}/config/barems` (şablonlar + denetim kaydı)
- Yerel: `ht-YYYY-MM`, `htset-ui`, `htpin-*`, `htbarems`

Ay dokümanı temel alanları: `targets`, `products`, `off`, `daily`, `log`, `barem` (opsiyonel snapshot).

## Barem modeli

- Mevcut ürün `rates` dizileri **override** olarak korunur.
- `rates = null` olan ürünler ayın barem kademesi `rate` (adet başı TL) değerini kullanır.
- `primType=unit` mevcut ürün bazlı prim formülünü korur. `fixed/percent/multiplier` hedef bazlı ek prim olarak uygulanır.
- Şablon değişiklikleri geçmiş ayları değiştirmez; ay snapshot'ı kullanıcı "Uygula" dediğinde güncellenir.
- Ay kilidi kullanıcı onayıyladır; kilitli ay değiştirilemez, yeni ay kilitsiz devralır.

## Firebase

`index.html` içindeki `firebaseConfig` projenin mevcut ayarlarını içerir. Rules:

```txt
match /users/{uid}/{document=**} {
  allow read, write: if request.auth != null && request.auth.uid == uid;
}
```

Bu kural `months/*` ve `config/barems` yollarını kapsar.

## Geliştirme notları

- Çalışma branch'i: `refactor` (local). `main`e doğrudan commit yok.
- Değişiklikler küçük/adım adım ve testlenebilir tutuldu.
- Push/merge, proje sahibinin açık onayı sonrası yapılmalıdır.
